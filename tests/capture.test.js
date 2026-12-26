import {test} from 'node:test'
import assert from 'node:assert/strict'
import {worlds} from '../src/worlds.js'
import {horizon,insertion} from '../src/capture.js'

test('orbital insertion starts on the selected body and meets the upper limb for every silhouette',()=>{
  for(const {id} of worlds){
    const limb=horizon(id)
    for(const [w,h] of [[1440,900],[360,780]]){
      const start={x:213,y:124,r:103}
      const first=insertion(start,limb,w,h,0)
      assert.deepEqual(first,{x:start.x,y:start.y,zoom:1})
      const end=insertion(start,limb,w,h,1)
      assert(Number.isFinite(end.zoom)&&end.zoom>=1)
      assert(Math.abs(end.x+limb.x*end.zoom*start.r-.63*w)<1e-7)
      assert(Math.abs(end.y-limb.top*end.zoom*start.r-.33*h)<1e-7)
    }
  }
})
