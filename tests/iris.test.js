import {test} from 'node:test'
import assert from 'node:assert/strict'
import {frameSize,inkFrame} from '../src/iris.js'

test('The ink frame caps density and backing memory at mobile and desktop sizes',()=>{
  for(const [width,height] of [[310,140],[380,144],[737,209],[1000,248],[1000,420]]){
    for(const ratio of [1,1.5,2,3,5]){
      const [x,y]=frameSize(width,height,ratio)
      assert(x<=width*2 && y<=height*2)
      assert(x*y<=540000)
      assert(Math.abs(x/width-y/height)<.01)
    }
  }
})

function fixture(t,fail=false,novel=true){
  let intersection,resize,frames=0,strokes=0
  const previous=globalThis.window
  const noop=()=>{}
  const colors=new Set()
  let flares=0
  const ctx={
    stroke:()=>{strokes++;colors.add(ctx.strokeStyle)},clearRect:()=>{frames++},beginPath:noop,
    fillRect:noop,save:noop,restore:noop,translate:noop,rotate:noop,setTransform:noop,
    moveTo:noop,lineTo:noop,arc:noop,bezierCurveTo:noop,
    createRadialGradient:()=>{flares++;return {addColorStop:noop}}
  }
  const canvas={clientWidth:370,getContext:()=>fail?null:ctx}
  const link=Object.assign(new EventTarget(),{
    classList:{contains:name=>novel&&name==='novel'},
    clientWidth:346,clientHeight:116,
    getBoundingClientRect:()=>({left:0,width:346}),
    querySelector:selector=>selector==='canvas'?canvas:{clientWidth:128}
  })
  globalThis.window={
    devicePixelRatio:3,
    IntersectionObserver:class{constructor(cb){intersection=cb}observe(){}},
    ResizeObserver:class{constructor(cb){resize=cb}observe(){}}
  }
  t.after(()=>{if(previous===undefined)delete globalThis.window;else globalThis.window=previous})
  const tick=inkFrame(link)
  return {tick,canvas,link,show:visible=>intersection([{isIntersecting:visible}]),resize,
    colors,flares:()=>flares,frames:()=>frames,strokes:()=>strokes}
}

test('Ink only draws in view, follows resizes and never consumes a press',t=>{
  const f=fixture(t)
  f.tick(1)
  assert.equal(f.canvas.width,undefined)
  f.show(true)
  f.tick(1.1)
  assert.equal(f.canvas.width,740)
  assert(f.strokes()>100)
  assert.equal(f.flares(),1)
  assert(f.colors.has('#eb271a'))
  f.tick(1.11)
  assert.equal(f.frames(),1)
  const tap=Object.assign(new Event('pointerdown',{cancelable:true}),{clientX:40})
  assert(f.link.dispatchEvent(tap))
  f.tick(1.2)
  assert.equal(f.frames(),2)
  f.show(false)
  f.tick(4)
  assert.equal(f.frames(),2)
  f.canvas.clientWidth=600
  f.link.clientWidth=576
  f.resize()
  f.show(true)
  f.tick(5)
  assert.equal(f.canvas.width,1200)
  assert.equal(f.frames(),3)
  assert(!f.canvas.hidden)
})

test('A missing canvas leaves the artwork link usable',t=>{
  const f=fixture(t,true)
  f.show(true)
  f.tick(1)
  f.tick(2)
  assert.equal(f.frames(),0)
  assert(f.link.dispatchEvent(new Event('click',{cancelable:true})))
})

test('Graphite frames shed monochrome ink without the novel flare',t=>{
  const f=fixture(t,false,false)
  f.show(true)
  f.tick(1)
  assert.equal(f.flares(),0)
  assert(f.strokes()>100)
  assert(f.colors.has('#000003')&&f.colors.has('#56595e'))
  assert(!f.colors.has('#eb271a'))
  f.tick(1.04)
  assert.equal(f.frames(),1)
  f.link.dispatchEvent(new Event('focus'))
  f.tick(1.05)
  assert.equal(f.frames(),2)
  f.show(false)
  f.tick(2)
  assert.equal(f.frames(),2)
})

test('a visible border keeps painting at bounded cadence during a continuous swipe',t=>{
  const f=fixture(t)
  f.show(true)
  for(let i=0;i<60;i++)f.tick(i/60,true)
  assert.ok(f.frames()>=10&&f.frames()<=14)
  const before=f.frames()
  f.show(false)
  f.tick(2,true)
  assert.equal(f.frames(),before)
})

test('The novel plate can paint once without registering observers on the temporary card',t=>{
  const f=fixture(t)
  globalThis.window.IntersectionObserver=undefined
  globalThis.window.ResizeObserver=undefined
  inkFrame(f.link,0,true)(1.6)
  assert.equal(f.frames(),1)
  assert.equal(f.flares(),1)
})
