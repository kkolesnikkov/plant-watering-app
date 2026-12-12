import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    // Атомарная запись файлов создаёт служебные *.tmpdir-папки; на них вотчер
    // падал с EBUSY, поэтому игнорируем их целиком.
    // Polling нужен, потому что fs.watch иногда пропускает атомарные
    // переименования, и Vite отдаёт устаревший модуль.
    watch: {
      ignored: [/\.tmpdir([\\/]|$)/],
      usePolling: true,
      interval: 150,
    },
  },
})
