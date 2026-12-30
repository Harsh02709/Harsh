import assert from 'node:assert/strict'
import test from 'node:test'
import {survey} from '../src/field.js'
import {worlds} from '../src/worlds.js'
import {relief,framing} from '../src/horizon.js'

test('each lookout has a reproducible valley with an open camera corridor',()=>{
  for(const world of worlds){
    const site=survey(world)
    const a=relief(world.seed,site)
    for(const z of [-4,-12,-23])assert.ok(a(0,z)<0)
    assert.ok(Number.isFinite(a(-27,-52)))
  }
  const polar=worlds[18],site=survey(polar)
  assert.equal(relief(polar.seed,site)(18,-102),relief(polar.seed,site)(18,-102))
  assert.notEqual(relief(polar.seed,site)(18,-102),relief(22,site)(18,-102))
})
test('the lookout, waterline and high pass move in depth with a bounded field of view',()=>{
  for(const [w,h] of [[320,568],[390,625],[1440,900],[844,390]]){
    for(const zoom of [.7,1,1.6]){
      const eye={x:.1,y:-.1,zoom}
      const [a,b,c]=[0,1,2].map(mode=>framing(w,h,eye,mode))
      assert.ok(a.altitude>b.altitude&&c.altitude>a.altitude)
      assert.ok(c.z<b.z&&b.z<a.z)
      assert.ok(a.fov>.1&&a.fov<1.6)
      for(let j=0;j<=10;j++){
        const shot=framing(w,h,{...eye,travel:j*.1,rise:0},1)
        assert.ok(shot.altitude>=1&&shot.z>=b.z)
      }
    }
  }
})
