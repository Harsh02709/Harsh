import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {seeds} from '../src/bloom.js'
import {luna} from '../src/luna.js'

test('Night Bloom reproduces four petal layers, stamens and airborne letters',()=>{
  const data=seeds()
  assert.deepEqual(data,seeds())
  assert.equal(data.length/4,12320)
  const layers=new Set()
  for(let i=0;i<data.length;i+=4){
    assert(data[i]>=0&&data[i]<=1)
    assert(Math.abs(data[i+1])<=1)
    assert(Number.isFinite(data[i+2]))
    layers.add(data[i+3])
  }
  assert.deepEqual([...layers],[0,1,2,3,-1,-2])
})

test('The Moonrise butterfly has four hinged surfaces and two steering ribbons that loop at eight seconds',()=>{
  const moth=luna(),parts=moth.body.children
  const wings=parts.filter(part=>part.material.isShaderMaterial)
  assert.equal(wings.length,4)
  const tails=parts.filter(part=>part.geometry.attributes.position.count===66)
  assert.equal(tails.length,2)
  const state=()=>tails.flatMap(part=>[...part.geometry.attributes.position.array])
  const rest=state()
  moth.advance(0,1,1)
  assert.notDeepEqual(state(),rest)
  moth.advance(8)
  assert(state().every((x,i)=>Math.abs(x-rest[i])<1e-6))
  moth.dispose()
})

test('both Moonrise cuts have posters and progressive MP4 metadata',()=>{
  for(const name of ['moonrise','lake']){
    const bytes=readFileSync('public/films/'+name+'.mp4')
    assert(bytes.indexOf('moov')>0&&bytes.indexOf('moov')<bytes.indexOf('mdat'))
    assert.equal(readFileSync('public/folio/'+name+'.webp').toString('ascii',8,12),'WEBP')
  }
})
