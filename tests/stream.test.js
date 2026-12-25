import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {initEngine,worlds} from '../src/worlds.js'
import {readBands} from '../src/planet.js'
import {buildSystem} from '../src/system.js'
import {mapSize} from '../src/stream.js'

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
