import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

const hosted = !!process.env.VERCEL
if (hosted && (process.env.VITE_INVENTORY!=='live' || process.env.VERCEL_PROJECT_ID!=='prj_uIpE7aAsNDM9oYNZcz5B9RDRIN57'))
  throw new Error('Only the dedicated live owner project can build this dashboard.')
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  publicDir: false,
  server: { fs: { deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/backend/**'] }, proxy: { '/api': 'http://127.0.0.1:4000' } },
  plugins: [react()],
  build: { outDir: hosted ? 'dist' : process.env.VITE_INVENTORY==='live' ? '../owner-live-dist' : '../owner-dist' }
})
