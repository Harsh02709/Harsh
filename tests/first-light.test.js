import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {exposure,pageReady} from '../src/first-light.js'

const html=readFileSync('index.html','utf8')
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1]

function visit({hash='',search='',nav='navigate',referrer='',reduce=false,saveData=false}={}){
  const events=new EventTarget(),classes=new Set()
  const loader=Object.assign(new EventTarget(),{dataset:{},hidden:true,remove(){this.gone=true}})
  const root={inert:false,append(node){this.firstElementChild=node}}
  const elements={root,'first-light':loader,'entry-backup':{content:{cloneNode:()=>'links'}}}
  let timer
  runInNewContext(script,{
    URLSearchParams,Event,location:{hash,search,origin:'https://example.org',pathname:'/folio/'},
    document:{referrer,getElementById:key=>elements[key],
      documentElement:{classList:{add:key=>classes.add(key),remove:key=>classes.delete(key)}}},
    navigator:{connection:{saveData}},matchMedia:()=>({matches:reduce}),
    performance:{now:()=>35,getEntriesByType:()=>[{type:nav}]},
    setTimeout(fn,ms){timer={fn,ms};return timer},clearTimeout(id){if(id===timer)timer=null},
    addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events)
  })
  return {root,loader,events,classes,timer:()=>timer}
}

test('a normal load has no logo, skip control or secondary action',()=>{
  const view=html.split('<div id="first-light"')[1].split('<script>')[0]
  assert.match(view,/Loading/)
  assert.doesNotMatch(view,/Harsh|Khatri|signet|<button|skip|<a |intro/i)
  const {loader,root,events,timer,classes}=visit()
  assert.equal(loader.hidden,false)
  assert.ok(root.inert)
  assert.ok(classes.has('home-loading'))
  events.dispatchEvent(Object.assign(new Event('keydown'),{key:'Escape'}))
  assert.ok(root.inert)
  root.firstElementChild='home'
  loader.dispatchEvent(new Event('reveal'))
  assert.equal(root.firstElementChild,'home')
  assert.ok(!root.inert&&loader.gone&&!classes.size&&!timer())
})

test('the loading window accounts for the fade even when a request hangs',()=>{
  assert.equal(exposure(2799,true).reveal,false)
  assert.equal(exposure(2800,true).reveal,true)
  assert.equal(exposure(4000,false).reveal,false)
  assert.ok(exposure(9500,false).reveal)
  assert.ok(exposure(9900,false).finish)
  const {loader,root,classes,timer}=visit()
  assert.equal(timer().ms,10000)
  timer().fn()
  assert.equal(root.firstElementChild,'links')
  assert.ok(!root.inert&&loader.gone&&!classes.size&&!timer())
})

test('navigation releases an active load and direct destinations remain immediate',()=>{
  for(const type of ['hashchange','pagehide']){
    const {events,loader,root,timer}=visit()
    events.dispatchEvent(new Event(type))
    assert.ok(loader.gone&&!root.inert&&!timer())
  }
  for(const options of [{nav:'back_forward'},{reduce:true},{saveData:true},{hash:'#work'},
    {search:'?play'},{search:'?work=town'},{referrer:'https://example.org/folio/?play'}]){
    const {loader,root,timer,classes}=visit(options)
    assert.ok(loader.gone&&!root.inert&&!timer()&&!classes.size)
  }
})

test('the watch waits for document load and the finished font set',async()=>{
  const controller=new AbortController()
  let resolveFont,ready=false
  const page={readyState:'loading',defaultView:new EventTarget(),
    fonts:{ready:new Promise(resolve=>{resolveFont=resolve})}}
  const done=pageReady(page,controller.signal).then(()=>{ready=true})
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(ready,false)
  page.defaultView.dispatchEvent(new Event('load'))
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(ready,false)
  resolveFont()
  await done
  assert.ok(ready)
  await pageReady({...page,readyState:'complete'},controller.signal)
  const stalled=pageReady(page,controller.signal)
  controller.abort()
  await stalled
})
