import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: 'SiMasjid Remote · Pengendali Layar TV',
  description:
    'Kendalikan murottal, volume, pengumuman darurat, dan sinkronisasi layar TV masjid dari HP.',
  manifest: '/manifest-remote.webmanifest',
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
