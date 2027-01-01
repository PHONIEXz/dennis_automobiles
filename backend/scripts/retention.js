import {connect,settings} from '../src/database.js'
import {retention} from '../src/retention.js'

const [date,flag,...extra]=process.argv.slice(2)
if (extra.length || (flag && flag!=='--apply')) throw Error('Expected YYYY-MM-DD [--apply]')
const db=connect(settings(process.env))
try {
  console.log(flag==='--apply'?'Removed':'Eligible',await retention(db,date,flag==='--apply'))
} finally {await db.$disconnect()}
