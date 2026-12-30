import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {fiction,worlds,landingTypes,wrap,randomWorld,selectWorld,rng,read,save} from '../src/worlds.js'
import {cell,columns,tileSize,position,atlasURL} from '../src/atlas.js'
import {flightLabels} from '../src/flight.js'
import {lensUV,projectTrail,streams} from '../src/optics.js'
import {bodies,silhouette,walkerPath} from '../src/geometry.js'
import {person,companion,projects,experiments} from '../src/showcase.js'

const {instance:{exports:engine}}=await WebAssembly.instantiate(readFileSync('public/sky.wasm'))

test('the multiverse is distinct from the sixteen real destinations',()=>{
  assert.equal(fiction.length,256)
  assert.equal(worlds.length,272)
  assert.equal(worlds[2].name,'Earth')
  assert.equal(worlds[5].name,'Saturn')
  assert.equal(new Set(worlds.map(w=>w.name)).size,worlds.length)
  assert.equal(new Set(worlds.map(w=>w.seed)).size,worlds.length)
  assert.equal(fiction[0].id,16)
  assert.ok(fiction.every(w=>w.zone==='Multiverse'))
  assert.deepEqual(new Set(fiction.map(w=>w.landing)),new Set(landingTypes))
  assert.equal(landingTypes.length,9)
})
test('shape, profile, orbit and landing are stable and fit the camera',()=>{
  const shapes=new Set()
  for(const w of worlds){
    shapes.add(w.form)
    assert.deepEqual(bodies(w),bodies({...w}))
    assert.ok(!walkerPath(w).includes('NaN'))
    for(const b of bodies(w)){
      for(let i=0;i<180;i++){
        const a=i*Math.PI/90,r=b.size*silhouette(b,a,w.seed)
        assert.ok(r>0)
        const x=Math.cos(a)*r,y=Math.sin(a)*r*b.flat
        assert.ok(Math.abs(b.x+x*Math.cos(b.ax)-y*Math.sin(b.ax))<=1.2,w.name)
        assert.ok(Math.abs(b.y+x*Math.sin(b.ax)+y*Math.cos(b.ax))<=1.2,w.name)
      }
      if(b.ring)assert.ok(b.ring>1.08&&b.size*b.ring+Math.abs(b.x)<1.2)
    }
    const file=['ridge','basalt'].includes(w.landing)?w.landing:'landings/'+w.landing
    assert.ok(statSync('public/'+file+'.webp').size>12000)
  }
  assert.equal(shapes.size,8)
  const pair=bodies(fiction[0])
  assert.ok(pair.length===2&&pair.every(b=>b.ring>1.8)&&pair[0].ax*pair[1].ax<0)
})
test('random travel never returns the current world or a real system',()=>{
  const source=rng(6),encountered=new Set()
  let id=2
  for(let n=0;n<5000;n++){
    const next=randomWorld(id,source)
    assert.ok(next>=16&&next<worlds.length&&next!==id)
    encountered.add(next);id=next
  }
  assert.equal(encountered.size,256)
  assert.equal(wrap(-1),worlds.length-1)
  assert.equal(wrap(worlds.length),0)
  assert.equal(selectWorld(-100).name,'Earth')
  assert.equal(read('none',2),2)
  assert.doesNotThrow(()=>save('invalid',[]))
})
test('C++ terrain fills the requested power of two, wraps and repeats',()=>{
  const field=(seed,w)=>new Uint8Array(engine.memory.buffer,engine.terrain(seed,w),w*w/2).slice()
  const a=field(187,512)
  assert.notDeepEqual(a,field(188,512))
  assert.deepEqual(a,field(187,512))
  let error=0
  for(let row=0;row<256;row++)error+=Math.abs(a[row*512]-a[row*512+511])
  assert.ok(error/256<10)
  assert.equal(engine.terrain(0,1),0)
  assert.equal(engine.terrain(1,2048),0)
  assert.ok(engine.terrain(1,1024)>0)
})
test('sector travel is reproducible and acceleration stays bounded',()=>{
  assert.notEqual(engine.sector(-64,1,12),engine.sector(-64,2,12))
  assert.equal(engine.sector(4,-3,3),engine.sector(4,-3,3))
  let speed=0
  for(let f=0;f<100;f++)speed=engine.approach(speed,1,.016)
  assert.ok(speed>.98&&speed<=1)
  assert.ok(engine.approach(speed,0,32)<speed)
  assert.equal(engine.approach(speed,1,-1),speed)
})
for(const model of ['moth.glb','expedition.glb'])test(model+' has both expressions and every live joint',async()=>{
  const file=readFileSync('public/'+model)
  const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
  for(const name of ['Moth','Coat','Head','EyeL','EyeR','BootL','BootR','ArmL','ArmR','Ribbon','Lining']){
    assert.ok(scene.getObjectByName(name),name)
  }
  for(const name of ['Mouth','BrowL','BrowR']){
    const joint=scene.getObjectByName(name)
    assert.equal(joint.morphTargetDictionary.Wistful,0)
    assert.ok(joint.geometry.morphAttributes.position[0].array.some(x=>Math.abs(x)>.001))
  }
})
test('local images, audio, notices and the résumé PDF are present',()=>{
  for(const [key,path] of Object.entries(companion))if(key!=='name')assert.ok(statSync('public/'+path).size>5000)
  const files=worlds.slice(0,8).map(w=>'maps/'+w.name.toLowerCase())
  files.push('maps/milky-way','maps/nightmap','maps/moon','maps/clouds','horizon','eclipse')
  for(const path of files)assert.equal(readFileSync('public/'+path+'.webp').subarray(8,12).toString(),'WEBP')
  assert.ok(statSync('public/maps/rings.png').size>500)
  for(const s of ['step','portal','orbit','wind'])assert.ok(statSync('public/'+s+'.mp3').size>4096)
  assert.match(readFileSync('public/NOTICE.txt','utf8'),/Solar System Scope/)
  assert.equal(readFileSync('public/'+person.resume).subarray(0,5).toString(),'%PDF-')
  assert.match(readFileSync('src/main.jsx','utf8'),/href=\{person.resume\} download/)
  assert.ok(projects.length>=2&&experiments.length>=2)
  for(const item of [...experiments,...projects])if(item.link)assert.equal(new URL(item.link).protocol,'https:')
})

test('every destination has a unique, addressable cell within the flight atlas',()=>{
  const data=readFileSync('public/'+atlasURL)
  assert.equal(data.subarray(8,16).toString(),'WEBPVP8X')
  const w=data.readUIntLE(24,3)+1,h=data.readUIntLE(27,3)+1
  assert.equal(w,tileSize*columns)
  assert.equal(h,tileSize*Math.ceil(worlds.length/columns))
  const seen=new Set()
  for(const world of worlds){
    const [x,y]=cell(world.id)
    assert.ok((x+1)*tileSize<=w&&(y+1)*tileSize<=h)
    seen.add(position(world.id,worlds.length).backgroundPosition)
  }
  assert.equal(seen.size,worlds.length)
})
test('the wormhole samples valid sky pixels and trails at the horizon stay finite',()=>{
  for(const r of [0,.62,.99,.9999,1,1.003,1.6,3.4])for(let i=0;i<360;i++){
    const a=i*Math.PI/180,[x,y]=lensUV(r*Math.cos(a),r*Math.sin(a))
    assert.ok(x>=0&&x<1&&y>=0&&y<1)
  }
  const particles=streams(42,950)
  assert.deepEqual(particles,streams(42,950))
  for(const p of particles)for(const z of [0,p.z,1,.00001]){
    const [x,y]=projectTrail(p.angle,z,.96,p.radius)
    assert.ok(Math.hypot(x,y)<8)
  }
})
test('flight labels favour the target and do not collide or exceed the mobile budget',()=>{
  const planets=[
    {id:16,x:207,y:330,r:27,d:74},{id:18,x:199,y:328,r:28,d:78},
    {id:18,x:115,y:255,r:23,d:118},{id:22,x:103,y:452,r:15,d:150},
    {id:23,x:296,y:264,r:20,d:180},{id:24,x:10,y:44,r:34,d:220}
  ]
  const results=flightLabels(planets,16,390,800)
  assert.equal(results.length,2)
  assert.equal(results[0].id,16)
  assert.ok(results[0].y-results[1].y>=35)
  assert.ok(results.every(n=>n.x-n.half>=0&&n.x+n.half<390&&n.y>180))
  assert.deepEqual(flightLabels([],16,1400,840),[])
})
