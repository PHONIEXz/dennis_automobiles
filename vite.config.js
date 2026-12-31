import { defineConfig,loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'

export default defineConfig(({mode,command})=>{
  const live = loadEnv(mode,process.cwd()).VITE_INVENTORY==='live'
  return {
    server: {
      proxy: { '/api': 'http://127.0.0.1:4000' },
      fs: { deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/backend/**','**/owner/**','**/owner-dist/**','**/owner-live-dist/**'] }
    },
    publicDir:live && command==='build'?false:'public',
    plugins:[react(),tailwindcss(),live && {
      name:'dealership-assets',
      apply:'build',
      generateBundle() {
        for (const fileName of ['dennis-automobiles-logo.png','dennis-icon.svg','dennis-logo.webp','showroom.webp']) {
          this.emitFile({type:'asset',fileName,source:readFileSync('public/'+fileName)})
        }
      }
    }]
  }
})
