import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {aperture,blocking,divePose,elevations,station} from '../src/composition.js'

const terrain=readFileSync('public/cinema/relief.bin')
const buffer=terrain.buffer.slice(terrain.byteOffset,terrain.byteOffset+terrain.length)
test('Both summit meshes put the boot contact point on the same stable platform',()=>{
  for(const step of [1,2]){
    const {index,positions,uv}=elevations(buffer,step)
    assert.equal(positions.length*2,uv.length*3)
    assert.ok(index.every(i=>i>=0&&i<positions.length/3))
    let found=0
    for(let i=0;i<positions.length;i+=3){
      const [x,y,z]=positions.slice(i,i+3)
      if(Math.hypot(x,z+6)<.145){found++;assert.ok(Math.abs(y-station)<.002)}
    }
    assert.ok(found>0)
  }
  assert.throws(()=>elevations(new ArrayBuffer(100)),RangeError)
})
test('Off-axis portrait and landscape cameras keep the silhouette clear of the launch target',()=>{
  for(const [w,h] of [[320,568],[390,844],[768,1024],[844,390],[1440,900],[2560,1080]]){
    const {foot,anchor,disc,axis,focus,size}=blocking(w,h)
    const boot=foot-.218/aperture-station/(6*aperture)
    assert.ok(Math.abs(foot-boot)<.0001)
    assert.ok(Math.hypot((anchor-axis)*w,(boot-focus)*h-size)>.19*disc)
    assert.ok(boot<.85&&boot>.43)
  }
})
test('Launch starts in the still projection and ends in the centre of the tunnel',()=>{
  assert.deepEqual(divePose(0),{pan:0,zoom:1,travel:0,launch:0})
  for(let i=1;i<200;i++){
    const before=divePose((i-1)*.01),next=divePose(i*.01)
    for(const key in before)assert.ok(next[key]>=before[key])
  }
  assert.equal(divePose(1.7).pan,1)
})

import {tidalView} from '../src/composition.js'
test('High Tide keeps the planetary centre and Moth within the usable stage',()=>{
  for(const [w,h] of [[320,568],[390,844],[760,900],[900,412],[1280,720],[1680,1050]]){
    const {foot,size,disc,anchor,axis,focus}=tidalView(w,h)
    assert.ok(foot*h-size>0&&anchor*w+.45*size<w)
    assert.ok(focus>0&&axis*w-.190625*disc>0&&axis*w+.190625*disc<w)
  }
})
