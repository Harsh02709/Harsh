import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {cameraAxes,steadySky} from '../src/firmament.js'

test('flight ray projection is invertible through turns and pitch extrema',()=>{
  for(const a of [-2.5,0,1.71,2*Math.PI])for(const b of [-1.48,.3,1.48]){
    const basis=new T.Matrix3().fromArray(cameraAxes(a,b))
    assert.ok(Math.abs(basis.determinant()-1)<1e-10)
    const ray=new T.Vector3(.32,-.17,1)
    const world=ray.clone().applyMatrix3(basis)
    assert.ok(ray.distanceTo(world.applyMatrix3(basis.clone().transpose()))<1e-10)
  }
})

import {flyby} from '../src/flyby.js'
test('guided flyby starts on pose, clears the entire ring system and stops',()=>{
  const pose={x:-30,y:5,z:125,yaw:14,pitch:-.5}
  const path=flyby(pose,{centre:[123,-90,630],radius:130})
  for(const k in pose)assert.ok(Math.abs(path(0)[k]-pose[k])<.000001)
  for(let i=0;i<1800;i++){
    const a=path(i/100)
    assert.ok(Math.hypot(a.x-123,a.y+90,a.z-630)>=130*2.33)
    assert.ok(Number.isFinite(a.yaw+a.pitch+a.bank))
  }
  assert.ok(path(18).done)
})

test('a stable bearing resolves once and turning or resizing invalidates the cached projection',()=>{
  const choose=steadySky()
  assert.equal(choose('north',20),'direct')
  assert.equal(choose('north',120),'direct')
  assert.equal(choose('north',212),'resolve')
  assert.equal(choose('north',220),'reuse')
  assert.equal(choose('east',221),'direct')
  assert.equal(choose('west',222),'direct')
  assert.equal(choose('north',230),'direct')
  assert.equal(choose('north',420),'resolve')
  assert.equal(choose('portrait',600),'direct')
})
