import type { NextConfig } from 'next'

const nextConfig = {
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
  images: {
    unoptimized: true,
  },
} satisfies NextConfig

export default nextConfig
