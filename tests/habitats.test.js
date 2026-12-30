import test from 'node:test'
import assert from 'node:assert/strict'
import {worlds} from '../src/worlds.js'
import {relief} from '../src/horizon.js'
import {survey} from '../src/field.js'
import {landform} from '../src/ecology.js'
import {readFileSync} from 'node:fs'

test('Each terrain resolves a C++ colour and depth fallback at every destination',()=>{
  const seen=new Set()
  for(const world of worlds){
    const type=survey(world).terrain
    assert.equal(type,landform(world))
    if(seen.has(type))continue
    seen.add(type)
    for(const suffix of ['','-z']){
      const file=readFileSync('public/surfaces/'+type+suffix+'.webp')
      assert.equal(file.toString('ascii',8,12),'WEBP')
    }
  }
  assert.equal(seen.size,12)
})
test('A constant seed yields distinct sections through the seven flagship landforms',()=>{
  const profiles=new Set()
  for(const id of [2,16,18,19,20,21,32]){
    const site=survey(worlds[id])
    const get=relief(226,site)
    profiles.add(Array.from({length:65},(_,i)=>get(i-32,-83).toFixed(3)).join(','))
    assert.ok(get(0,-23)<0)
  }
  assert.equal(profiles.size,7)
})
