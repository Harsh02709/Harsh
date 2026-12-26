import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {neighbourhood,projectedRadius,sightlines} from '../src/flight.js'
import {bodies} from '../src/geometry.js'
import {worlds} from '../src/worlds.js'
import {clothTail} from '../src/puppet.js'
import {buildSystem} from '../src/system.js'

test('outer rings and detached moons clear each other, including at maximum tilt',()=>{
  for(const world of worlds){
    if(!['twins','moon'].includes(world.form))continue
    const [a,b]=bodies(world)
    const extent=p=>p.size*(p.ring||1+p.rough)
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>extent(a)+extent(b),world.name)
  }
})
test('every launch clears the full visible system on both screens',()=>{
  for(const {id} of worlds)for(const [w,h] of [[1440,900],[390,844]]){
    const focus=Math.min(w*1.08,h*.99)
    const points=neighbourhood(0,0,0,id,w<h)
    for(const offset of [0,54]){
      const items=points.flatMap(([x,y,z,r,i])=>{
        const d=z-offset
        if(d<1||d>=1960)return []
        const px=w/2+focus*x/d,py=h/2-focus*y/d,R=projectedRadius(r,d,focus)
        if(px< -1.2*R||px>w+1.2*R||py< -1.2*R||py>h+1.2*R)return []
        return [{id:i,x:px,y:py,d,r:R}]
      })
      const visible=sightlines(items,focus)
      assert.equal(visible[0].id,id)
      assert.ok(visible.length>=2,worlds[id].name)
      assert.ok(visible[1].fade>.92,worlds[id].name+' has a dim secondary target')
      for(const a of visible)for(const b of visible)if(a!==b){
        assert.notEqual(a.id,b.id)
        assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>1.2*(a.r+b.r))
      }
    }
  }
})
test('picking drops projected collisions and duplicate worlds nearest first',()=>{
  const view=sightlines([{id:5,r:20,x:40,y:41,d:310},{id:2,r:40,x:10,y:15,d:90},{id:2,r:7,x:600,y:22,d:630}],720)
  assert.deepEqual(view.map(p=>p.id),[2])
})
test('the shipped rig has two cloth meshes and all expression weights',async()=>{
  const bytes=readFileSync('public/expedition.glb')
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
  for(const name of ['Ribbon','Lining']){
    const mesh=scene.getObjectByName(name)
    const pos=mesh.geometry.attributes.position,original=pos.clone()
    const pin=Array.from({length:pos.count},(_,i)=>i).sort((a,b)=>pos.getX(a)-pos.getX(b))[0]
    const update=clothTail(mesh,name==='Ribbon'?0:.29,-1.4)
    for(let i=0;i<120;i++)update(i/30,i%4?.033:.05,true,Math.sin(i/25),+(i>60),.72)
    assert.ok(pos.array.every(Number.isFinite))
    assert.ok(mesh.geometry.attributes.normal.array.every(Number.isFinite))
    assert.ok(Math.abs(pos.getY(pin)-original.getY(pin))<.015)
    assert.ok(pos.array.some((v,i)=>Math.abs(v-original.array[i])>.04))
  }
  for(const name of ['BrowL','BrowR','Mouth'])assert.equal(scene.getObjectByName(name).morphTargetDictionary.Wistful,0)
})

test('the planet, its atmospheric shell and its rings track one moving key',()=>{
  const model=buildSystem(worlds[16],{day:{},profile:new Uint8Array(4096)},false)
  model.update(.24,.18,[.71,-.5,.32])
  for(const group of model.root.children){
    const [body,disc,air]=group.children
    const key=body.material.uniforms.keyLight.value
    assert.equal(key,air.material.uniforms.keyLight.value)
    assert.ok(key.x>0&&key.y<0)
    const local=disc.material.uniforms.localSun.value
    assert.ok(local.clone().applyQuaternion(group.quaternion).distanceTo(key)<1e-6)
  }
  model.dispose()
})
