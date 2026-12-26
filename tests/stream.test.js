import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {initEngine,worlds} from '../src/worlds.js'
import {readBands} from '../src/planet.js'
import {buildSystem} from '../src/system.js'
import {mapSize,transferSlot,trimMaps} from '../src/stream.js'

test('2K band generation matches preview samples and respects the WASM arena',async()=>{
  const wasm=await initEngine(readFileSync('public/sky.wasm'))
  assert.equal(wasm.terrainBand(3,2048,0,257),0)
  assert.equal(wasm.terrainBand(3,2048,1023,2),0)
  assert.equal(wasm.terrainBand(3,2048,0xffffffff,2),0)
  const large=readBands(wasm,54,2048)
  const small=new Uint8Array(wasm.memory.buffer,wasm.terrain(54,512),512*256)
  for(let i=0;i<small.length;i++){
    assert.equal(small[i],large[(i%512)*4+Math.floor(i/512)*8192])
  }
})
test('material levels respect screen footprint, data saving and worker availability',()=>{
  assert.equal(mapSize(430,0),512)
  assert.equal(mapSize(60,512),512)
  assert.equal(mapSize(144,512),1024)
  assert.equal(mapSize(280,512),2048)
  assert.equal(mapSize(280,512,true),512)
  assert.equal(mapSize(280,512,false,false),1024)
})
test('material refinement retains both meshes, orientations and cloud phase then closes old images',()=>{
  let closed=0
  const photo=width=>({width,height:width/2,close(){closed++}})
  const maps=w=>({day:photo(w),companion:photo(w),night:photo(w),material:new Uint8Array(8)})
  const a=maps(512),b=maps(2048)
  const model=buildSystem(worlds[20],a,false)
  const [planet,moon]=model.parts
  model.update(.47,.31,null,.24)
  const spin=planet.uniforms.spin.value,body=planet.body
  model.sharpen(b,50,false)
  model.advance(260)
  assert.equal(model.parts[0].body,body)
  assert.equal(planet.uniforms.weather.value,.24)
  assert.equal(planet.uniforms.spin.value,spin)
  assert.equal(planet.uniforms.mixLevel.value,.5)
  assert.equal(moon.uniforms.previousDay.value.image,a.companion)
  assert.equal(moon.uniforms.dayMap.value.image,b.companion)
  assert.equal(closed,0)
  model.advance(520)
  assert.equal(closed,3)
  assert.equal(model.blending,false)
  model.dispose()
  assert.equal(closed,6)
})

test('a sharp flight material survives disposal of the first renderer and is consumed exactly once',()=>{
  const slot=transferSlot()
  const closed=[]
  const photo=width=>({width,height:width/2,close(){closed.push(width)}})
  const level=width=>({day:photo(width),companion:photo(width),night:photo(width)})
  const system=buildSystem(worlds[20],level(512),false)
  system.update(.23,.16,[-1,0,0],.04)
  system.sharpen(level(2048),50,false)
  assert.equal(system.parts[1].uniforms.bands.value,system.parts[0].uniforms.dayMap.value)
  slot.store(20,false,system.detach())
  system.dispose()
  assert.deepEqual(closed,[512,512,512])
  const {maps,yaw,weather,sun}=slot.take(20,false)
  assert.equal(maps.day.width,2048)
  assert.equal(yaw,.23)
  assert.equal(weather,.04)
  assert.deepEqual(sun,[-1,0,0])
  assert.equal(slot.take(20,false),undefined)
  buildSystem(worlds[20],maps,false).dispose()
  assert.deepEqual(closed,[512,512,512,2048,2048,2048])
})

test('cancelled transfers release bitmaps, including wrong destinations and visual styles',async()=>{
  const slot=transferSlot(5)
  let closed=0
  const put=()=>slot.store(2,false,{maps:{day:{close(){closed++}}}})
  put()
  assert.equal(slot.take(3,false),undefined)
  put()
  assert.equal(slot.take(2,true),undefined)
  put();put()
  await new Promise(resolve=>setTimeout(resolve,24))
  assert.equal(slot.take(2,false),undefined)
  assert.equal(closed,4)
})

test('memory pressure retires offscreen maps first and protects the visible flight target',()=>{
  const models=new Map(),disposed=[]
  for(let i=0;i<4;i++)models.set(i,{bytes:50,root:{visible:i===0},dispose(){disposed.push(i)}})
  trimMaps(models,100)
  assert.deepEqual(disposed,[1,2])
  trimMaps(models,0)
  assert.deepEqual(disposed,[1,2,3])
  assert(models.has(0))
})

test('zonal flow is limited to gas atmospheres and keeps a single two-sided ring pass',()=>{
  for(const id of [2,5,6,7,16,19,20]){
    const model=buildSystem(worlds[id],{day:{width:512,height:256},profile:new Uint8Array(4096)},false)
    const primary=model.parts[0]
    assert.equal(primary.uniforms.gas.value,[5,6,7,16].includes(id))
    if(primary.disc)assert.equal(primary.disc.material.forceSinglePass,true)
    model.dispose()
  }
})
