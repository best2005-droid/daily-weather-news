import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// ส่งต่อคำขอ API ผ่าน Vite Server ทั้งในโหมด dev และ preview เพื่อแก้ปัญหา Browser ติด CORS (โดยเฉพาะ SerpApi)
const apiProxy = {
  '/api/weather': {
    target: 'https://api.openweathermap.org',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/weather/, ''),
  },
  '/api/serpapi': {
    target: 'https://serpapi.com',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/serpapi/, ''),
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: apiProxy,
  },
  preview: {
    proxy: apiProxy,
  },
})
