import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import {
  PenyimpananApp,
  PenyimpananIndexedDb,
  PenyimpananSqliteNative,
  type JembatanKvSqlite,
  type JenisPerintahTv,
} from '@simasjid/klien-core'

export interface InfoMediaLokal {
  jumlahBerkas: number
  totalMb: number
  bebasDiskMb: number
}

interface TvNativePluginInterface {
  sqliteAmbil(opsi: { kunci: string }): Promise<{ ada: boolean; nilai?: string | null }>
  sqliteSimpan(opsi: { kunci: string; nilai: string }): Promise<void>
  sqliteHapus(opsi: { kunci: string }): Promise<void>
  sqliteDaftarKunci(opsi: { awalan?: string }): Promise<{ kunci: string[] }>
  unduhMedia(opsi: { url: string }): Promise<{ path: string }>
  hapusMedia(opsi: { path: string[] }): Promise<void>
  infoMedia(): Promise<InfoMediaLokal>
  ambilVolume(): Promise<{ volume: number; bisu: boolean }>
  aturVolume(opsi: { volume: number }): Promise<{ volume: number; bisu: boolean }>
  aturBisu(opsi: { bisu: boolean }): Promise<{ volume: number; bisu: boolean }>
  aturTetapMenyala(opsi: { aktif: boolean }): Promise<void>
  aturAutostart(opsi: { aktif: boolean }): Promise<void>
  ambilAutostart(): Promise<{ aktif: boolean }>
  pasangApk(opsi: { url: string }): Promise<void>
  infoPerangkat(): Promise<{ model: string; osVersi: string }>
  keluarKeLauncher(): Promise<void>
  mulaiLanDirect(opsi: {
    deviceId: string
    lanSecret: string
    nama: string
  }): Promise<{ aktif: boolean; port: number }>
  hentikanLanDirect(): Promise<void>
  addListener(
    eventName: 'perintahLan',
    listenerFunc: (data: {
      jenis: JenisPerintahTv
      payload: Record<string, unknown>
      dibuatPada: number
    }) => void,
  ): Promise<PluginListenerHandle>
}

export const TvNative = registerPlugin<TvNativePluginInterface>('TvNative')

export const adaNativeAndroid = () => Capacitor.getPlatform() === 'android'

export const jembatanSqliteTv: JembatanKvSqlite = {
  async ambil(kunci) {
    if (!adaNativeAndroid()) return undefined
    const res = await TvNative.sqliteAmbil({ kunci })
    return res.ada && res.nilai != null ? res.nilai : undefined
  },
  async simpan(kunci, nilaiString) {
    if (!adaNativeAndroid()) return
    await TvNative.sqliteSimpan({ kunci, nilai: nilaiString })
  },
  async hapus(kunci) {
    if (!adaNativeAndroid()) return
    await TvNative.sqliteHapus({ kunci })
  },
  async daftarKunci(awalan) {
    if (!adaNativeAndroid()) return []
    const res = await TvNative.sqliteDaftarKunci({ awalan })
    return res.kunci ?? []
  },
}

export const penyimpananTv = new PenyimpananApp({
  adaNative: adaNativeAndroid,
  sqliteAndroid: new PenyimpananSqliteNative(jembatanSqliteTv),
  indexedDb: new PenyimpananIndexedDb('simasjid-tv'),
})

export function urlBerkasLokal(path: string): string {
  return Capacitor.convertFileSrc(path)
}
