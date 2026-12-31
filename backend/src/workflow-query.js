import { parse } from 'node:querystring'

// Validate list parameters before authentication. No record lookup happens
// until the session and role checks in the router have both succeeded.
export function validateList(schema,ownerOnly) {
  return (req,res,next)=>{
    const separator = req.url.indexOf('?')
    const search = separator < 0 ? '' : req.url.slice(separator+1)
    let input = parse(search)
    if (ownerOnly) {
      // Rewrites can add routing metadata and repeat the same parameter.
      // Only forward the two dashboard controls. Reject conflicting values.
      const params = new URLSearchParams(search)
      input = {}
      for (const key of ['page','status']) {
        const values = [...new Set(params.getAll(key))]
        if (values.length) input[key] = values.length===1 ? values[0] : values
      }
    }
    const result = schema.safeParse(input)
    if (!result.success) {
      const field = result.error.issues[0].path[0]
      return res.set('Cache-Control','private, no-store').status(400).json({error:field==='status'?'Invalid status filter':field==='page'?'Invalid page number':'Unexpected filter'})
    }
    res.locals.list = result.data
    next()
  }
}
