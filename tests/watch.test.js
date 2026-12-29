import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dust} from '../src/clock-dust.js'

async function watch(t){
  const controller=new AbortController()
  const messages=[],states=new Set()
  let worker,stops=0,localDraws=0
  const ctx={setTransform(){},fillText(){},clearRect(){},drawImage(){},fillRect(){},translate(){},
    getImageData:()=>({width:240,data:new Uint8ClampedArray(1024).fill(255)})}
  const document={createElement:()=>({style:{},getContext:()=>ctx})}
  const local={getContext:()=>({...ctx,clearRect(){localDraws++}}),remove(){}}
  const canvas={transferControlToOffscreen:()=>({}),cloneNode:()=>local,replaceWith(){},remove(){}}
  const fob={clientWidth:312,querySelector:()=>canvas,
    classList:{add:name=>states.add(name),remove:name=>states.delete(name),
      replace(a,b){states.delete(a);states.add(b)}}}
  const elements={'.chain':{append(){}},'.cinders':document.createElement(),
    '.timepiece':{offsetWidth:312},'.fob':fob}
  const loader={clientWidth:390,clientHeight:844,querySelector:key=>elements[key]}
  class Worker{
    constructor(){worker=this}
    postMessage(message){messages.push(message)}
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
    reply:data=>worker.onmessage({data})}
}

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
