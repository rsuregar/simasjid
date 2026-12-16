import type { CapacitorConfig } from '@capacitor/cli'

const staging = process.env.VITE_LINGKUNGAN === 'staging'

const config: CapacitorConfig = {
  appId: staging ? 'id.simasjid.tv.staging' : 'id.simasjid.tv',
  appName: staging ? 'SiMasjid TV (Staging)' : 'SiMasjid TV',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    adjustMarginsForEdgeToEdge: 'disable',
  },
}

export default config
