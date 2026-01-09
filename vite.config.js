import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id) return

          // Group UI components to avoid many tiny chunks (helps on high-latency networks).
          if (id.replace(/\\/g, '/').includes('/src/components/')) return 'ui'

          // Split heavy dependencies for caching.
          if (id.includes('node_modules')) {
            if (id.includes('@supabase/supabase-js')) return 'supabase'
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router-dom')) return 'vendor'
            return 'vendor'
          }
        },
      },
    },
  },
})
