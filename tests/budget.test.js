import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {governor} from '../src/quality.js'

test('repeat stalls trigger adaptation while isolated spikes and suspensions do not',()=>{
  const adjust=governor(.5)
  for(const dt of [620,16,0,16,625])assert.equal(adjust(dt),1)
  assert.ok(adjust(625)<1)
  for(let i=0;i<10;i++)adjust(600)
  assert.equal(adjust(0),.5)
  for(let i=0;i<225;i++)adjust(16)
  assert.ok(adjust(0)>.5)
})
test('Blender distance model retains expressive rig, cloth, colours and a bounded triangle count',async()=>{
  const bytes=readFileSync('public/expedition-low.glb')
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  let faces=0,skin=0
  scene.traverse(o=>{
    if(!o.isMesh)return
    assert.ok(o.material.vertexColors)
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    if(o.material.name==='Porcelain')skin+=o.geometry.index.count/3
    faces+=o.geometry.index.count/3
  })
  assert.ok(skin>1700)
  assert.ok(faces>10000&&faces<30000, String(faces))
  for(const n of ['Mouth','BrowL','BrowR'])assert.equal(scene.getObjectByName(n).morphTargetDictionary.Wistful,0)
  for(const n of ['Head','EyeL','EyeR','Coat','BootL','BootR','ArmL','ArmR','KneeL','KneeR','ElbowL','ElbowR','Ribbon','Lining'])assert.ok(scene.getObjectByName(n),n)
})

test('A slow phone swipe reduces the sky buffer after repeated stalls and restores it at rest',async t=>{
  const {observatory}=await import('../src/observatory.js')
  for(const [key,value] of Object.entries({Image:class{async decode(){}},devicePixelRatio:2})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
  }
  const draws=[]
  const gl=new Proxy({drawArrays:(mode,start,count)=>draws.push(count),NO_ERROR:0,getError:()=>0,getProgramParameter:()=>true,
    getExtension:()=>null,isContextLost:()=>false},{get:(obj,key)=>obj[key]??(()=>{})})
  const released=[]
  let completed=false
  Object.assign(gl,{TIMEOUT_EXPIRED:7,CONDITION_SATISFIED:8,fenceSync:()=>({}),
    clientWaitSync:(_,flags,timeout)=>{
      assert.equal(timeout,0)
      assert.equal(flags,0)
      return completed?8:7
    },deleteSync:sync=>released.push(sync)})
  const canvas={}
  const sky=await observatory(canvas,gl)
  const frame=(now,moving=true)=>sky.draw(2,390,844,0,0,now,moving,now/1000)
  frame(20)
  assert.equal(sky.ready(),false,'Yield to the trail while the sky is still on the GPU')
  completed=true
  assert.equal(sky.ready(),true)
  assert.equal(released.length,1)
  const full=canvas.width
  frame(205)
  assert.equal(canvas.width,full)
  frame(410)
  assert.ok(canvas.width<full)
  frame(445,false)
  assert.equal(canvas.width,full)
  const h=canvas.height
  assert.equal(draws.at(-1),96000)
  sky.draw(2,390,844,0,0,480,true,.48,true)
  assert.ok(canvas.height<h)
  assert.equal(draws.at(-1),20000)
  assert.ok(canvas.width*canvas.height<=.25*full*h)
  const panHeight=canvas.height
  sky.draw(2,390,872,0,0,514,true,.514,true)
  assert.equal(canvas.height,panHeight)
  frame(582,false)
  assert.equal(draws.at(-1),96000)
  assert.equal(canvas.height,h)
  sky.dispose()
  assert.equal(released.length,2,'Release the last pending fence on context disposal')
})
