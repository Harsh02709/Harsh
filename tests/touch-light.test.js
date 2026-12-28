import {test} from 'node:test'
import assert from 'node:assert/strict'
import {introduction,installTouch,waveAt} from '../src/touch-light.js'
import {orbit,palette,trail} from '../src/orbital-light.js'

test('The first real gesture starts a seven-second fade, even if the page sat idle',()=>{
  const power=introduction()
  assert.equal(power(81000),1)
  assert.equal(power(84500),.5)
  assert.equal(power(88000),0)
  assert.equal(power(98000,true),0)
})

test('Six separate presses quiet the effects across visits to pieces, refresh replays them',()=>{
  let data
  const storage={getItem:()=>data,setItem:(_,v)=>data=v,removeItem:()=>{data=null}}
  let power=introduction(storage)
  let last=2
  for(let i=0;i<6;i++){
    if(i===3)power=introduction(storage)
    const value=power(50*i,true)
    assert.ok(value<last)
    if(!i)assert.equal(value,1)
    last=value
  }
  assert.equal(last,0)
  assert.equal(introduction(storage)(400),0)
  assert.equal(introduction(storage,true)(400,true),1)
  const denied=()=>{throw new Error('Storage disabled')}
  assert.equal(introduction({getItem:denied,setItem:denied})(0,true),1)
})

function scene(){
  const stats={strokes:0,points:0}
  const ctx=new Proxy({
    createRadialGradient(){return {addColorStop(){}}},
    stroke(){stats.strokes++},
    fillRect(...v){assert.ok(v.every(Number.isFinite));stats.points++}
  },{get(target,k){return target[k]||(()=>{})}})
  return {stats,ctx}
}

test('Near dust, the swipe and project palettes work without WebGL and decay to rest',()=>{
  const color=name=>palette({closest:s=>s.split(',').includes(name)})
  const colors=color('.opening')
  assert.notDeepEqual(colors,color('.work-link'))
  assert.notDeepEqual(colors,color('.novel'))
  assert.equal(color('.novel'),color('.piece[data-work="book"]'))
  const {stats,ctx}=scene()
  const hit={at:0,x:155,y:205,strength:1,colors}
  assert.equal(orbit(ctx,hit,150),true)
  assert.ok(stats.points>=500)
  assert.equal(orbit(ctx,hit,1100),false)
  stats.points=0
  orbit(ctx,{...hit,strength:0},150)
  assert.ok(stats.points>0&&stats.points<60)
  const path=[{x:5,y:90,at:0,distance:0},{x:27,y:10,at:45,distance:83}]
  const before=stats.strokes
  trail(ctx,path,69,1,colors)
  assert.equal(stats.strokes-before,3)
  trail(ctx,path,500,1,colors)
  assert.equal(path.length,0)
})

function setup(t,missing=false){
  const {ctx,stats}=scene()
  const callbacks=new Map()
  const canvas={setAttribute(){},getContext:()=>missing?null:ctx}
  let count=0,now=10
  const body={isConnected:true,appendChild(child){child.parentNode=body}}
  const document=Object.assign(new EventTarget(),{body,createElement(){count++;return canvas}})
  const window=Object.assign(new EventTarget(),{innerWidth:390,innerHeight:844,devicePixelRatio:3,scrollY:0})
  const motion=new EventTarget(),contrast=new EventTarget(),connection=new EventTarget()
  t.after(()=>window.dispatchEvent(new Event('blur')))
  for(const [key,value] of Object.entries({
    document,window,navigator:{connection},performance:{timeOrigin:0,now:()=>now},
    matchMedia:q=>q.includes('reduced-motion')?motion:contrast,
    requestAnimationFrame:fn=>{callbacks.set(1,fn);return 1},
    cancelAnimationFrame:id=>callbacks.delete(id)
  })){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{configurable:true,value})
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
  }
  installTouch()
  return {
    motion,contrast,connection,canvas,stats,window,document,count:()=>count,pending:()=>callbacks.size,
    send(type,props={},selector='.opening'){
      window.closest=s=>s.split(',').includes(selector)?window:null
      const event=Object.assign(new Event(type,{cancelable:true}),
        {pointerId:5,isPrimary:true,button:0,pointerType:'touch',clientX:97.5,clientY:211},props)
      const target=type==='scroll'?document:window
      assert.ok(target.dispatchEvent(event),'Preserve default actions for '+type)
    },
    tick(time){
      now=time
      const handlers=[...callbacks.values()]
      callbacks.clear()
      for(const fn of handlers)fn(now)
    }
  }
}

test('Touch follows native pan after pointercancel, caps memory and idles when finished',t=>{
  const ui=setup(t)
  assert.equal(ui.count(),0)
  ui.send('pointerdown')
  assert.deepEqual(waveAt(10,390,844),[.25,.75,0,1])
  ui.tick(33)
  assert.ok(ui.canvas.width*ui.canvas.height<=1250000)
  assert.equal(ui.canvas.hidden,false)
  const before=ui.stats.strokes
  ui.send('pointercancel')
  ui.send('touchmove',{touches:[{clientX:290,clientY:51}]})
  ui.window.scrollY=100
  ui.send('scroll')
  ui.tick(55)
  assert.ok(ui.stats.strokes>before+100)
  ui.send('touchend')
  for(let i=80;i<1600;i+=32)ui.tick(i)
  assert.equal(ui.canvas.hidden,true)
  assert.equal(ui.pending(),0)
  assert.equal(waveAt(1600,390,844),undefined)
  ui.send('wheel')
  ui.window.scrollY=30
  ui.send('scroll')
  ui.tick(1632)
  assert.equal(ui.canvas.hidden,false)
  assert.equal(ui.count(),1)
  ui.send('blur')
  assert.equal(ui.pending(),0)
})

test('The H, flight controls, pinch zoom, reduced motion and saving data leave no overlay',t=>{
  const ui=setup(t)
  for(const selector of ['.logo','.signet','.scene','.stick','.boost','input','.plate canvas']){
    ui.send('pointerdown',{},selector)
  }
  assert.equal(ui.count(),0)
  ui.send('pointerdown')
  ui.send('pointerdown',{isPrimary:false})
  assert.equal(ui.pending(),0)
  for(const [preference,key] of [[ui.motion,'matches'],[ui.contrast,'matches'],[ui.connection,'saveData']]){
    ui.send('pointerdown')
    assert.equal(ui.pending(),1)
    preference[key]=true
    preference.dispatchEvent(new Event('change'))
    ui.send('pointerdown')
    assert.equal(ui.pending(),0)
    assert.equal(ui.canvas.hidden,true)
    preference[key]=false
  }
})

test('An unavailable drawing context leaves native input intact',t=>{
  const ui=setup(t,true)
  ui.send('pointerdown')
  ui.send('pointerup')
  ui.send('pointerdown')
  assert.equal(ui.count(),1)
  assert.equal(ui.pending(),0)
  assert.equal(ui.canvas.parentNode,undefined)
})
