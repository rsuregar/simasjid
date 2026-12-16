/**
 * Pembantu layar cadangan offline Android TV saat perangkat menyala (cold boot)
 * tanpa koneksi internet sama sekali dan iframe `/tv` belum bisa dimuat.
 */

export type BarisJadwalOffline = {
  tanggal: string
  imsak?: string
  subuh: string
  terbit: string
  dhuha?: string
  dzuhur: string
  ashar: string
  maghrib: string
  isya: string
}

export type SnapshotTvOffline = {
  masjid?: {
    nama?: string
    alamat?: string
    zonaWaktu?: string
  }
  jadwal?: BarisJadwalOffline[]
  dibuatPada?: string
}

export type RingkasanOfflineTv = {
  namaMasjid: string
  alamat: string
  tanggalTeks: string
  jamTeks: string
  detikTeks: string
  jadwalHariIni: BarisJadwalOffline | null
  berikutnya: {
    nama: string
    jam: string
    hitungMundur: string
  } | null
}

const URUTAN_SALAT: ReadonlyArray<{
  kunci: keyof Pick<
    BarisJadwalOffline,
    'subuh' | 'terbit' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya'
  >
  label: string
}> = [
  { kunci: 'subuh', label: 'Subuh' },
  { kunci: 'terbit', label: 'Terbit' },
  { kunci: 'dzuhur', label: 'Dzuhur' },
  { kunci: 'ashar', label: 'Ashar' },
  { kunci: 'maghrib', label: 'Maghrib' },
  { kunci: 'isya', label: 'Isya' },
]

function parseMenit(hhmm: string): number | null {
  const m = hhmm.match(/^(\d{1,2}):(\d{2})/)
  if (!m) return null
  return Number(m[1]) * 60 + Number(m[2])
}

function formatHitungMundur(detik: number): string {
  const d = Math.max(0, Math.floor(detik))
  const jam = Math.floor(d / 3600)
  const menit = Math.floor((d % 3600) / 60)
  const sisa = d % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return jam > 0
    ? `${pad(jam)}:${pad(menit)}:${pad(sisa)}`
    : `${pad(menit)}:${pad(sisa)}`
}

export function hitungRingkasanOfflineTv(
  snapshot: SnapshotTvOffline | null,
  nowMs: number,
): RingkasanOfflineTv {
  const zona = snapshot?.masjid?.zonaWaktu || 'Asia/Jakarta'
  const tanggalIso = new Intl.DateTimeFormat('sv-SE', {
    timeZone: zona,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(nowMs))

  const bagianWaktu = new Intl.DateTimeFormat('en-GB', {
    timeZone: zona,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(new Date(nowMs))

  const jam = bagianWaktu.find((p) => p.type === 'hour')?.value ?? '00'
  const menit = bagianWaktu.find((p) => p.type === 'minute')?.value ?? '00'
  const detik = bagianWaktu.find((p) => p.type === 'second')?.value ?? '00'
  const detikSekarang =
    Number(jam) * 3600 + Number(menit) * 60 + Number(detik)

  const tanggalTeks = new Intl.DateTimeFormat('id-ID', {
    timeZone: zona,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(nowMs))

  const daftar = snapshot?.jadwal ?? []
  const jadwalHariIni =
    daftar.find((j) => j.tanggal === tanggalIso) ?? daftar[0] ?? null

  let berikutnya: RingkasanOfflineTv['berikutnya'] = null
  if (jadwalHariIni) {
    for (const item of URUTAN_SALAT) {
      const m = parseMenit(jadwalHariIni[item.kunci])
      if (m !== null && m * 60 > detikSekarang) {
        berikutnya = {
          nama: item.label,
          jam: jadwalHariIni[item.kunci],
          hitungMundur: formatHitungMundur(m * 60 - detikSekarang),
        }
        break
      }
    }
    if (!berikutnya) {
      const idx = daftar.findIndex((j) => j.tanggal === tanggalIso)
      const besok = idx >= 0 ? daftar[idx + 1] : null
      const subuhBesok = besok?.subuh ?? jadwalHariIni.subuh
      const mSubuh = parseMenit(subuhBesok)
      if (mSubuh !== null) {
        const sisaDetik = 86_400 - detikSekarang + mSubuh * 60
        berikutnya = {
          nama: 'Subuh',
          jam: subuhBesok,
          hitungMundur: formatHitungMundur(sisaDetik),
        }
      }
    }
  }

  return {
    namaMasjid: snapshot?.masjid?.nama || 'SiMasjid TV',
    alamat: snapshot?.masjid?.alamat || '',
    tanggalTeks,
    jamTeks: `${jam}:${menit}`,
    detikTeks: detik,
    jadwalHariIni,
    berikutnya,
  }
}
