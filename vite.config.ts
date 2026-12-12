import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Vitest adds `test` to the Vite config — augment types
declare module 'vite' {
  interface UserConfig {
    test?: Record<string, unknown>
  }
}

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    watch: {
      ignored: [/\.tmpdir([\\/]|$)/],
      usePolling: true,
      interval: 150,
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
