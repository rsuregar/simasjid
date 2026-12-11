'use server'

import { z } from 'zod'
import { aturKataSandi, cariPeran } from '#/lib/auth/auth'
import {
  jalankanPemulihan,
  pembatasPemulihan,
  tundaNyata,
} from '#/lib/auth/pemulihan'
import { pesanPemulihanAman } from '#/lib/auth/pesan-pemulihan'

const SkemaPemulihan = z.object({
  token: z.string(),
  userId: z.string(),
  kataSandi: z.string(),
})

export type HasilPemulihan = { ok: true } | { ok: false; error: string }

export async function ajukanPemulihanAction(input: {
  token: string
  userId: string
  kataSandi: string
}): Promise<HasilPemulihan> {
  const parsed = SkemaPemulihan.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'Isian tidak valid' }
  }

  try {
    await jalankanPemulihan(parsed.data, {
      tokenEnv: process.env.PEMULIHAN_TOKEN,
      cariPeran,
      aturKataSandi,
      pembatas: pembatasPemulihan,
      tunda: tundaNyata,
    })
    return { ok: true }
  } catch (err) {
    const aman = pesanPemulihanAman(err)
    if (!(err instanceof Error) || err.message !== aman) {
      console.error('[pemulihan] galat tak terduga', err)
    }
    return { ok: false, error: aman }
  }
}
