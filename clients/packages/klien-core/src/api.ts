/**
 * Klien HTTP bersama untuk aplikasi SiMasjid TV (Android TV) dan SiMasjid Remote (Android APK / PWA).
 * Mendukung sesi Bearer token (Better Auth `bearer()`) maupun token perangkat TV.
 */

export type JenisPerintahTv =
  | 'putar_jeda'
  | 'berikutnya'
  | 'sebelumnya'
  | 'lompat_surat'
  | 'bisu'
  | 'atur_volume'
  | 'segarkan_snapshot'
  | 'muat_ulang'
  | 'cek_update'
  | 'ganti_tema'

export type SinyalTv = {
  versi: number
  sesiAktifSampai: number | null
}

export type PerintahTvItem = {
  id: number
  jenis: JenisPerintahTv
  payload: Record<string, unknown>
  dibuatPada: string
  kadaluwarsaPada: string
  dibuatOlehNama: string
}

export type HasilPairingMulai = {
  kode: string
  secretPolling: string
  kadaluwarsaPada: string
}

export type HasilPairingStatus =
  | { status: 'menunggu' }
  | { status: 'kedaluwarsa' }
  | { status: 'sudah_diambil' }
  | {
      status: 'terhubung'
      deviceId: string
      deviceToken: string
      nama: string
      masjidSlug?: string
      lanSecret?: string
    }

export type StatusTerakhirTv = {
  modeLayar?: string | null
  statusMurottal?: 'memutar' | 'jeda' | 'terblokir' | 'mati' | null
  suratNomor?: number | null
  suratNama?: string | null
  ayatNomor?: number | null
  ayatTotal?: number | null
  qariNama?: string | null
  indeksPlaylist?: number | null
  jumlahPlaylist?: number | null
  posisiDetik?: number | null
  durasiDetik?: number | null
  volume?: number | null
  bisu?: boolean | null
  backendPenyimpanan?: 'sqlite-android' | 'indexeddb' | null
  audioOfflineJumlah?: number | null
  audioOfflineMb?: number | null
  bebasDiskMb?: number | null
  sumberJadwal?: 'kemenag' | 'hitung' | null
}

export async function mulaiPairing(
  baseUrl: string,
  infoPerangkat: {
    model?: string
    osVersi?: string
    versiApp?: string
    platform?: 'android-tv' | 'android' | 'web'
  } = {},
): Promise<HasilPairingMulai> {
  const res = await fetch(`${baseUrl}/api/tv/pairing/mulai`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ infoPerangkat }),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? `Gagal memulai pairing (${res.status})`)
  }
  return (await res.json()) as HasilPairingMulai
}

export async function cekStatusPairing(
  baseUrl: string,
  kode: string,
  secretPolling: string,
): Promise<HasilPairingStatus> {
  const res = await fetch(
    `${baseUrl}/api/tv/pairing/status?kode=${encodeURIComponent(kode)}`,
    {
      headers: { 'X-Pairing-Secret': secretPolling },
      cache: 'no-store',
    },
  )
  if (!res.ok) {
    throw new Error(`Status pairing gagal (${res.status})`)
  }
  return (await res.json()) as HasilPairingStatus
}

export async function ambilSinyalTv(
  baseUrl: string,
  deviceId: string,
  etagSebelumnya?: string | null,
): Promise<
  | { berubah: false; etag: string | null }
  | { berubah: true; sinyal: SinyalTv; etag: string | null }
  | { dicabut: true }
> {
  const headers: Record<string, string> = {}
  if (etagSebelumnya) headers['If-None-Match'] = etagSebelumnya
  const res = await fetch(
    `${baseUrl}/api/tv/sinyal?perangkat=${encodeURIComponent(deviceId)}`,
    { headers, cache: 'no-cache' },
  )
  if (res.status === 404) return { dicabut: true }
  const etag = res.headers.get('etag')
  if (res.status === 304) return { berubah: false, etag }
  if (!res.ok) throw new Error(`Gagal membaca sinyal (${res.status})`)
  const sinyal = (await res.json()) as SinyalTv
  return { berubah: true, sinyal, etag }
}

export async function ambilPerintahTv(
  baseUrl: string,
  deviceToken: string,
  setelahId: number,
): Promise<
  | { dicabut: true }
  | { dicabut: false; versiPerintah: number; perintah: PerintahTvItem[] }
> {
  const res = await fetch(
    `${baseUrl}/api/tv/perintah?setelah=${Math.max(0, Math.floor(setelahId))}`,
    {
      headers: { Authorization: `Bearer ${deviceToken}` },
      cache: 'no-store',
    },
  )
  if (res.status === 401) return { dicabut: true }
  if (!res.ok) throw new Error(`Gagal menarik perintah (${res.status})`)
  const data = (await res.json()) as {
    versiPerintah: number
    perintah: PerintahTvItem[]
  }
  return {
    dicabut: false,
    versiPerintah: data.versiPerintah,
    perintah: data.perintah,
  }
}

export async function kirimAckTv(
  baseUrl: string,
  deviceToken: string,
  payload: {
    perintahId?: number
    status?: 'dieksekusi' | 'ditolak_salat' | 'gagal'
    catatan?: string
    versiApp?: string
    statusTerakhir?: StatusTerakhirTv
  },
): Promise<void> {
  await fetch(`${baseUrl}/api/tv/ack`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${deviceToken}`,
    },
    body: JSON.stringify(payload),
  })
}

export async function masukPengurusBearer(
  baseUrl: string,
  email: string,
  password: string,
): Promise<{ token: string; user: { id: string; name: string; email: string } }> {
  const res = await fetch(`${baseUrl}/api/auth/sign-in/email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ email, password }),
  })
  const tokenHeader = res.headers.get('set-auth-token')
  const body = (await res.json().catch(() => ({}))) as {
    token?: string
    user?: { id: string; name: string; email: string }
    message?: string
  }
  if (!res.ok || !body.user) {
    throw new Error(
      res.status === 429
        ? 'Terlalu banyak percobaan. Coba lagi dalam 1 menit.'
        : body.message ?? 'Email atau kata sandi salah.',
    )
  }
  const token = tokenHeader || body.token || ''
  return { token, user: body.user }
}
