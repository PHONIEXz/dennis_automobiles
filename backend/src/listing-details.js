import {z} from 'zod'
import {fields,today,detailError} from './listing-fields.js'

function field([key,,type,max]) {
  if (Array.isArray(type)) return z.enum(type)
  if (type==='date') return z.iso.date().refine(value=>value>='1900-01-01' && value<=today())
  if (type==='number') return key==='consumption'?z.number().positive().max(max):
    z.int().min(key==='owners'?0:1).max(max)
  return z.string().trim().min(1).max(type==='textarea'?1200:100)
}
export const listingDetails=z.strictObject(Object.fromEntries(fields.map(entry=>
  [entry[0],field(entry).optional()]))).refine(data=>!detailError(data))
