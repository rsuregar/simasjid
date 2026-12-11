export type Peran = 'admin' | 'bendahara' | 'editor'

export const KATA_SANDI_MINIMAL = 10

export function punyaPeran(
  user: { peran: string[]; nonaktifPada: Date | null },
  ...diizinkan: Peran[]
): boolean {
  if (user.nonaktifPada) return false
  return user.peran.some((p) => (diizinkan as string[]).includes(p))
}
