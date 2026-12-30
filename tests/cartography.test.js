import test from 'node:test'
import assert from 'node:assert/strict'
import {address,system} from '../src/cartography.js'
import {worlds,firstFiction} from '../src/worlds.js'

test('all filtered galaxy addresses are finite, unique and independent of list order',()=>{
  const locations=worlds.map(w=>address(w.id,false))
  assert.equal(new Set(locations.map(String)).size,worlds.length)
  for(const {id} of [...worlds].reverse()){
    assert.deepEqual(address(id,false),locations[id])
    assert(Math.hypot(...locations[id])<8.5)
  }
})
test('real system markers sit on the corresponding inclined guide',()=>{
  for(let i=0;i<firstFiction;i++){
    const {centre,radius}=system(i)
    const offset=address(i,true).map((c,j)=>c-centre[j])
    assert(Math.abs(Math.hypot(...offset)-radius)<1e-10)
  }
})
