// @ts-check

import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

const config = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: [
      '.next/**',
      'out/**',
      'build/**',
      'next-env.d.ts',
      '.output/**',
      '.vercel/**',
      'drizzle/**',
      'public/sw-tv.js',
      'eslint.config.js',
      'prettier.config.js',
    ],
  },
]

export default config
