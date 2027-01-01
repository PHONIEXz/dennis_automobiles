import PDFDocument from 'pdfkit'
import {readFileSync} from 'node:fs'
import {buffer} from 'node:stream/consumers'

const font=readFileSync(new URL('./fonts/DejaVuSans.ttf',import.meta.url))
const date=value=>value.toLocaleString('en-NG',{dateStyle:'medium',timeStyle:'short',timeZone:'Africa/Lagos'})+' WAT'
const clean=value=>String(value).replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]+/g,' ').trim()

export function confirmation(order) {
  const doc=new PDFDocument({size:'A4',margin:44,font,info:{Title:'Order confirmation',Author:'Dennis Automobiles'}})
  const result=buffer(doc)
  const green='#0c5746',ink='#123937'
  const ref=order.id.slice(0,10).toUpperCase()
  doc.rect(0,0,596,136).fill('#103b3d')
  doc.fillColor('#99efc2').fontSize(12).text('DENNIS AUTOMOBILES',44,31,{characterSpacing:2})
  doc.fillColor('white').fontSize(25).text('Order confirmation',44,68)
  doc.fontSize(11).text('Reference  '+ref,44,106)
  doc.fillColor(green).text(order.status,390,155,{width:160,align:'right'})
  doc.fillColor(ink).fontSize(19).text(clean(order.title),44,180,{width:507})
  doc.moveDown(0.5).fontSize(17).fillColor(green).text('₦'+order.price.toLocaleString('en-NG'))
  doc.moveDown().fontSize(10).fillColor(ink)
  const line=(label,value)=>{
    if (!value) return
    const y=doc.y+10
    doc.moveTo(44,y).lineTo(551,y).strokeColor('#c8ded8').stroke()
    doc.fillColor(green).fontSize(10).text(label,44,y+11,{width:126})
    doc.fillColor(ink).fontSize(11).text(clean(value),174,y+10,{width:377,lineGap:2})
  }
  line('Customer',order.customer.name)
  line('Ordered',date(order.createdAt))
  line('Approved',date(order.approvedAt))
  line('Handover',order.method)
  if (order.status==='COMPLETED') line('Completed',date(order.updatedAt))
  else {
    const appointment=order.events.find(e=>e.stage==='schedule')
    const latest=order.events[0]
    if (appointment?.at) {
      line('Collection',date(appointment.at))
      line('Garage',appointment.note)
    }
    if (['dispatch','progress'].includes(latest?.stage) && latest.at) line('Expected arrival',date(latest.at))
  }
  doc.moveDown(2).fillColor(green).fontSize(11).text('This confirms your order only.',44,doc.y,{width:507})
  doc.moveDown(0.4).fillColor(ink).fontSize(10).text('It does not confirm payment or transfer ownership. Check your dashboard for current handover details.',{width:507,lineGap:3})
  doc.moveDown(2).fontSize(9).text('Generated '+date(new Date()))
  doc.end()
  return result
}
