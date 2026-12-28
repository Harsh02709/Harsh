import {test} from 'node:test'
import assert from 'node:assert/strict'
import {tapCycle,installTouch,wavesAt} from '../src/touch-light.js'
import {orbit,palette,trail,waterAt} from '../src/orbital-light.js'

test('Five taps ease to a visible floor, five recover, and every cycle repeats',()=>{
  const cycle=tapCycle()
  const taps=Array.from({length:30},()=>{
    const power=cycle.next()
    assert.equal(cycle.next(),power)
    cycle.complete()
    assert.equal(cycle.current(),power)
    return power
  })
  assert.equal(taps[0],1)
  for(let i=1;i<5;i++)assert.ok(taps[i]<taps[i-1])
  assert.equal(taps[4],.62)
  for(let i=5;i<10;i++)assert.ok(taps[i]>taps[i-1])
  assert.equal(taps[9],1)
  assert.deepEqual(taps.slice(0,20),taps.slice(10))
})

test('A project remembers its tap phase with storage and still cycles without it',()=>{
  let data
  const storage={getItem:()=>data,setItem:(_,v)=>data=v,removeItem:()=>{data=null}}
  const cycle=tapCycle(storage)
  for(let i=0;i<5;i++)cycle.complete()
  assert.equal(tapCycle(storage).current(),.62)
  assert.equal(tapCycle(storage,true).next(),1)
  const denied=()=>{throw new Error('Storage disabled')}
  const local=tapCycle({getItem:denied,setItem:denied})
  local.complete()
  assert.ok(local.next()<1)
})

test('A ripple spreads, loses energy and outlasts the orbit. Controls get a shorter ripple',()=>{
  const hit={at:10,strength:1}
  const phases=[100,350,700,1200,1450].map(t=>waterAt(hit,t))
  for(let i=1;i<phases.length;i++){
    assert.ok(phases[i].radius>phases[i-1].radius)
    assert.ok(phases[i].amplitude<phases[i-1].amplitude)
  }
  assert.ok(waterAt({...hit,compact:true},350).radius<phases[1].radius)
  assert.equal(waterAt({...hit,compact:true},1100),undefined)
  assert.equal(waterAt(hit,1470),undefined)
})

function scene(){
  const stats={strokes:0,points:0}
  const ctx=new Proxy({
    createLinearGradient(){return {addColorStop(){}}},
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
  assert.ok(stats.points>=300)
  assert.equal(orbit(ctx,hit,1100),true)
  assert.equal(orbit(ctx,hit,1500),false)
  stats.points=0
  orbit(ctx,{...hit,strength:.62},150)
  assert.ok(stats.points>200&&stats.points<300)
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
  assert.deepEqual([...wavesAt(10,390,844).slice(0,4)],[.25,.75,Math.fround(3/844),1])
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
  assert.equal(wavesAt(1600,390,844),undefined)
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

test('Rapid taps cross in the shader with at most three active fronts',t=>{
  const ui=setup(t)
  for(let i=0;i<4;i++){
    ui.tick(50+i*60)
    ui.send('pointerdown',{clientX:40+i*20})
    ui.send('pointerup',{clientX:40+i*20})
  }
  const fronts=wavesAt(290,390,844)
  assert.equal(fronts.length,12)
  assert.equal(fronts[0],Math.fround(60/390))
  assert.ok(fronts[2]>fronts[6]&&fronts[6]>fronts[10])
  assert.ok(fronts[3]>0&&fronts[7]>0&&fronts[11]>0)
  ui.tick(1600)
  const remaining=wavesAt(1600,390,844)
  assert.equal(remaining[0],Math.fround(80/390))
  assert.ok(remaining.subarray(8).every(x=>x===0))
  ui.tick(1800)
  assert.equal(wavesAt(1800,390,844),undefined)
  assert.equal(ui.pending(),0)
})

test('Waiting, a drag, a native pan and wheel scroll leave the next tap intact',t=>{
  const ui=setup(t)
  ui.send('pointerdown')
  ui.send('pointermove',{clientX:155})
  ui.send('pointerup')
  ui.send('pointerdown')
  ui.send('pointercancel')
  ui.send('touchend')
  ui.send('wheel')
  ui.window.scrollY=50
  ui.send('scroll')
  ui.tick(81000)
  ui.send('pointerdown')
  assert.equal(wavesAt(81000,390,844)[3],1)
  ui.send('pointerup')
  ui.tick(181000)
  ui.send('pointerdown')
  assert.ok(wavesAt(181000,390,844)[3]>.9&&wavesAt(181000,390,844)[3]<1)
})

test('Buttons have a compact response without launching a wave behind the text',t=>{
  const ui=setup(t)
  ui.send('pointerdown',{},'button')
  ui.send('pointerup',{},'button')
  ui.tick(110)
  assert.ok(ui.stats.points>0)
  assert.equal(wavesAt(110,390,844),undefined)
  ui.tick(1000)
  assert.equal(ui.pending(),0)
})
