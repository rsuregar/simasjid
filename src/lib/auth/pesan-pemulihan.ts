// Aman untuk klien: tanpa impor server. Dipakai halaman dan logika pemulihan.
export const PANJANG_TOKEN_PEMULIHAN_MINIMAL = 32

export const PESAN_TOKEN_PENDEK = `Pemulihan tidak aktif: PEMULIHAN_TOKEN minimal ${PANJANG_TOKEN_PEMULIHAN_MINIMAL} karakter`
export const PESAN_TERLALU_BANYAK = 'Terlalu banyak percobaan. Coba lagi nanti'
export const PESAN_GANGGUAN = 'Terjadi gangguan. Coba lagi sebentar lagi'

/** Satu-satunya pesan galat yang boleh ditampilkan di halaman /pemulihan. */
export const PESAN_PEMULIHAN_DIKENAL: readonly string[] = [
  'Pemulihan tidak aktif',
  PESAN_TOKEN_PENDEK,
  'Token pemulihan salah',
  PESAN_TERLALU_BANYAK,
  'Pengguna bukan admin',
  'Akun kata sandi pengguna tidak ditemukan',
  'Kata sandi minimal 10 karakter',
]

export function pesanPemulihanAman(err: unknown): string {
  return err instanceof Error && PESAN_PEMULIHAN_DIKENAL.includes(err.message)
    ? err.message
    : PESAN_GANGGUAN
}

export function tokenPemulihanValid(token: string | undefined): boolean {
  return !!token && token.length >= PANJANG_TOKEN_PEMULIHAN_MINIMAL
}
