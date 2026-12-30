import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// Local design review only. Remove this guard only after server-side owner access is enforced.
if (process.env.VERCEL) throw new Error('Owner authentication is required before deployment.')
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: false,
  plugins: [react()],
  build: { outDir: '../owner-dist' }
})
