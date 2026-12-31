import {useRef,useState} from 'react'

export async function customerApi(path,method='GET',data,key) {
  const headers = {'X-Catalogue':'browser','Content-Type':'application/json'}
  if (key) headers['Idempotency-Key'] = key
  const response = await fetch('/api/v1/'+path,{headers,method,body:JSON.stringify(data),cache:'no-store'})
  if (response.status===401) throw Error('Please sign in again.')
  const result = await response.json()
  if (!response.ok) throw Error(result.error || 'Please try again.')
  return result
}

export function useSubmission(path) {
  const previous = useRef({})
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  async function send(data,done) {
    const body = JSON.stringify(data)
    if (previous.current.body!==body) previous.current={body,key:crypto.randomUUID()}
    setBusy(true)
    setError('')
    try { done(await customerApi(path,'POST',data,previous.current.key)) }
    catch(e) { setError(e.message) }
    finally { setBusy(false) }
  }
  return {busy,error,send}
}
