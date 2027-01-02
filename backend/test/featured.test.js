import test from 'node:test'
import assert from 'node:assert/strict'
import {access} from 'node:fs/promises'
import {stock} from '../../src/data/catalogue.js'
import {photos} from '../../src/data/photos.js'
import {featuredCars} from '../../src/featured.js'

test('homepages share three photographed listings ahead of nine illustrated cars', async ()=>{
  assert.equal(stock.length,12)
  assert.equal(new Set(stock.map(car=>car.id)).size,12)
  const featured=featuredCars(stock,photos)
  assert.deepEqual(featured.map(car=>car.id),[10,11,12])
  assert.deepEqual(featured,stock.slice(0,3))
  for(const car of stock) {
    assert.ok(!car.managed)
    if(car.photo) {
      assert.equal(car.year+' '+car.name,car.photo.model)
      assert.deepEqual(car.views,['/featured/'+car.photo.file])
    } else assert.equal(car.views.length,6)
    for(const view of car.views) await access(new URL('../../public'+view,import.meta.url))
  }
  assert.deepEqual(featuredCars(stock.slice(1),photos).map(car=>car.id),[11,12])
  assert.deepEqual(featuredCars(stock.slice(3),photos),[])
})
