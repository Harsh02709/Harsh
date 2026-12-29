import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dust} from '../src/clock-dust.js'

async function watch(t,{failSend=false,failPaint=false}={}){
  const controller=new AbortController()
  const messages=[],states=new Set()
  let worker,stops=0,localDraws=0
  const ctx={setTransform(){},fillText(){},clearRect(){},drawImage(){},fillRect(){},translate(){},
    getImageData:()=>({width:240,data:new Uint8ClampedArray(1024).fill(255)})}
  const document={createElement:()=>({style:{},getContext:()=>ctx})}
  const local={getContext:()=>({...ctx,clearRect(){if(failPaint)throw Error('lost canvas');localDraws++}}),remove(){}}
  const canvas={transferControlToOffscreen:()=>({}),cloneNode:()=>local,replaceWith(){},remove(){}}
  const fob={clientWidth:312,querySelector:()=>canvas,
    classList:{add:name=>states.add(name),remove:name=>states.delete(name),
      replace(a,b){states.delete(a);states.add(b)}}}
  const elements={'.chain':{append(){}},'.cinders':document.createElement(),
    '.timepiece':{offsetWidth:312},'.fob':fob}
  const loader={clientWidth:390,clientHeight:844,querySelector:key=>elements[key]}
  class Worker{
    constructor(){worker=this}
    postMessage(message){
      if(failSend&&typeof message==='number')throw Error('closed worker')
      messages.push(message)
    }
    terminate(){stops++}
  }
  for(const [key,value] of Object.entries({document,Worker,Image:class{async decode(){}},
    createImageBitmap:async()=>({}),devicePixelRatio:2,addEventListener(){},performance:{now:()=>100}})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
  }
  t.after(()=>controller.abort())
  const clock=dust(loader,controller.signal)
  await new Promise(resolve=>setImmediate(resolve))
  return {controller,states,clock,messages,stops:()=>stops,localDraws:()=>localDraws,
    reply:data=>worker.onmessage?.({data}),messageError:()=>worker.onmessageerror?.()}
}

test('receiving the artwork without finishing setup falls back to the original canvas renderer',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {reply,states,stops,clock,localDraws}=await watch(t)
  reply('received')
  t.mock.timers.tick(810)
  assert.equal(stops(),1)
  assert.ok(states.has('forming')&&!states.has('pending'))
  reply('ready')
  clock.draw(200,200,0)
  assert.equal(localDraws(),1)
  clock.draw(3700,3700,0)
  await clock.ready
  assert.ok(states.has('wound'))
})

test('a missing frame acknowledgement resumes locally without restarting the watch',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {reply,stops,clock,localDraws,messages}=await watch(t)
  reply('ready')
  clock.draw(200,200,0)
  reply('drawn')
  t.mock.timers.tick(950)
  assert.equal(stops(),0,'an idle worker has no pending deadline')
  clock.draw(1400,1400,0)
  t.mock.timers.tick(450)
  assert.equal(stops(),1)
  reply('drawn')
  clock.draw(1900,1900,0)
  assert.equal(localDraws(),1)
  assert.equal(messages.length,3)
  clock.draw(3700,3700,0)
  await clock.ready
})

test('a delivery error or a failed local drawing still releases the loader',async t=>{
  const {reply,stops,states,clock}=await watch(t,{failSend:true,failPaint:true})
  reply('ready')
  clock.draw(200,200,0)
  assert.equal(stops(),1)
  clock.draw(300,300,0)
  assert.ok(states.has('wound'))
  await clock.ready
})

test('malformed worker messages recover and abort cleans up the outstanding timer',async t=>{
  t.mock.timers.enable({apis:['setTimeout']})
  const {reply,messageError,controller,stops,clock,localDraws}=await watch(t)
  reply('ready')
  clock.draw(200,200,0)
  messageError()
  assert.equal(stops(),1)
  clock.draw(300,300,0)
  assert.equal(localDraws(),1)
  controller.abort()
  t.mock.timers.tick(1000)
  clock.draw(1500,1500,0)
  assert.equal(localDraws(),1)
  await clock.ready
})

test('watch sends only one unacknowledged frame and releases the worker on time',async t=>{
  const {states,messages,reply,clock,controller,stops}=await watch(t)
  assert.equal(messages.shift().size,540)
  reply('ready')
  assert.ok(states.has('forming'))
  for(const now of [150,200,250])clock.draw(now,now,0)
  assert.deepEqual(messages,[.05])
  reply('drawn')
  clock.draw(300,300,0)
  assert.deepEqual(messages,[.05,.2])
  clock.draw(3700,3700,0)
  await clock.ready
  assert.ok(states.has('wound'))
  controller.abort()
  assert.equal(stops(),1)
})

test('a failed worker continues drawing locally at the same point in the wind-up',async t=>{
  const {reply,clock,localDraws,stops}=await watch(t)
  reply('ready')
  clock.draw(1400,1400,0)
  reply('failed')
  assert.equal(stops(),1)
  clock.draw(1500,1500,0)
  assert.equal(localDraws(),1)
  clock.draw(3700,3700,0)
  await clock.ready
})
