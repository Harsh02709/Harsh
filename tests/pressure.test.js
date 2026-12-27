import test from 'node:test'
import assert from 'node:assert/strict'
import {poseAt,emptyAt,runningTime} from '../src/pressure.js'

test('Wide shot, eye and empty seat stay in frame at both phone and cinema aspects',()=>{
  for(const aspect of [320/568,390/844,430/932,768/1024,1366/768,2560/1080]){
    for(let i=0;i<=runningTime*60;i++){
      const p=poseAt(i/60,aspect)
      assert(Object.values(p).flat().every(Number.isFinite))
      const [,,scale,light]=p.camera
      assert(scale>0&&light>=0&&light<=1)
    }
    const at=t=>poseAt(t,aspect)
    for(const t of [.5,4.6,6.4]){
      const [x,y,z]=at(t).camera
      assert((Math.abs(x)+335)*z<aspect/2)
      assert(Math.abs(y)*z<.5)
    }
    const {camera,head}=at(3.72)
    assert(Math.abs(camera[0]-head[0]-40*Math.cos(head[2]))<.001)
    assert(Math.abs(camera[1]-head[1]-40*Math.sin(head[2]))<.001)
    assert(camera[2]>at(2.9).camera[2]*2)
  }
})

test('The cut is fully occluded, including at the instant the figure disappears',()=>{
  for(const t of [0,emptyAt-.04,emptyAt,emptyAt+.12,runningTime]){
    assert.equal(poseAt(t,1).camera[3],0)
  }
  for(const t of [1.5,4.27,5.395,emptyAt-.001,emptyAt,6,7]){
    assert.equal(poseAt(t,1).story[0],Number(t<emptyAt))
  }
  const after=poseAt(6.1,1)
  assert.equal(after.camera[3],1)
  assert.equal(after.story[1],0)
  assert.equal(after.head[3],0)
})

test('Impacts drive breath, eye opening and the guardian reveal',()=>{
  const at=t=>poseAt(t,1)
  assert(at(1.64).head[1]>at(.6).head[1])
  assert.equal(at(2.2).head[3],0)
  assert.equal(at(3.62).head[3],1)
  assert.equal(at(4.4).action[2],1)
  assert.equal(at(4.4).story[1],1)
  assert.equal(at(5.29).head[3],0)
})

test('The final camera pull leaves the bowed figure in the wide shot before the shutter closes',()=>{
  const close=poseAt(5.158,.46)
  const end=poseAt(5.32,.46)
  assert.equal(end.head[3],0)
  assert.equal(end.story[0],1)
  assert.equal(end.camera[3],1)
  assert(close.camera[2]>end.camera[2]*5)
  assert(end.head[1]>close.head[1])
})
