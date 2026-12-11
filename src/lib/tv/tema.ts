import type { CSSProperties } from 'react'

export const NAMA_TEMA = [
  'zaitun',
  'kobalt',
  'pualam',
  'bata',
  'arang',
  'foto',
] as const
export type NamaTema = (typeof NAMA_TEMA)[number]

export type TokenTema = {
  bg: string
  text: string
  muted: string
  accent: string
  accentSolid: string
  clock: string
  panel: string
  border: string
  cell: string
  past: string
  fill: string
  onFill: string
  track: string
  dim: string
  /** Latar kartu overlay (kontrol murottal) di atas layar yang digelapkan. */
  kartu: string
  /** Latar tombol bulat pada kartu overlay. */
  tombol: string
}

/** Token tema sebagai CSS variable `--tv-*`, dibaca class Tailwind `*-(--tv-*)`. */
export function varsTema(t: TokenTema): CSSProperties {
  const vars: Record<string, string> = {}
  for (const [k, v] of Object.entries(t)) vars[`--tv-${k}`] = v
  return vars as CSSProperties
}

export const TEMA: Record<NamaTema, TokenTema> = {
  zaitun: {
    bg: 'radial-gradient(1100px 620px at 80% -10%, rgba(201,163,79,0.16) 0%, rgba(201,163,79,0) 60%), linear-gradient(165deg, #262C1A 0%, #181D10 58%, #12160C 100%)',
    text: '#F2EFE2',
    muted: '#BAB89F',
    accent: '#DDB862',
    accentSolid: '#DDB862',
    clock: '#F2EFE2',
    panel: 'rgba(242,239,226,0.05)',
    border: 'rgba(242,239,226,0.13)',
    cell: 'rgba(242,239,226,0.055)',
    past: '#8E8D76',
    fill: 'linear-gradient(180deg, #E9CB82 0%, #C99B45 100%)',
    onFill: '#1F1806',
    track: 'rgba(242,239,226,0.13)',
    dim: '#0A0C07',
    kartu: '#1E2414',
    tombol: 'rgba(242,239,226,0.10)',
  },
  kobalt: {
    bg: 'radial-gradient(1000px 600px at 82% -10%, rgba(96,146,255,0.30) 0%, rgba(96,146,255,0) 62%), linear-gradient(165deg, #133586 0%, #0B235F 60%, #081A4A 100%)',
    text: '#F3F6FC',
    muted: '#B4C3E3',
    accent: '#F5BC45',
    accentSolid: '#F5BC45',
    clock: '#F3F6FC',
    panel: 'rgba(255,255,255,0.06)',
    border: 'rgba(255,255,255,0.16)',
    cell: 'rgba(255,255,255,0.06)',
    past: '#8A99BE',
    fill: 'linear-gradient(180deg, #F8CD62 0%, #E6A126 100%)',
    onFill: '#241503',
    track: 'rgba(255,255,255,0.16)',
    dim: '#050C22',
    kartu: '#0E2566',
    tombol: 'rgba(255,255,255,0.10)',
  },
  pualam: {
    bg: 'radial-gradient(900px 520px at 12% 0%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 62%), linear-gradient(160deg, #F4F2EB 0%, #E8E5DB 100%)',
    text: '#202326',
    muted: '#52585E',
    accent: '#1B6A47',
    accentSolid: '#1B6A47',
    clock: '#202326',
    panel: 'rgba(255,255,255,0.74)',
    border: 'rgba(32,35,38,0.12)',
    cell: 'rgba(255,255,255,0.74)',
    past: '#767B80',
    fill: 'linear-gradient(180deg, #23805A 0%, #17603F 100%)',
    onFill: '#FFFFFF',
    track: 'rgba(32,35,38,0.12)',
    dim: '#0C0E0D',
    kartu: '#FFFFFF',
    tombol: 'rgba(32,35,38,0.07)',
  },
  bata: {
    bg: 'radial-gradient(1000px 600px at 80% -10%, rgba(240,200,160,0.14) 0%, rgba(240,200,160,0) 60%), linear-gradient(165deg, #5C261A 0%, #441A11 58%, #33130C 100%)',
    text: '#F8EEDF',
    muted: '#DEC5B0',
    accent: '#F3DDB8',
    accentSolid: '#F3DDB8',
    clock: '#F8EEDF',
    panel: 'rgba(248,238,223,0.06)',
    border: 'rgba(248,238,223,0.16)',
    cell: 'rgba(248,238,223,0.06)',
    past: '#B79882',
    fill: 'linear-gradient(180deg, #FAEED7 0%, #EBD2A8 100%)',
    onFill: '#3B170E',
    track: 'rgba(248,238,223,0.16)',
    dim: '#140806',
    kartu: '#3E1810',
    tombol: 'rgba(248,238,223,0.10)',
  },
  arang: {
    bg: '#0C0C0B',
    text: '#F5F5EF',
    muted: '#A9A99F',
    accent: '#FFD21F',
    accentSolid: '#FFD21F',
    clock: '#FFD21F',
    panel: '#161614',
    border: '#2B2B28',
    cell: '#151513',
    past: '#74746C',
    fill: '#FFD21F',
    onFill: '#161300',
    track: '#272724',
    dim: '#000000',
    kartu: '#161614',
    tombol: '#232320',
  },
  foto: {
    bg: 'linear-gradient(165deg, rgba(16,20,16,0.92) 0%, rgba(10,12,10,0.95) 100%)',
    text: '#F5F5EF',
    muted: '#C8CDC6',
    accent: '#E9C46A',
    accentSolid: '#E9C46A',
    clock: '#F5F5EF',
    panel: 'rgba(14,18,14,0.72)',
    border: 'rgba(245,245,239,0.18)',
    cell: 'rgba(14,18,14,0.68)',
    past: '#8A9088',
    fill: 'linear-gradient(180deg, #E9CB82 0%, #C99B45 100%)',
    onFill: '#1F1806',
    track: 'rgba(245,245,239,0.16)',
    dim: '#0A0C0A',
    kartu: '#10150F',
    tombol: 'rgba(245,245,239,0.10)',
  },
}

export function temaAtauBawaan(nama: string): TokenTema {
  return Object.hasOwn(TEMA, nama) ? TEMA[nama as NamaTema] : TEMA.zaitun
}
