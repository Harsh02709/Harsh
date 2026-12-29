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

test('The sky stays crisp through stalls, swipes, URL bar motion and release',async t=>{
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
  const frame=(now,pan=true,w=390,h=844)=>sky.draw(2,w,h,0,0,now/1000,pan)
  frame(20,false)
  assert.equal(sky.ready(),false,'Yield to the trail while the sky is still on the GPU')
  completed=true
  assert.equal(sky.ready(),true)
  assert.equal(released.length,1)
  const full=[canvas.width,canvas.height,draws.at(-1)]
  assert.deepEqual(full,[585,1266,48000])
  for(const ms of [55,235,456,797,830,864]){
    frame(ms)
    assert.deepEqual([canvas.width,canvas.height,draws.at(-1)],full)
  }
  frame(900,true,390,896)
  assert.equal(canvas.height,full[1])
  frame(1190,false)
  assert.deepEqual([canvas.width,canvas.height,draws.at(-1)],full)
  frame(1240,true,844,390)
  assert.deepEqual([canvas.width,canvas.height],[1266,585])
  frame(1300,false,1366,768)
  assert.equal(draws.at(-1),96000)
  assert.ok(canvas.width>1366)
  sky.dispose()
  assert.equal(released.length,2,'Release the last pending fence on context disposal')
})

test('Only a stationary camera reuses sky pixels, with live globe and particle passes',async t=>{
  const {observatory}=await import('../src/observatory.js')
  const mock={Image:class{async decode(){}},devicePixelRatio:2}
  for(const [key,value] of Object.entries(mock)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
  }
  const calls=[],canvas={}
  let complete=true
  const gl=new Proxy({
    NO_ERROR:0,FRAMEBUFFER_COMPLETE:1,getError:()=>0,getProgramParameter:()=>true,
    getExtension:()=>null,isContextLost:()=>false,
    createFramebuffer:()=>({}),createRenderbuffer:()=>({}),
    checkFramebufferStatus:()=>complete?1:0,
    renderbufferStorage:(_,format,w,h)=>calls.push([w,h]),
    deleteRenderbuffer:()=>calls.push('free'),
    clear:()=>calls.push('clear'),
    blitFramebuffer:()=>calls.push('copy'),
    scissor:(x,y,w,h)=>calls.push(['crop',x,y,w,h]),
    drawArrays:(_,start,count)=>calls.push(count)
  },{get:(obj,key)=>obj[key]??(()=>{})})
  const sky=await observatory(canvas,gl)
  let clock=0
  function draw(time,x=0,w=390,h=844){
    calls.length=0
    sky.draw(time,w,h,x,0,clock+=.03)
    return calls
  }
  assert.deepEqual(draw(0),[3,48000])
  assert.deepEqual(draw(0),[[585,1266],3,'clear','copy',48000])
  const [,,crop]=draw(0)
  assert.deepEqual(calls,['clear','copy',crop,3,48000])
  const [,x,y,w,h]=crop
  const cx=585*.5,cy=1266*(1-.299),radius=585*.29
  assert(x<=cx-radius&&x+w>=cx+radius&&y<=cy-radius&&y+h>=cy+radius)
  assert(w*h<585*1266)
  assert.deepEqual(draw(3),[3,48000])
  assert.deepEqual(draw(3),[3,'clear','copy',48000])
  assert.deepEqual(draw(3),['clear','copy',48000])
  assert.deepEqual(draw(3,.1),[3,48000])
  assert.deepEqual(draw(3,.1,844,390),['free',3,48000])
  complete=false
  assert.deepEqual(draw(3,.1,844,390),[[1266,585],'free',3,48000])
  assert.deepEqual(draw(3,.1,844,390),[3,48000])
  sky.dispose()
})

test('a stalled mobile GPU fence has a bounded wait and a failed fence is never reused',async t=>{
  const {observatory}=await import('../src/observatory.js')
  for(const [key,value] of Object.entries({Image:class{async decode(){}},devicePixelRatio:2})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
  }
  let status=7,released=0
  const gl=new Proxy({
    NO_ERROR:0,getError:()=>0,getProgramParameter:()=>true,
    getExtension:()=>null,isContextLost:()=>false,
    TIMEOUT_EXPIRED:7,WAIT_FAILED:9,fenceSync:()=>({}),
    clientWaitSync:()=>status,deleteSync:()=>released++
  },{get:(obj,key)=>obj[key]??(()=>{})})
  for(const fail of [false,true]){
    const sky=await observatory({},gl)
    sky.draw(0,390,844,0,0,0)
    assert.equal(sky.ready(150),false)
    if(fail)status=9
    assert.throws(()=>sky.ready(fail?170:3200),/fence/)
    sky.dispose()
  }
  assert.equal(released,2)
})

test('shader preparation ends on success, context loss or timeout',async t=>{
  const {waitForPrograms}=await import('../src/quality.js')
  let lost=false,complete=false,frame
  const original=globalThis.requestAnimationFrame
  globalThis.requestAnimationFrame=fn=>{frame=fn}
  t.after(()=>{if(original)globalThis.requestAnimationFrame=original;else delete globalThis.requestAnimationFrame})
  const gl={getExtension:()=>({COMPLETION_STATUS_KHR:10}),isContextLost:()=>lost,
    getProgramParameter:(id,key)=>id===1&&key===10&&complete}
  let result=waitForPrograms(gl,[1])
  complete=true
  frame(performance.now())
  await result
  complete=false
  result=waitForPrograms(gl,[1])
  lost=true
  frame(performance.now())
  await assert.rejects(result,/lost/)
  lost=false
  result=waitForPrograms(gl,[1])
  frame(performance.now()+6000)
  await assert.rejects(result,/timeout/)
})
