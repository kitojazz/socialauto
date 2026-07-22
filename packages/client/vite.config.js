import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const API_KEY = 'dev-key-change-in-production'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: '127.0.0.1',
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3026',
        headers: { 'x-api-key': API_KEY },
      },
      '/auth': 'http://127.0.0.1:3026',
    }
  }
})
