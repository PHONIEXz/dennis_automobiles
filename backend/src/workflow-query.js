import { parse } from 'node:querystring'

// Hosting adapters can cache req.query before the owner rewrite strips ownerPath.
// Read the rewritten URL instead. Repeated keys stay arrays for strict validation.
export function workflowQuery(req) {
  const separator = req.url.indexOf('?')
  return separator < 0 ? {} : parse(req.url.slice(separator+1))
}
