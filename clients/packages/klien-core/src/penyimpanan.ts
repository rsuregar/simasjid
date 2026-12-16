/**
 * Kontrak penyimpanan lokal terpadu SiMasjid Klien (selaras erapor-cbt):
 * - Android (Capacitor 7) -> SQLite Native (SQLiteOpenHelper WAL + CursorWindow 32 MB)
 * - Web PWA / Browser     -> IndexedDB
 * - Uji unit              -> Memori
 *
 * Aturan satu backend per sesi: saat `siapkan()` berjalan pada platform native,
 * SQLite diuji tulis-baca-hapus sekali. Jika lulus, seluruh sesi memakai SQLite
 * secara eksklusif (beserta migrasi data lama dari IndexedDB). Jika gagal, seluruh
 * sesi memakai IndexedDB sebagai cadangan agar data tidak terbelah di dua tempat.
 */

export interface Penyimpanan {
  ambil<T>(kunci: string): Promise<T | undefined>
  simpan<T>(kunci: string, nilai: T): Promise<void>
  hapus(kunci: string): Promise<void>
  daftarKunci(awalan: string): Promise<string[]>
}

export interface JembatanKvSqlite {
  ambil(kunci: string): Promise<string | undefined>
  simpan(kunci: string, nilaiString: string): Promise<void>
  hapus(kunci: string): Promise<void>
  daftarKunci(awalan: string): Promise<string[]>
}

export class PenyimpananMemori implements Penyimpanan {
  private readonly data = new Map<string, string>()

  async ambil<T>(kunci: string): Promise<T | undefined> {
    const mentah = this.data.get(kunci)
    if (mentah === undefined) return undefined
    return JSON.parse(mentah) as T
  }

  async simpan<T>(kunci: string, nilai: T): Promise<void> {
    this.data.set(kunci, JSON.stringify(nilai))
  }

  async hapus(kunci: string): Promise<void> {
    this.data.delete(kunci)
  }

  async daftarKunci(awalan: string): Promise<string[]> {
    return Array.from(this.data.keys())
      .filter((k) => k.startsWith(awalan))
      .sort()
  }
}

export class PenyimpananSqliteNative implements Penyimpanan {
  constructor(private readonly jembatan: JembatanKvSqlite) {}

  async ambil<T>(kunci: string): Promise<T | undefined> {
    const mentah = await this.jembatan.ambil(kunci)
    if (mentah === undefined) return undefined
    return JSON.parse(mentah) as T
  }

  async simpan<T>(kunci: string, nilai: T): Promise<void> {
    await this.jembatan.simpan(kunci, JSON.stringify(nilai))
  }

  async hapus(kunci: string): Promise<void> {
    await this.jembatan.hapus(kunci)
  }

  async daftarKunci(awalan: string): Promise<string[]> {
    const kunci = await this.jembatan.daftarKunci(awalan)
    return [...kunci].sort()
  }
}

export class PenyimpananIndexedDb implements Penyimpanan {
  private dbPromise?: Promise<IDBDatabase>
  private readonly storeName = 'kv'

  constructor(private readonly dbName: string) {}

  private buka(): Promise<IDBDatabase> {
    if (typeof indexedDB === 'undefined') {
      return Promise.reject(new Error('IndexedDB tidak tersedia'))
    }
    this.dbPromise ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(this.dbName, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () =>
        reject(req.error ?? new Error('Gagal membuka IndexedDB'))
    })
    return this.dbPromise
  }

  async ambil<T>(kunci: string): Promise<T | undefined> {
    const db = await this.buka()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readonly')
      const req = tx.objectStore(this.storeName).get(kunci)
      req.onsuccess = () => {
        const v = req.result as string | undefined
        resolve(v === undefined ? undefined : (JSON.parse(v) as T))
      }
      req.onerror = () => reject(req.error ?? new Error('Gagal membaca IDB'))
    })
  }

  async simpan<T>(kunci: string, nilai: T): Promise<void> {
    const db = await this.buka()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readwrite')
      tx.objectStore(this.storeName).put(JSON.stringify(nilai), kunci)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Gagal menulis IDB'))
    })
  }

  async hapus(kunci: string): Promise<void> {
    const db = await this.buka()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readwrite')
      tx.objectStore(this.storeName).delete(kunci)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Gagal menghapus IDB'))
    })
  }

  async daftarKunci(awalan: string): Promise<string[]> {
    const db = await this.buka()
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, 'readonly')
      const req = tx.objectStore(this.storeName).getAllKeys()
      req.onsuccess = () => {
        const semua = (req.result as IDBValidKey[])
          .map((k) => String(k))
          .filter((k) => k.startsWith(awalan))
          .sort()
        resolve(semua)
      }
      req.onerror = () => reject(req.error ?? new Error('Gagal daftar IDB'))
    })
  }
}

export type BackendPenyimpanan = 'sqlite-android' | 'indexeddb'

export type StatusPenyimpanan = {
  backend: BackendPenyimpanan
  cadangan: boolean
  galat: string | null
  dimigrasikan: number
}

const PENANDA_MIGRASI = '__migrasi-indexeddb-v1'
const KUNCI_UJI = '__uji-sqlite'

export class PenyimpananApp implements Penyimpanan {
  public status: StatusPenyimpanan = {
    backend: 'indexeddb',
    cadangan: false,
    galat: null,
    dimigrasikan: 0,
  }
  private siap?: Promise<Penyimpanan>

  constructor(
    private readonly opsi: {
      adaNative: () => boolean
      sqliteAndroid: Penyimpanan
      indexedDb: Penyimpanan
    },
  ) {}

  public siapkan(): Promise<Penyimpanan> {
    this.siap ??= this.pasang()
    return this.siap
  }

  private async pasang(): Promise<Penyimpanan> {
    if (!this.opsi.adaNative()) {
      this.status = {
        backend: 'indexeddb',
        cadangan: false,
        galat: null,
        dimigrasikan: 0,
      }
      return this.opsi.indexedDb
    }

    try {
      const tanda = `${Date.now()}`
      await this.opsi.sqliteAndroid.simpan(KUNCI_UJI, tanda)
      if ((await this.opsi.sqliteAndroid.ambil<string>(KUNCI_UJI)) !== tanda) {
        throw new Error('SQLite tidak mengembalikan nilai uji')
      }
      await this.opsi.sqliteAndroid.hapus(KUNCI_UJI)
      const dimigrasikan = await this.migrasi(this.opsi.sqliteAndroid)
      this.status = {
        backend: 'sqlite-android',
        cadangan: false,
        galat: null,
        dimigrasikan,
      }
      return this.opsi.sqliteAndroid
    } catch (e) {
      this.status = {
        backend: 'indexeddb',
        cadangan: true,
        galat: e instanceof Error ? e.message : String(e),
        dimigrasikan: 0,
      }
      return this.opsi.indexedDb
    }
  }

  private async migrasi(sqlite: Penyimpanan): Promise<number> {
    let kunci: string[]
    try {
      kunci = (await this.opsi.indexedDb.daftarKunci('')).filter(
        (k) => !k.startsWith('__'),
      )
    } catch {
      return 0
    }
    const sudahPernah = (await sqlite.ambil<boolean>(PENANDA_MIGRASI)) === true
    let jumlah = 0
    for (const k of kunci) {
      const nilai = await this.opsi.indexedDb.ambil(k)
      if (
        nilai !== undefined &&
        (sudahPernah || (await sqlite.ambil(k)) === undefined)
      ) {
        await sqlite.simpan(k, nilai)
        jumlah++
      }
      await this.opsi.indexedDb.hapus(k)
    }
    await sqlite.simpan(PENANDA_MIGRASI, true)
    return jumlah
  }

  async ambil<T>(kunci: string): Promise<T | undefined> {
    return (await this.siapkan()).ambil<T>(kunci)
  }

  async simpan<T>(kunci: string, nilai: T): Promise<void> {
    return (await this.siapkan()).simpan<T>(kunci, nilai)
  }

  async hapus(kunci: string): Promise<void> {
    return (await this.siapkan()).hapus(kunci)
  }

  async daftarKunci(awalan: string): Promise<string[]> {
    return (await this.siapkan()).daftarKunci(awalan)
  }
}
