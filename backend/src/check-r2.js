import { verifyStorage } from './verify-storage.js'
import { r2 } from './catalogue.js'

const store = r2(process.env)
if (!store) throw Error('Configure private R2 storage first.')
await verifyStorage(store)
console.log('Upload, signed download, unsigned endpoint denial and cleanup passed.')
