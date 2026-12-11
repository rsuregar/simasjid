'use client'

import type { TokenTema } from '#/lib/tv/tema'

export type PanelInfoProps = {
  nama: string
  alamat: string
  t: TokenTema
}

export function PanelInfo({ nama, alamat, t }: PanelInfoProps) {
  return (
    <aside
      style={{
        position: 'relative',
        width: 700,
        flexShrink: 0,
        boxSizing: 'border-box',
        borderRadius: 28,
        background: t.panel,
        border: `1px solid ${t.border}`,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          flex: 1,
          boxSizing: 'border-box',
          padding: '34px 40px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 20,
        }}
      >
        <div
          style={{
            paddingBottom: 18,
            borderBottom: `1px solid ${t.border}`,
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: 36,
              lineHeight: 1.18,
              fontWeight: 800,
              letterSpacing: '-0.01em',
            }}
          >
            {nama}
          </p>
          <p
            style={{
              margin: '6px 0 0',
              fontSize: 22,
              lineHeight: 1.35,
              color: t.muted,
            }}
          >
            {alamat}
          </p>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <p
            lang="ar"
            dir="rtl"
            style={{
              margin: 0,
              fontFamily: "'Amiri', serif",
              fontSize: 36,
              lineHeight: 1.65,
              textAlign: 'right',
            }}
          >
            يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا نُودِيَ لِلصَّلَاةِ مِنْ يَوْمِ الْجُمُعَةِ فَاسْعَوْا إِلَىٰ ذِكْرِ
            اللَّهِ وَذَرُوا الْبَيْعَ ۚ ذَٰلِكُمْ خَيْرٌ لَكُمْ إِنْ كُنْتُمْ تَعْلَمُونَ
          </p>
          <p
            style={{
              margin: 0,
              fontSize: 22,
              lineHeight: 1.4,
              color: t.muted,
            }}
          >
            “Wahai orang-orang yang beriman, apabila (seruan) untuk melaksanakan
            salat pada hari Jumat telah dikumandangkan, segeralah mengingat
            Allah dan tinggalkanlah jual beli. Yang demikian itu lebih baik
            bagimu jika kamu mengetahui.”
          </p>
          <p
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 700,
              color: t.accent,
            }}
          >
            QS Al-Jumu&apos;ah 62:9
          </p>
        </div>
      </div>
    </aside>
  )
}
