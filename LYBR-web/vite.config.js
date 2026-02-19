import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    allowedHosts: [
      'lybr.up.railway.app',
      '.railway.app'
    ]
  },
  preview: {
    port: 5173,
    host: true,
    allowedHosts: [
      'lybr.up.railway.app',
      '.railway.app'
    ]
  }
})
