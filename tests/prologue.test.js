import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bindNovel,prologue} from '../src/prologue.js'
import {lookup,workIndex,workURL} from '../src/collection.js'

test('The renamed novel keeps the existing permalink, cover and premise',()=>{
  const book=lookup('book')
  assert.equal(book.title,'Emptyness of the Darkness')
  assert.equal(workURL(book.id),'?work=book')
  assert(workIndex().includes(book.title))
  assert.equal(book.image,'./folio/wanderer.webp')
  assert.equal(book.text.length,1)
})

test('Both cuts stream video and sound together and put the index before the frames',()=>{
  for(const side of ['tall','wide']){
    const file=readFileSync('public/films/still-'+side+'.mp4')
    assert(file.includes('avc1') && file.includes('mp4a'))
    assert(file.indexOf('moov')>0 && file.indexOf('moov')<file.indexOf('mdat'))
    const header=file.indexOf('mvhd')+4
    assert.equal(file.readUInt32BE(header+16)/file.readUInt32BE(header+12),6.25)
  }
})

function browser(t,portrait=true){
  const nodes={},plays=[],visits=[]
  class Element extends EventTarget{
    setAttribute(){}
    append(child){nodes[child.tag]=child}
    showModal(){this.open=true}
    close(){this.open=false}
    remove(){delete nodes[this.tag]}
    removeAttribute(){}
    play(){plays.push({file:this.src,muted:this.muted});return Promise.resolve()}
    pause(){this.paused=true}
    load(){}
  }
  const page=Object.assign(new EventTarget(),{
    body:new Element(),documentElement:{classList:{add(){},remove(){}}},
    createElement:tag=>Object.assign(new Element(),{tag}),
    querySelector:()=>nodes.dialog
  })
  const link=Object.assign(new Element(),{href:'?work=book'})
  const root={querySelectorAll:()=>[link],querySelector:()=>page.body}
  const motion=new EventTarget()
  const globals={
    document:page,location:{assign:url=>visits.push(url)},
    window:Object.assign(new EventTarget(),{HTMLDialogElement:Element}),
    matchMedia:q=>q.includes('orientation')?{matches:portrait}:motion
  }
  t.after(()=>globals.window.dispatchEvent(new Event('pagehide')))
  for(const [key,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{configurable:true,value})
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
  }
  bindNovel(root)
  function tap(options={}){
    const e=Object.assign(new Event('click',{cancelable:true}),{button:0,...options})
    link.dispatchEvent(e)
    return e.defaultPrevented
  }
  return {nodes,plays,visits,tap,page,root,motion}
}

test('A single tap starts inline sound synchronously and ends on the novel once',t=>{
  const {nodes,plays,visits,tap}=browser(t)
  assert(tap())
  assert(nodes.dialog.open && nodes.video.playsInline)
  assert.deepEqual(plays,[{file:'./films/still-tall.mp4',muted:false}])
  assert.deepEqual(visits,[])
  assert(!nodes.button)
  const finish=nodes.video.onended
  finish();finish()
  assert.deepEqual(visits,['?work=book'])
})

test('A landscape replay waits for the play button, pauses offscreen and stays on the page',t=>{
  const {root,plays,nodes,page,visits}=browser(t,false)
  prologue(root)
  assert.equal(plays.length,0)
  nodes.button.onclick()
  assert.deepEqual(plays,[{file:'./films/still-wide.mp4',muted:false}])
  page.hidden=true
  page.dispatchEvent(new Event('visibilitychange'))
  assert(nodes.video.paused)
  page.hidden=false
  page.dispatchEvent(new Event('visibilitychange'))
  assert.equal(plays.length,2)
  nodes.video.onended()
  assert(!nodes.dialog)
  assert.deepEqual(visits,[])
})

test('Modified clicks, motion preferences and media failure leave the book reachable',t=>{
  const {plays,tap,visits,nodes,motion}=browser(t)
  assert(!tap({ctrlKey:true}))
  motion.matches=true
  assert(!tap())
  assert.equal(plays.length,0)
  motion.matches=false
  assert(tap())
  nodes.video.onerror()
  assert.deepEqual(visits,['?work=book'])
})
