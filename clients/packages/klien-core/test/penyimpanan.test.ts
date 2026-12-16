import { describe, expect, it } from 'vitest'
import {
  PenyimpananApp,
  PenyimpananMemori,
  PenyimpananSqliteNative,
  type JembatanKvSqlite,
} from '../src/penyimpanan'

function buatJembatanMemori(): JembatanKvSqlite {
  const map = new Map<string, string>()
  return {
    async ambil(k) {
      return map.get(k)
    },
    async simpan(k, v) {
      map.set(k, v)
    },
    async hapus(k) {
      map.delete(k)
    },
    async daftarKunci(awalan) {
      return Array.from(map.keys()).filter((k) => k.startsWith(awalan))
    },
  }
}

describe('PenyimpananApp & kontrak SQLite/Memori (pola erapor-cbt)', () => {
  it('kesetaraan kontrak PenyimpananMemori dan PenyimpananSqliteNative', async () => {
    const daftar = [
      new PenyimpananMemori(),
      new PenyimpananSqliteNative(buatJembatanMemori()),
    ]
    for (const store of daftar) {
      expect(await store.ambil('k1')).toBeUndefined()
      await store.simpan('tv:a', { v: 1 })
      await store.simpan('tv:b', 'halo')
      await store.simpan('lain:c', 99)
      expect(await store.ambil('tv:a')).toEqual({ v: 1 })
      expect(await store.daftarKunci('tv:')).toEqual(['tv:a', 'tv:b'])
      await store.hapus('tv:a')
      expect(await store.ambil('tv:a')).toBeUndefined()
    }
  })

  it('memilih sqlite-android saat native dan memigrasikan data lama IndexedDB', async () => {
    const sqlite = new PenyimpananSqliteNative(buatJembatanMemori())
    const idb = new PenyimpananMemori()
    await idb.simpan('konfig:server_url', 'https://masjid.example')

    const app = new PenyimpananApp({
      adaNative: () => true,
      sqliteAndroid: sqlite,
      indexedDb: idb,
    })

    expect(await app.ambil('konfig:server_url')).toBe('https://masjid.example')
    expect(app.status.backend).toBe('sqlite-android')
    expect(app.status.cadangan).toBe(false)
    expect(app.status.dimigrasikan).toBe(1)
    expect(await idb.ambil('konfig:server_url')).toBeUndefined()
  })

  it('jatuh ke indexeddb seluruh sesi bila uji SQLite gagal', async () => {
    const sqliteRusak = new PenyimpananSqliteNative({
      async ambil() {
        throw new Error('SQLite rusak')
      },
      async simpan() {
        throw new Error('SQLite rusak')
      },
      async hapus() {},
      async daftarKunci() {
        return []
      },
    })
    const idb = new PenyimpananMemori()
    const app = new PenyimpananApp({
      adaNative: () => true,
      sqliteAndroid: sqliteRusak,
      indexedDb: idb,
    })

    await app.simpan('k', 'nilai')
    expect(app.status.backend).toBe('indexeddb')
    expect(app.status.cadangan).toBe(true)
    expect(await app.ambil('k')).toBe('nilai')
  })
})
