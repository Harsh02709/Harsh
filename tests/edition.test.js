import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {initEngine,worlds,fiction} from '../src/worlds.js'
import {survey,heights,landingImage} from '../src/field.js'
import {governor} from '../src/quality.js'
import {layout} from '../src/letters.js'
import {projects,experiments,person} from '../src/showcase.js'
import {readRoute,routeHash} from '../src/routes.js'

test('each fictional landing has a repeatable site with its own coordinates and wind',()=>{
  const records=fiction.map(survey)
  assert.equal(new Set(records.map(r=>[r.latitude,r.longitude,r.wind].join('/'))).size,256)
  for(const world of worlds){
    const site=survey(world)
    assert.ok(site.region&&site.weather&&site.event)
    assert.deepEqual(site,survey({...world}))
    assert.ok(Number.isFinite(site.amplitude))
    if(site.plate)assert.equal(readFileSync('public/'+landingImage(world,'vista')).subarray(8,12).toString(),'WEBP')
  }
})
test('landscape data survives subsequent WASM arena writes',async()=>{
  const engine=await initEngine(readFileSync('public/sky.wasm'))
  assert.ok(engine)
  const map=heights(worlds[20]),copy=map.slice()
  assert.equal(map.length,256*128)
  assert.notDeepEqual(map,heights(worlds[19]))
  assert.deepEqual(map,copy)
  assert.deepEqual(heights(worlds[20]),map)
})
test('links restore every world, professional view and case study',()=>{
  for(const {id} of worlds)for(const scene of ['space','fly','land']){
    const hash=routeHash({scene,id})
    assert.deepEqual(readRoute('#'+hash),{scene,id,page:null,initial:null})
  }
  assert.equal(readRoute('#classic').scene,'classic')
  assert.equal(readRoute('#land/272').scene,'home')
  assert.equal(readRoute('#constructor').scene,'home')
  for(const [page,data] of [['projects',projects],['lab',experiments]])data.forEach((p,initial)=>{
    const hash=routeHash({page,initial})
    assert.equal(readRoute(hash).initial,initial)
    assert.equal(readRoute(hash,{orbit:true,scene:'classic',id:2}).scene,'classic')
    assert.ok(p.name&&p.category&&p.summary&&p.cover)
    if(p.flow)assert.ok(p.detail&&p.flow.length===4)
    else assert(p.status||p.role)
    if(p.challenge)assert.ok(p.outcome)
  })
  assert.equal(person.resumeLabel,'Resume')
})
test('the single line and stacked wordmarks use the same outlines',()=>{
  const a=layout(true),b=layout(false)
  assert.equal(a.items.length,13)
  assert.deepEqual(a.items.map(i=>i.path),b.items.map(i=>i.path))
  assert.ok(a.width>b.width&&a.height<b.height)
  for(const face of [a,b]){
    assert.equal(face.items.filter(i=>i.accent).length,1)
    assert.equal(face.items.filter(i=>i.hole).length,2)
    assert.equal(face.items.at(-1).x+20,face.width)
  }
})
test('resolution ignores one-off stalls, drops under load and recovers slowly',()=>{
  const budget=governor()
  assert.equal(budget(500),1)
  for(let i=0;i<300;i++)budget(45)
  assert.equal(budget(0),.58)
  for(let i=0;i<75;i++)budget(16)
  assert.equal(budget(0),.58)
  for(let i=0;i<150;i++)budget(16)
  assert.ok(budget(0)>.58&&budget(0)<1)
})
