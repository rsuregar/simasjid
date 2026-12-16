type EntriBatas = {
  waktu: number[]
}

const ember = new Map<string, EntriBatas>()
const MAKS_KUNCI = 2000

export function periksaBatasLaju(
  kunci: string,
  maks: number,
  jendelaMs: number,
  nowMs: number = Date.now(),
): { diizinkan: boolean; sisa: number; ulangSetelahDetik: number } {
  const batas = nowMs - jendelaMs
  const lama = ember.get(kunci)
  const daftar = lama ? lama.waktu.filter((t) => t > batas) : []

  if (daftar.length >= maks) {
    const tertua = daftar[0] ?? nowMs
    const ulangSetelahDetik = Math.max(
      1,
      Math.ceil((tertua + jendelaMs - nowMs) / 1000),
    )
    ember.set(kunci, { waktu: daftar })
    return { diizinkan: false, sisa: 0, ulangSetelahDetik }
  }

  if (ember.size >= MAKS_KUNCI && !ember.has(kunci)) {
    const pertama = ember.keys().next().value
    if (pertama !== undefined) ember.delete(pertama)
  }

  daftar.push(nowMs)
  ember.set(kunci, { waktu: daftar })
  return { diizinkan: true, sisa: maks - daftar.length, ulangSetelahDetik: 0 }
}

export function resetBatasLaju(): void {
  ember.clear()
}

export function ambilIpPermintaan(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for')
  if (fwd) {
    const pertama = fwd.split(',')[0]?.trim()
    if (pertama) return pertama
  }
  return request.headers.get('x-real-ip')?.trim() || 'lokal'
}
