import type { CapacitorConfig } from '@capacitor/cli'

const staging = process.env.VITE_LINGKUNGAN === 'staging'

const config: CapacitorConfig = {
  appId: staging ? 'id.simasjid.remote.staging' : 'id.simasjid.remote',
  appName: staging ? 'SiMasjid Remote (Staging)' : 'SiMasjid Remote',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    adjustMarginsForEdgeToEdge: 'auto',
  },
}

export default config
