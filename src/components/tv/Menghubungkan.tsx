'use client'

import { TEMA } from '#/lib/tv/tema'

export type MenghubungkanProps = {
  tampilkanPetunjuk?: boolean
  url?: string
}

export function Menghubungkan({ tampilkanPetunjuk, url }: MenghubungkanProps) {
  const t = TEMA.zaitun

  return (
    <div
      style={{
        height: '100%',
        width: '100%',
        boxSizing: 'border-box',
        padding: '64px 80px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 24,
        textAlign: 'center',
        color: t.text,
      }}
    >
      <p style={{ margin: 0, fontSize: 52, fontWeight: 700 }}>
        Menghubungkan ke server…
      </p>
      {tampilkanPetunjuk && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            fontSize: 28,
            color: t.muted,
            maxWidth: 1100,
          }}
        >
          <p style={{ margin: 0 }}>
            Perangkat belum menerima data jadwal. Pastikan masjid sudah selesai
            di-setup dan perangkat terhubung ke jaringan.
          </p>
          {url && (
            <p
              style={{
                margin: 0,
                fontSize: 30,
                fontWeight: 700,
                color: t.accent,
              }}
            >
              {url}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
