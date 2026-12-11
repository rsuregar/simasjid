import { z } from 'zod'
import { KATA_SANDI_MINIMAL } from '#/lib/auth/peran'

const teks = (pesan: string) => z.string().trim().min(1, pesan)
const opsional = z
  .string()
  .nullable()
  .transform((s) => s?.trim() || null)

export const SkemaSetup = z.object({
  nama: teks('Nama wajib diisi'),
  email: z.string().trim().pipe(z.email('Email tidak valid')),
  kataSandi: z
    .string()
    .min(
      KATA_SANDI_MINIMAL,
      `Kata sandi minimal ${KATA_SANDI_MINIMAL} karakter`,
    ),
  namaMasjid: teks('Nama masjid wajib diisi'),
  alamat: teks('Alamat wajib diisi'),
  provinsi: opsional,
  kabkota: opsional,
  lat: z
    .number()
    .min(-90, 'Lintang tidak valid')
    .max(90, 'Lintang tidak valid'),
  lng: z.number().min(-180, 'Bujur tidak valid').max(180, 'Bujur tidak valid'),
  zonaWaktu: z.enum(['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'], {
    error: 'Zona waktu tidak valid',
  }),
})
export type InputSetup = z.input<typeof SkemaSetup>
