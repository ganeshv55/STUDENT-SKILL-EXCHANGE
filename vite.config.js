import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const apiPort = Number(process.env.PORT || 3000)
const clientPort = Number(process.env.CLIENT_PORT || 5173)

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: clientPort,
    proxy: {
      '/api': {
        target: `http://127.0.0.1:${apiPort}`,
        changeOrigin: true,
      },
      '/socket.io': {
        target: `http://127.0.0.1:${apiPort}`,
        ws: true,
        changeOrigin: true,
      },
    },
  },
})
