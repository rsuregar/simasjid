import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/** Pembersih otomatis Service Worker lama pada build native Capacitor (pola erapor-cbt). */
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
  const pkg = JSON.parse(
    readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
  ) as { version: string }
  const versi = process.env.VITE_APP_VERSION || env.VITE_APP_VERSION || pkg.version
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
    plugins: [react(), swPembersihNative()],
    build: {
      target: 'es2019',
    },
  }
})
