import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 32402,
    proxy: {
      '/api': {
        target: 'http://backend:8402',
        changeOrigin: true,
      }
    }
  }
})
