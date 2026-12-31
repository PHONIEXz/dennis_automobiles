import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// Local design review only. Remove this guard only after server-side owner access is enforced.
if (process.env.VERCEL) throw new Error('Owner authentication is required before deployment.')
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: false,
  server: { fs: { deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/backend/**'] }, proxy: { '/api': 'http://127.0.0.1:4000' } },
  plugins: [react()],
  build: { outDir: process.env.VITE_INVENTORY==='live' ? '../owner-live-dist' : '../owner-dist' }
})
