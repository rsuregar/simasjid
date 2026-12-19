import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** Pola identik erapor-cbt: nonaktifkan Workbox SW pada build native Android Capacitor. */
const SW_PEMBERSIH_NATIVE = `self.addEventListener("install", () => { self.skipWaiting(); });
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    await self.registration.unregister();
  })());
});
`

function swPembersihNative(): Plugin {
  return {
    name: 'sw-pembersih-native',
    apply: 'build',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: SW_PEMBERSIH_NATIVE,
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const targetNative =
    (process.env.VITE_TARGET_NATIVE || env.VITE_TARGET_NATIVE) === '1'
  const pkg = JSON.parse(
    readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
  ) as { version: string }
  const versi =
    process.env.VITE_APP_VERSION || env.VITE_APP_VERSION || pkg.version
  const lingkungan =
    (process.env.VITE_LINGKUNGAN || env.VITE_LINGKUNGAN || 'production') ===
    'staging'
      ? 'staging'
      : 'production'

  return {
    define: {
      __VERSI_APP__: JSON.stringify(versi),
      __LINGKUNGAN__: JSON.stringify(lingkungan),
      __SERVER_BAWAAN__: JSON.stringify(
        process.env.VITE_API_URL || env.VITE_API_URL || '',
      ),
    },
    plugins: [
      react(),
      ...(targetNative
        ? [swPembersihNative()]
        : [
            VitePWA({
              registerType: 'prompt',
              includeAssets: [
                'icon.svg',
                'apple-touch-icon.png',
                'pwa-192x192.png',
                'pwa-512x512.png',
                'pwa-maskable-512x512.png',
              ],
              manifest: {
                name:
                  lingkungan === 'staging'
                    ? 'SiMasjid Remote (Staging)'
                    : 'SiMasjid Remote',
                short_name: 'Remote TV',
                description:
                  'Pengendali layar TV, murottal, volume, dan pengumuman darurat SiMasjid',
                lang: 'id',
                display: 'standalone',
                orientation: 'portrait',
                theme_color: '#132B20',
                background_color: '#0E231A',
                icons: [
                  {
                    src: '/pwa-192x192.png',
                    sizes: '192x192',
                    type: 'image/png',
                    purpose: 'any',
                  },
                  {
                    src: '/pwa-512x512.png',
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'any',
                  },
                  {
                    src: '/pwa-maskable-512x512.png',
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'maskable',
                  },
                  {
                    src: '/icon.svg',
                    sizes: 'any',
                    type: 'image/svg+xml',
                    purpose: 'any',
                  },
                ],
              },
              workbox: {
                globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
                navigateFallback: 'index.html',
                navigateFallbackDenylist: [/^\/api\//],
              },
            }),
          ]),
    ],
    build: {
      target: 'es2019',
    },
  }
})
