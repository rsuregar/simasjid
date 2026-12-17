import { Capacitor, registerPlugin } from '@capacitor/core'
import {
  PenyimpananApp,
  PenyimpananIndexedDb,
  PenyimpananSqliteNative,
  type JembatanKvSqlite,
  type JenisPerintahTv,
  type PerangkatLanTerdeteksi,
} from '@simasjid/klien-core'

interface RemoteNativePluginInterface {
  sqliteAmbil(opsi: { kunci: string }): Promise<{ ada: boolean; nilai?: string | null }>
  sqliteSimpan(opsi: { kunci: string; nilai: string }): Promise<void>
  sqliteHapus(opsi: { kunci: string }): Promise<void>
  sqliteDaftarKunci(opsi: { awalan?: string }): Promise<{ kunci: string[] }>
  pasangApk(opsi: { url: string }): Promise<void>
  temukanTvLan(opsi?: {
    durasiMs?: number
  }): Promise<{ perangkat: PerangkatLanTerdeteksi[] }>
  kirimPerintahLan(opsi: {
    host: string
    port: number
    lanSecret: string
    jenis: JenisPerintahTv
    payload?: Record<string, unknown>
  }): Promise<{ ok: boolean; latensiMs: number }>
}

export const RemoteNative =
  registerPlugin<RemoteNativePluginInterface>('RemoteNative')

export const adaNativeAndroid = () => Capacitor.getPlatform() === 'android'

export const jembatanSqliteRemote: JembatanKvSqlite = {
  async ambil(kunci) {
    if (!adaNativeAndroid()) return undefined
    const res = await RemoteNative.sqliteAmbil({ kunci })
    return res.ada && res.nilai != null ? res.nilai : undefined
  },
  async simpan(kunci, nilaiString) {
    if (!adaNativeAndroid()) return
    await RemoteNative.sqliteSimpan({ kunci, nilai: nilaiString })
  },
  async hapus(kunci) {
    if (!adaNativeAndroid()) return
    await RemoteNative.sqliteHapus({ kunci })
  },
  async daftarKunci(awalan) {
    if (!adaNativeAndroid()) return []
    const res = await RemoteNative.sqliteDaftarKunci({ awalan })
    return res.kunci ?? []
  },
}

export const penyimpananRemote = new PenyimpananApp({
  adaNative: adaNativeAndroid,
  sqliteAndroid: new PenyimpananSqliteNative(jembatanSqliteRemote),
  indexedDb: new PenyimpananIndexedDb('simasjid-remote'),
})
