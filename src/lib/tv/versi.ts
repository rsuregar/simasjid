// Sinyal versi "ada perubahan" untuk layar TV. Dinaikkan oleh `segarkanTv()`
// dan dibaca TV lewat `GET /api/tv/versi` tiap beberapa detik.
//
// Batasan: counter hidup di memori proses. Andal hanya untuk satu proses Node
// (VPS/Docker/PM2 mode fork/Desktop). Pada multi-proses atau serverless
// counter tiap instance berbeda, jadi TV otomatis jatuh ke polling 60 detik
// (`INTERVAL_SNAPSHOT_MS`) tanpa regresi.

const KUNCI = Symbol.for('simasjid.tv.versi')

type Penyimpan = { [KUNCI]?: { v: number } }

// Disimpan di globalThis agar aman bila modul ter-bundle ganda dalam satu proses.
function keadaan(): { v: number } {
  const g = globalThis as Penyimpan
  // Nilai awal Date.now() supaya restart server mengubah nilai.
  return (g[KUNCI] ??= { v: Date.now() })
}

export function bacaVersiTv(): number {
  return keadaan().v
}

export function naikkanVersiTv(): number {
  const k = keadaan()
  k.v = Math.max(k.v + 1, Date.now())
  return k.v
}

/** Di Vercel (serverless) counter per-instance tidak bisa dipercaya. */
export function hintVersiTvAktif(): boolean {
  return !process.env.VERCEL
}
