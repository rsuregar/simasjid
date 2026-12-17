'use client'

import type { GayaTema, TokenTema } from '#/lib/tv/tema'

export function OrnamenTemaTv({ gaya, t }: { gaya?: GayaTema; t: TokenTema }) {
  if (!gaya || gaya === 'klasik') return null

  if (gaya === 'raudhah') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Kisi geometris sudut kiri atas (emas & zamrud) */}
        <svg
          width="240"
          height="240"
          viewBox="0 0 240 240"
          fill="none"
          className="absolute top-0 left-0"
        >
          <path d="M0 0h220C140 28 84 84 0 220V0Z" fill="#0E4D32" />
          <path
            d="M0 226C88 92 146 34 228 4"
            stroke="#D4A53C"
            strokeWidth="5"
            fill="none"
          />
          <g stroke="#E9C86E" strokeOpacity="0.45" strokeWidth="1.2">
            <polygon points="36,12 52,28 36,44 20,28" />
            <polygon points="84,12 100,28 84,44 68,28" />
            <polygon points="36,60 52,76 36,92 20,76" />
            <polygon points="60,36 76,52 60,68 44,52" />
            <circle cx="36" cy="28" r="4" />
            <circle cx="60" cy="52" r="4" />
          </g>
        </svg>

        {/* Siluet arsitektur gerbang masjid halus di latar tengah */}
        <svg
          width="900"
          height="620"
          viewBox="0 0 900 620"
          fill="none"
          className="absolute right-[260px] top-[70px] opacity-[0.16]"
        >
          <path
            d="M240 580V260c0-80 95-145 210-195 115 50 210 115 210 195v320"
            stroke="#0E5637"
            strokeWidth="4"
            fill="url(#raudhah-arch)"
          />
          <path
            d="M310 580V315c0-60 65-110 140-145 75 35 140 85 140 145v265"
            stroke="#D4A53C"
            strokeWidth="3"
          />
          <path
            d="M370 580V370c0-42 36-74 80-96 44 22 80 54 80 96v210"
            stroke="#0E5637"
            strokeWidth="2.5"
          />
          <defs>
            <linearGradient
              id="raudhah-arch"
              x1="450"
              y1="65"
              x2="450"
              y2="580"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#D4A53C" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#0E5637" stopOpacity="0.06" />
            </linearGradient>
          </defs>
        </svg>

        {/* Gelombang lengkung zamrud + emas di tepi paling bawah */}
        <svg
          width="1920"
          height="58"
          viewBox="0 0 1920 58"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-full"
        >
          <path
            d="M0 36 Q480 26 880 34 Q960 6 1040 34 Q1440 26 1920 36 L1920 58 L0 58 Z"
            fill="#0C452C"
          />
          <path
            d="M0 35 Q480 25 880 33 Q960 4 1040 33 Q1440 25 1920 35"
            stroke="#D8AD4C"
            strokeWidth="4"
            fill="none"
          />
        </svg>
      </div>
    )
  }

  if (gaya === 'andalusia') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Garis bingkai ganda emas Alhambra */}
        <div
          className="absolute inset-6 rounded-[28px] border"
          style={{ borderColor: 'rgba(229,186,92,0.22)' }}
        />
        {/* Bintang 8-sudut Kordoba halus di kanan atas */}
        <svg
          width="460"
          height="460"
          viewBox="0 0 200 200"
          fill="none"
          className="absolute -right-20 -top-20 opacity-[0.12]"
        >
          <rect
            x="40"
            y="40"
            width="120"
            height="120"
            stroke={t.accentSolid}
            strokeWidth="1.5"
          />
          <rect
            x="40"
            y="40"
            width="120"
            height="120"
            transform="rotate(45 100 100)"
            stroke={t.accentSolid}
            strokeWidth="1.5"
          />
          <circle
            cx="100"
            cy="100"
            r="78"
            stroke={t.accentSolid}
            strokeWidth="1"
          />
        </svg>
      </div>
    )
  }

  if (gaya === 'nabawi') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Garis rusuk payung Madinah simetris di atas */}
        <svg
          width="1920"
          height="240"
          viewBox="0 0 1920 240"
          fill="none"
          className="absolute top-0 left-0 w-full opacity-[0.22]"
        >
          <path
            d="M0 120 Q480 20 960 12 Q1440 20 1920 120"
            stroke="#E6C372"
            strokeWidth="2"
          />
          <path
            d="M160 0 L960 12 L1760 0"
            stroke="#E6C372"
            strokeWidth="1"
            strokeOpacity="0.6"
          />
          <circle cx="960" cy="18" r="6" fill="#E6C372" />
        </svg>
      </div>
    )
  }

  if (gaya === 'fajar') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        {/* Cakrawala matahari pagi lembut */}
        <svg
          width="1920"
          height="420"
          viewBox="0 0 1920 420"
          fill="none"
          className="absolute bottom-0 left-0 w-full opacity-55"
        >
          <circle cx="340" cy="400" r="240" fill="#F6C89B" fillOpacity="0.32" />
          <circle
            cx="340"
            cy="400"
            r="340"
            stroke="#D9722E"
            strokeOpacity="0.12"
            strokeWidth="2"
          />
          <path
            d="M0 360 Q480 290 960 345 T1920 330 L1920 420 L0 420 Z"
            fill="#E7EEF7"
            fillOpacity="0.55"
          />
        </svg>
      </div>
    )
  }

  // qibla: arsitektural kontemporer presisi tinggi
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        className="absolute inset-y-0 right-[620px] w-px"
        style={{ backgroundColor: 'rgba(42,193,131,0.22)' }}
      />
      <div
        className="absolute top-[148px] left-0 right-[620px] h-px"
        style={{ backgroundColor: 'rgba(242,246,244,0.09)' }}
      />
    </div>
  )
}
