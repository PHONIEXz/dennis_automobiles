export const wat = value=>new Date(value).toLocaleString('en-NG',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Lagos'})+' WAT'
export const stages={
  approved:'Order approved',suggest:'Collection time requested',schedule:'Collection confirmed',
  ready:'Ready for collection',dispatch:'Out for delivery',progress:'Delivery update',
  collected:'Collected',delivered:'Delivered',cancelled:'Order cancelled'
}
export function describe(event) {
  const eta=['dispatch','progress'].includes(event.stage)
  return [stages[event.stage],event.at && (eta?'Expected arrival ':'')+wat(event.at),event.note].filter(Boolean).join(' · ')
}
