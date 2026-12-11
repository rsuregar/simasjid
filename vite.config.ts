import { defineConfig, loadEnv } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nitro } from 'nitro/vite'

// Vite hanya mengekspos VITE_* ke klien; env server (DATABASE_URL, dst.) dari .env
// dimuat ke process.env supaya server function di `vite dev` bisa membacanya.
const config = defineConfig(({ mode }) => {
  for (const [k, v] of Object.entries(loadEnv(mode, process.cwd(), ''))) {
    process.env[k] ??= v
  }
  return {
    resolve: { tsconfigPaths: true },
    build: { target: 'es2019' },
    plugins: [devtools(), nitro(), tailwindcss(), tanstackStart(), viteReact()],
  }
})

export default config
