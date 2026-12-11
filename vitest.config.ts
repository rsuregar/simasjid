import { defineConfig } from 'vitest/config'

const shared = { resolve: { tsconfigPaths: true } }

// Node by default; component tests (.tsx) run in jsdom. A .test.ts file may opt
// into jsdom with a `// @vitest-environment jsdom` docblock; both projects load
// the DOM setup so such files still get jest-dom matchers and cleanup.
const setupFiles = ['tests/setup-dom.ts']
const exclude = ['tests/e2e/**', 'node_modules/**']
export default defineConfig({
  test: {
    // PGlite boots per file; under parallel load that can exceed the 10 s default.
    hookTimeout: 60000,
    testTimeout: 30000,
    projects: [
      {
        ...shared,
        test: {
          name: 'node',
          environment: 'node',
          include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
          exclude,
          setupFiles,
        },
      },
      {
        ...shared,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          include: ['tests/**/*.test.tsx', 'src/**/*.test.tsx'],
          exclude,
          setupFiles,
        },
      },
    ],
  },
})
