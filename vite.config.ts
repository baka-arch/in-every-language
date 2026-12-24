import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    // Keep small font slices as files; inlining them would bloat the CSS and
    // defeat unicode-range lazy loading. Other assets use Vite's default.
    assetsInlineLimit: (file) => (file.endsWith('.woff2') ? false : undefined),
  },
})
