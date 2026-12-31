import { verifyStorage } from './verify-storage.js'

export async function verifyOwnerService(db,{owner,store},stage=()=>{}) {
  if (!owner || !store) throw Error('Owner MFA and private R2 settings are required')
  await db.$transaction([
    db.vehicle.findFirst({select:{collections:true,featured:true,media:{select:{position:true}}}}),
    db.loginSession.count(),db.ownerStep.count()
  ])
  if (await db.vehicle.count({where:{collections:null}})) {
    throw Error('Use a dedicated managed inventory database without legacy listings')
  }
  stage('R2 image check')
  await verifyStorage(store,fetch,stage)
}
