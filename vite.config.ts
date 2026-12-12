import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/plant-watering-app/',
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
})