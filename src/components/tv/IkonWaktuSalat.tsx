'use client'

import type { NamaWaktu } from '#/lib/jadwal/types'

export function IkonWaktuSalat({
  waktu,
  color,
  size = 32,
}: {
  waktu: NamaWaktu
  color: string
  size?: number
}) {
  if (waktu === 'imsak' || waktu === 'isya') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" />
        <path
          d="M17.5 5.5l.7 1.5 1.5.7-1.5.7-.7 1.5-.7-1.5-1.5-.7 1.5-.7z"
          fill={color}
          stroke="none"
        />
      </svg>
    )
  }

  if (waktu === 'subuh' || waktu === 'terbit') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M12 4v3" />
        <path d="M5.6 7.6l2.1 2.1" />
        <path d="M18.4 7.6l-2.1 2.1" />
        <path d="M7 16a5 5 0 0 1 10 0" />
        <path d="M3 16h18" />
        <path d="M6 19.5h12" />
      </svg>
    )
  }

  if (waktu === 'dzuhur') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="12" cy="12" r="4.2" />
        <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
      </svg>
    )
  }

  if (waktu === 'ashar') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M12 3v2M6.2 5.4l1.4 1.4M17.8 5.4l-1.4 1.4" />
        <path d="M8.8 11.2a3.6 3.6 0 0 1 6.8-.5" />
        <path d="M6.5 18.5h10.8a3.2 3.2 0 0 0 .4-6.4 4.8 4.8 0 0 0-9.2-1A3.6 3.6 0 0 0 6.5 18.5Z" />
      </svg>
    )
  }

  // Maghrib: siluet kubah & senja
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M12 3.5v2" />
      <path d="M6.5 13c0-3.3 2.5-5.5 5.5-7 3 1.5 5.5 3.7 5.5 7" />
      <path d="M4.5 19.5h15V13h-15v6.5Z" />
      <path d="M10 19.5v-3.2a2 2 0 0 1 4 0v3.2" />
    </svg>
  )
}

export function IkonKubahMasjid({
  primary = '#0E5637',
  accent = '#D4A53C',
  size = 64,
}: {
  primary?: string
  accent?: string
  size?: number
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Bulan sabit puncak */}
      <path
        d="M33.2 5.2a4.6 4.6 0 1 0 2.6 8.2 3.7 3.7 0 1 1-2.6-8.2Z"
        fill={accent}
      />
      {/* Kubah utama */}
      <path
        d="M15 36c0-10.5 7.4-16.8 17-22.2 9.6 5.4 17 11.7 17 22.2H15Z"
        fill={primary}
      />
      {/* Menara kiri & kanan */}
      <rect x="8" y="29" width="5" height="27" rx="1.5" fill={accent} />
      <path d="M10.5 23l3 6H7.5l3-6Z" fill={primary} />
      <rect x="51" y="29" width="5" height="27" rx="1.5" fill={accent} />
      <path d="M53.5 23l3 6h-6l3-6Z" fill={primary} />
      {/* Badan masjid */}
      <rect x="14" y="36" width="36" height="20" rx="2" fill={primary} />
      {/* Pintu lengkung emas */}
      <path d="M27 56V44.5a5 5 0 0 1 10 0V56H27Z" fill={accent} />
      <path
        d="M18.5 56v-8.5a2.5 2.5 0 0 1 5 0V56h-5Z"
        fill="#FAF8F0"
        fillOpacity="0.85"
      />
      <path
        d="M40.5 56v-8.5a2.5 2.5 0 0 1 5 0V56h-5Z"
        fill="#FAF8F0"
        fillOpacity="0.85"
      />
    </svg>
  )
}

export function IkonKalenderTv({
  color,
  size = 28,
}: {
  color: string
  size?: number
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="3" y="4.5" width="18" height="16.5" rx="3" />
      <path d="M8 2.5v4M16 2.5v4M3 9.5h18" />
      <circle cx="8.5" cy="14" r="1" fill={color} stroke="none" />
      <circle cx="12" cy="14" r="1" fill={color} stroke="none" />
      <circle cx="15.5" cy="14" r="1" fill={color} stroke="none" />
    </svg>
  )
}

export function IkonMegafonTv({
  color,
  size = 28,
}: {
  color: string
  size?: number
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M3 11v2a1 1 0 0 0 1 1h2.5l6.5 4V6L6.5 10H4a1 1 0 0 0-1 1Z" />
      <path d="M16.5 9.2a4 4 0 0 1 0 5.6" />
      <path d="M19 6.8a7.5 7.5 0 0 1 0 10.4" />
      <path d="M6.5 14l1.5 5" />
    </svg>
  )
}
