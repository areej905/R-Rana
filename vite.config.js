import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],

  // Dev server proxy — removes CORS issues, avoids hardcoded ports
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
    },
  },

  // Pre-bundle heavy deps for faster dev startup & HMR
  optimizeDeps: {
    include: [
      'react', 'react-dom', 'react-router-dom',
      'axios', 'framer-motion', 'gsap',
      'react-toastify', 'react-icons',
      'chart.js', 'react-chartjs-2',
    ],
  },

  // Production build: split chunks so browser caches vendor code separately
  build: {
    rollupOptions: {
      // Automatic chunk splitting by Vite is usually sufficient
    },
    chunkSizeWarningLimit: 800,
  },
})
