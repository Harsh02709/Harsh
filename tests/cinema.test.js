import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {worlds,initEngine} from '../src/worlds.js'
import {landform,landscapeURL,fertile,fieldNote,habitats} from '../src/ecology.js'
import {neighbourhood,projectedRadius} from '../src/flight.js'
import {vein} from '../src/optics.js'
import {buildSystem} from '../src/system.js'
import {bodies} from '../src/geometry.js'

const engine=await initEngine(readFileSync('public/sky.wasm'))
function validateImage(path){
  const file=readFileSync('public/'+path+'.webp')
  assert.equal(file.subarray(8,12).toString(),'WEBP',path)
  assert.equal(file.readUInt32LE(4)+8,file.length,path)
}
test('every site has both camera data and a fallback landscape',()=>{
  const biomes=new Set(worlds.map(landform))
  assert.equal(biomes.size,12)
  for(const name of biomes){
    validateImage('surfaces/'+name)
    validateImage('surfaces/'+name+'-z')
  }
  for(const w of worlds){
    assert.equal(landscapeURL(w,'vista'),'./surfaces/'+landform(w)+'.webp')
    assert.ok(statSync('public/'+landscapeURL(w,'moon')).size>12000)
  }
  for(const asset of ['cinema/vista','cinema/cosmos','cinema/glide','maps/cirrus','maps/jets'])validateImage(asset)
  for(const effect of ['jump','entry'])assert.ok(statSync('public/cinema/'+effect+'.mp3').size>4096)
})
test('biosignals only describe fictional habitats and match their landing',()=>{
  assert.equal(new Set(habitats).size,6)
  for(const w of worlds.slice(0,16)){
    assert.equal(fertile(w),false)
    assert.equal(fieldNote(w.id),null)
  }
  for(const id of habitats){
    const w=worlds[id]
    assert.ok(fertile(w))
    assert.ok(['forest','ocean'].includes(landform(w)),w.name)
    assert.ok(fieldNote(id)[1].length>35)
  }
})
test('the tunnel cache moves, rejects overflow and keeps terrain independent',()=>{
  const tex=new Uint8Array(engine.memory.buffer,engine.tunnelMap(),1024*512*4)
  for(let i=0;i<tex.length;i++)tex[i]=(i*7+i/2907)&255
  assert.equal(engine.lens(0,512),0)
  assert.equal(engine.lens(2048,2048),0)
  const buffer=engine.lens(112,91)
  assert.ok(buffer>0)
  const pixels=new Uint8Array(engine.memory.buffer,buffer,112*91*4)
  engine.traverse(12,37)
  const first=pixels.slice()
  assert.ok(first.every((n,i)=>i%4!==3||n===255))
  engine.terrain(324,1024)
  assert.deepEqual(pixels,first)
  engine.traverse(483,699)
  assert.notDeepEqual(pixels,first)
  engine.traverse(12,37)
  assert.deepEqual(pixels,first)
})
test('spiral trails have finite endpoints at and behind the clipping plane',()=>{
  for(let i=0;i<100;i++)for(const z of [-1,0,.001,.16,1,3]){
    const [x,y]=vein(i,z,i*.013,i*1.23,.35)
    assert.ok(Math.hypot(x,y)<5)
  }
})
test('the opening flight has a deterministic destination and clear forward corridor',()=>{
  for(const compact of [true,false]){
    const cluster=neighbourhood(0,0,0,2,compact)
    assert.deepEqual(cluster,neighbourhood(0,0,0,2,compact))
    assert.deepEqual(cluster.slice(0,2).map(p=>p[4]),[2,16])
    for(const [x,y,z,r,id] of cluster.slice(4)){
      assert.ok(z<=0||z>=2090||Math.abs(x)>=z*1.04||Math.abs(y)>=z*1.32)
      assert.ok(worlds[id]&&r>0)
    }
  }
  assert.ok(projectedRadius(90,120,600)>projectedRadius(90,400,600))
  assert.ok(projectedRadius(90,0,600)<600)
})
test('all eight mesh families support rotation, independent satellites and disposal',()=>{
  const samples=new Map(worlds.map(w=>[w.form,w]))
  assert.equal(samples.size,8)
  for(const w of samples.values()){
    const parts=bodies(w)
    let released=0
    const day={close(){released++}},companion=parts.length===2?{close(){released++}}:null
    const model=buildSystem(w,{day,companion,profile:new Uint8Array(4096)},false)
    assert.equal(model.root.children.length,parts.length)
    model.update(.22,.31)
    model.root.children.forEach((group,i)=>{
      const body=group.children[0]
      assert.equal(body.material.uniforms.dayMap.value.image,i?companion:day)
      assert.equal(body.material.uniforms.spin.value,.22+parts[i].offset)
      assert.ok(body.geometry.attributes.position.array.every(Number.isFinite))
      assert.equal(group.children.some(m=>m.geometry.type==='RingGeometry'),Boolean(parts[i].ring))
    })
    model.dispose()
    assert.equal(released,parts.length)
  }
})
