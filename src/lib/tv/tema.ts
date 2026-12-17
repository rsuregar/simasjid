import type { CSSProperties } from 'react'

export const NAMA_TEMA = [
  'zaitun',
  'kobalt',
  'pualam',
  'bata',
  'arang',
  'raudhah',
  'andalusia',
  'nabawi',
  'fajar',
  'qibla',
  'foto',
] as const
export type NamaTema = (typeof NAMA_TEMA)[number]

export type GayaTema =
  'klasik' | 'raudhah' | 'andalusia' | 'nabawi' | 'fajar' | 'qibla'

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
  /** Varian tata letak & ornamen visual layar normal TV (default: 'klasik'). */
  gaya?: GayaTema
}

export const LABEL_TEMA: Record<NamaTema, string> = {
  zaitun: 'Zaitun',
  kobalt: 'Kobalt',
  pualam: 'Pualam',
  bata: 'Bata',
  arang: 'Arang',
  raudhah: 'Raudhah (Zamrud & Emas)',
  andalusia: 'Andalusia (Mihrab Kiri)',
  nabawi: 'Nabawi (Simetris Kubah)',
  fajar: 'Fajar (Langit Pagi)',
  qibla: 'Qibla (Editorial Modern)',
  foto: 'Foto masjid sendiri',
}

export const WARNA_PRATINJAU_TEMA: Record<NamaTema, string> = {
  zaitun: '#185C3E',
  kobalt: '#1E3A5F',
  pualam: '#E8E3D5',
  bata: '#6E2B23',
  arang: '#1F2421',
  raudhah: '#0E4D32',
  andalusia: '#162A45',
  nabawi: '#1B2B25',
  fajar: '#C86A2B',
  qibla: '#28B87D',
  foto: '#C99B45',
}

/** Token tema sebagai CSS variable `--tv-*`, dibaca class Tailwind `*-(--tv-*)`. */
export function varsTema(t: TokenTema): CSSProperties {
  const vars: Record<string, string> = {}
  for (const [k, v] of Object.entries(t)) {
    if (k === 'gaya' || typeof v !== 'string') continue
    vars[`--tv-${k}`] = v
  }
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
    gaya: 'klasik',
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
    gaya: 'klasik',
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
    gaya: 'klasik',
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
    gaya: 'klasik',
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
    gaya: 'klasik',
  },
  // --- 5 Tema Baru Berkarakter (Tata Letak & Ornamen Berbeda) ---
  raudhah: {
    bg: 'radial-gradient(1050px 580px at 56% 18%, rgba(255,244,214,0.92) 0%, rgba(246,243,232,0) 64%), linear-gradient(160deg, #FAF8F0 0%, #F1EFE4 56%, #E8E5D5 100%)',
    text: '#0C3322',
    muted: '#486054',
    accent: '#0E5637',
    accentSolid: '#D4A53C',
    clock: '#0B3523',
    panel: 'rgba(255,255,255,0.88)',
    border: 'rgba(181,148,74,0.34)',
    cell: 'rgba(255,255,255,0.92)',
    past: '#72847A',
    fill: 'linear-gradient(155deg, #166B45 0%, #0C4A2F 58%, #083320 100%)',
    onFill: '#F7D674',
    track: 'rgba(14,86,55,0.14)',
    dim: '#061B12',
    kartu: '#FFFFFF',
    tombol: 'rgba(14,86,55,0.09)',
    gaya: 'raudhah',
  },
  andalusia: {
    bg: 'radial-gradient(960px 640px at 78% 12%, rgba(226,183,91,0.16) 0%, rgba(13,25,43,0) 62%), linear-gradient(155deg, #10213B 0%, #0B172B 58%, #07101F 100%)',
    text: '#F7F1E3',
    muted: '#9FB3CE',
    accent: '#E5BA5C',
    accentSolid: '#E5BA5C',
    clock: '#FDF8EC',
    panel: 'rgba(22,42,74,0.72)',
    border: 'rgba(229,186,92,0.26)',
    cell: 'rgba(20,38,68,0.72)',
    past: '#6F84A3',
    fill: 'linear-gradient(135deg, #EBC46A 0%, #C79535 100%)',
    onFill: '#121D30',
    track: 'rgba(229,186,92,0.18)',
    dim: '#050B16',
    kartu: '#122440',
    tombol: 'rgba(229,186,92,0.14)',
    gaya: 'andalusia',
  },
  nabawi: {
    bg: 'radial-gradient(1100px 620px at 50% -6%, rgba(230,195,114,0.20) 0%, rgba(17,26,23,0) 62%), linear-gradient(180deg, #162420 0%, #101A17 55%, #0B1210 100%)',
    text: '#F6F2E7',
    muted: '#A9B8B0',
    accent: '#E6C372',
    accentSolid: '#E6C372',
    clock: '#FAF5E8',
    panel: 'rgba(27,43,37,0.76)',
    border: 'rgba(230,195,114,0.28)',
    cell: 'rgba(25,40,34,0.82)',
    past: '#708278',
    fill: 'linear-gradient(180deg, #EED083 0%, #C69A3F 100%)',
    onFill: '#15201B',
    track: 'rgba(230,195,114,0.18)',
    dim: '#060B09',
    kartu: '#192923',
    tombol: 'rgba(230,195,114,0.14)',
    gaya: 'nabawi',
  },
  fajar: {
    bg: 'radial-gradient(1200px 560px at 20% 95%, rgba(244,178,118,0.34) 0%, rgba(244,178,118,0) 62%), linear-gradient(165deg, #E5EFF9 0%, #F5F6FA 48%, #FDF3E6 100%)',
    text: '#162C46',
    muted: '#4E657E',
    accent: '#C45E20',
    accentSolid: '#C45E20',
    clock: '#10253D',
    panel: 'rgba(255,255,255,0.84)',
    border: 'rgba(22,44,70,0.14)',
    cell: 'rgba(255,255,255,0.82)',
    past: '#7C8FA3',
    fill: 'linear-gradient(145deg, #D9722E 0%, #B74E16 100%)',
    onFill: '#FFFFFF',
    track: 'rgba(22,44,70,0.13)',
    dim: '#0B1624',
    kartu: '#FFFFFF',
    tombol: 'rgba(22,44,70,0.08)',
    gaya: 'fajar',
  },
  qibla: {
    bg: 'radial-gradient(920px 560px at 14% 12%, rgba(40,184,125,0.14) 0%, rgba(9,13,12,0) 60%), linear-gradient(180deg, #0D1412 0%, #080C0B 100%)',
    text: '#F2F6F4',
    muted: '#8DA39A',
    accent: '#2AC183',
    accentSolid: '#2AC183',
    clock: '#F4F8F6',
    panel: 'rgba(17,26,23,0.90)',
    border: 'rgba(42,193,131,0.22)',
    cell: 'rgba(16,24,21,0.92)',
    past: '#586B64',
    fill: 'linear-gradient(135deg, #32D08F 0%, #1CA36C 100%)',
    onFill: '#051A11',
    track: 'rgba(242,246,244,0.14)',
    dim: '#030605',
    kartu: '#101916',
    tombol: 'rgba(42,193,131,0.14)',
    gaya: 'qibla',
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
    gaya: 'klasik',
  },
}

export function temaAtauBawaan(nama: string): TokenTema {
  return Object.hasOwn(TEMA, nama) ? TEMA[nama as NamaTema] : TEMA.zaitun
}
