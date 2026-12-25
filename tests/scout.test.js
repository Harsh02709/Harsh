import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startingPoint,moveScout,clearance} from '../src/scout.js'
import {worlds} from '../src/worlds.js'
import {survey} from '../src/field.js'
import {relief} from '../src/horizon.js'

test('survey camera bounds a stalled frame, diagonal speed, height and the limits of the valley',()=>{
  const lens=startingPoint()
  moveScout(lens,{side:1,ahead:1,climb:1},99)
  assert(Math.abs(Math.hypot(lens.east,lens.forward)-1)<.0001)
  for(let i=0;i<200;i++)moveScout(lens,{side:1,ahead:1,climb:1},.1)
  assert.deepEqual(lens,{east:22,forward:44,lift:17})
  for(let i=0;i<200;i++)moveScout(lens,{side:-1,ahead:-1,climb:-1},.1)
  assert.deepEqual(lens,{east:-22,forward:-4,lift:-2})
})
test('flight volume clears the terrain and sea across all 272 destinations',()=>{
  for(const world of worlds){
    const height=relief(world.seed,survey(world))
    for(let x=-22;x<=22;x+=4)for(let z=-10;z>=-64;z-=6){
      const y=clearance(x,z,1.4,height)
      assert(y>=1.45&&y>=height(x,z)+2)
    }
  }
})

test('Serein survey camera clears the floating forest canopy',()=>{
  const ground=()=>0
  assert(clearance(12.7,-36,2,ground,true)>12)
  assert(clearance(-17,-44,2,ground,true)>13)
})
