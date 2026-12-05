import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  // In development the app calls same-origin /api and /uploads (see
  // src/config/api.js); the dev server forwards them to the backend that
  // VITE_API_URL points to — by default the local API on port 5000.
  const apiUrl = env.VITE_API_URL || 'http://localhost:5000/api'
  const target = /^https?:\/\//i.test(apiUrl) ? new URL(apiUrl).origin : 'http://localhost:5000'

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        '/api': { target, changeOrigin: true },
        '/uploads': { target, changeOrigin: true },
      },
    },
  }
})
