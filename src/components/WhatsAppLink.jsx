import {MessageCircle} from 'lucide-react'
import {business} from '../inventory'

export default function WhatsAppLink({car,row,owner=false}) {
  const phone=owner ? (row.whatsappConsent ? row.phone : '') : business?.whatsapp
  const number=phone?.replace(/^0/,'234').replace(/^\+/,'')
  if (!/^234[789]\d{9}$/.test(number || '')) return null
  const text=row
    ? (owner?'Hello, this is Dennis Automobiles.':'Hello Dennis Automobiles.')+
      ' Can we discuss order '+row.id.slice(0,10).toUpperCase()+' for the '+row.title+'?'
    : 'Hello Dennis Automobiles, I would like to ask about '+(car.managed?'the ':'sourcing a car similar to the ')+
      car.year+' '+car.name+'. '+location.origin+'/vehicles/'+car.id
  return <a className="wa-contact" href={'https://wa.me/'+number+'?text='+encodeURIComponent(text)}
    target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true"/>
    {row?'Continue on WhatsApp':'Ask on WhatsApp'}</a>
}
