import { build } from 'vite'
import { rename,cp,mkdtemp,rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

if (process.env.VITE_INVENTORY==='live') {
  const outDir = await mkdtemp(join(tmpdir(),'dennis-preview-'))
  try {
    process.env.VITE_INVENTORY = 'owner-preview'
    await build({build:{outDir,emptyOutDir:true,assetsDir:'preview-assets'}})
    await rename(join(outDir,'index.html'),join(outDir,'customer-demo.html'))
    await cp(outDir,process.env.VERCEL?'owner/dist':'owner-live-dist',{recursive:true})
  } finally {
    await rm(outDir,{recursive:true,force:true})
  }
}
