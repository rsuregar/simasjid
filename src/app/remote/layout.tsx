import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'SiMasjid Remote · Pengendali Layar TV',
  description:
    'Kendalikan murottal, volume, pengumuman darurat, dan sinkronisasi layar TV masjid dari HP.',
  manifest: '/manifest-remote.webmanifest',
  icons: {
    icon: [
      { url: '/ikon-remote.svg', type: 'image/svg+xml' },
      { url: '/icons/remote-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/remote-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/remote-apple-180.png', sizes: '180x180' }],
  },
  appleWebApp: {
    capable: true,
    title: 'SiMasjid Remote',
    statusBarStyle: 'black-translucent',
  },
}

export const viewport: Viewport = {
  themeColor: '#132B20',
  width: 'device-width',
  initialScale: 1,
}

export default function RemoteLayout({ children }: { children: ReactNode }) {
  return children
}
