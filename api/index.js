import {customerApp,customerHandler} from '../backend/src/customer-site.js'

let app
export default customerHandler(()=>app ??= customerApp(process.env))
