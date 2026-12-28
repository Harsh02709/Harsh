import {test} from 'node:test'
import assert from 'node:assert/strict'
import {installTouch} from '../src/touch-light.js'
import {extend,palette,slipstream,trail} from '../src/orbital-light.js'
import {pool} from '../src/contact-water.js'

function scene(){
  const stats={strokes:0,points:0,tips:[],segments:[],curves:[]}
  const ctx=new Proxy({
    createLinearGradient(){return {addColorStop(){}}},
    createRadialGradient(x,y,r,X,Y,radius){
      if(radius===32)stats.tips.push([x,y])
      return {addColorStop(){}}
    },
    moveTo(x,y){this.endPoint=this.start=[x,y]},
    lineTo(x,y){this.end=[x,y]},
    quadraticCurveTo(cx,cy,x,y){
      assert.ok([cx,cy,x,y].every(Number.isFinite))
      stats.curves.push([this.endPoint||this.start,[x,y]])
      this.endPoint=this.end=[x,y]
    },
    stroke(){stats.strokes++;stats.alpha=this.globalAlpha;stats.segments.push([this.start,this.end,this.strokeStyle])},
    createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},
    putImageData(image){stats.image=image.data;stats.paints=(stats.paints||0)+1},
    fillRect(...v){assert.ok(v.every(Number.isFinite));stats.points++}
  },{get(target,k){return target[k]||(()=>{})}})
  return {stats,ctx}
}

function setup(t,missing=false){
  const {ctx,stats}=scene()
  const callbacks=new Map()
  const canvases=[]
  const label={style:{},getBoundingClientRect:()=>({left:87.5,top:201,width:20,height:20})}
  let count=0,now=10,id=0
  const body={isConnected:true,appendChild(child){child.parentNode=body}}
  const document=Object.assign(new EventTarget(),{body,createElement(){
    count++
    const canvas={setAttribute(){},getContext(type,options){
      this.options=options
      return missing?null:ctx
    }}
    canvases.push(canvas)
    return canvas
  }})
  const window=Object.assign(new EventTarget(),{innerWidth:390,innerHeight:844,devicePixelRatio:3,scrollY:0})
  const contact={
    isConnected:true,querySelectorAll:()=>[label],appendChild(child){child.parentNode=contact},
    getBoundingClientRect:()=>({left:0,top:120,width:390,height:245})
  }
  const motion=new EventTarget(),contrast=new EventTarget(),connection=new EventTarget()
  t.after(()=>window.dispatchEvent(new Event('blur')))
  for(const [key,value] of Object.entries({
    document,window,navigator:{connection},performance:{timeOrigin:0,now:()=>now},
    matchMedia:q=>q.includes('reduced-motion')?motion:contrast,
    requestAnimationFrame:fn=>{callbacks.set(++id,fn);return id},
    cancelAnimationFrame:id=>callbacks.delete(id)
  })){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{configurable:true,value})
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
  }
  const swiping=installTouch()
  return {swiping,
    motion,contrast,connection,canvases,contact,label,stats,window,document,count:()=>count,pending:()=>callbacks.size,
    send(type,props={},selector='.opening'){
      window.closest=s=>s.split(',').includes(selector)?(selector==='.contact-water'?contact:window):null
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

test('A tap, idle pointer or anchor jump never paints the sky or the flower',t=>{
  const ui=setup(t)
  for(const target of ['.opening','#write','button','a','.work-link']){
    ui.send('pointerdown',{},target)
    ui.send('pointermove',{clientY:212},target)
    ui.send('pointerup',{},target)
    ui.window.scrollY+=80
    ui.send('scroll')
    ui.tick(ui.window.scrollY)
  }
  assert.equal(ui.count(),0)
  assert.equal(ui.pending(),0)
})

test('The old curved streaks stay on both sides and reverse with the page',()=>{
  const {ctx}=scene()
  let x,y
  ctx.moveTo=(a,b)=>{x=a;y=b}
  for(const v of [2,-2]){
    const sides=[0,0]
    ctx.lineTo=(a,b)=>{
      assert.ok(Math.sign(b-y)===Math.sign(v))
      assert.ok((x<120&&a<120)||(x>270&&a>270))
      sides[Number(x>195)]++
    }
    slipstream(ctx,390,844,215,v)
    assert.deepEqual(sides,[105,105])
  }
})

test('Wheel motion drives the edges only during real scrolling, then fades to idle',t=>{
  const ui=setup(t)
  ui.send('wheel',{ctrlKey:true})
  ui.window.scrollY=52
  ui.send('scroll')
  ui.send('wheel')
  ui.send('scroll')
  assert.equal(ui.count(),0)
  ui.window.scrollY=92
  ui.send('scroll')
  ui.tick(26)
  assert.equal(ui.stats.strokes,25)
  const bright=ui.stats.alpha
  ui.tick(150)
  assert.ok(ui.stats.alpha<bright)
  ui.tick(1000)
  assert.equal(ui.pending(),0)
  assert.equal(ui.canvases[0].hidden,true)
  ui.window.scrollY=0
  ui.send('scroll')
  assert.equal(ui.pending(),0)
})

test('All swipes get three full strength strands, across many taps and long pauses',t=>{
  const ui=setup(t)
  let alpha
  for(let i=0;i<16;i++){
    ui.tick(i*5000)
    ui.send('pointerdown')
    ui.send('pointerup')
    ui.send('pointerdown')
    ui.send('pointermove',{clientX:155})
    ui.send('pointerup',{clientX:155})
    ui.tick(i*5000+20)
    assert.equal(ui.stats.curves.length,(i+1)*3*8)
    assert.deepEqual(ui.stats.tips.at(-1),[155,211])
    alpha??=ui.stats.alpha
    assert.ok(alpha>0)
    assert.equal(ui.stats.alpha,alpha)
    ui.tick(i*5000+520)
    assert.equal(ui.canvases[0].hidden,true)
    assert.equal(ui.pending(),0)
  }
  assert.equal(ui.count(),1)
})

test('Each artwork keeps its own trail palette and stale samples expire',()=>{
  const color=name=>palette({closest:s=>s.split(',').includes(name)})
  const colors=color('.opening')
  assert.notDeepEqual(colors,color('.work-link'))
  assert.notDeepEqual(colors,color('.novel'))
  assert.equal(color('.novel'),color('.piece[data-work="book"]'))
  assert.equal(color('#write'),color('.piece[data-work="bloom"]'))
  const {stats,ctx}=scene()
  const path=[{x:5,y:90,at:0,distance:0},{x:27,y:10,at:45,distance:83}]
  trail(ctx,path,125,colors)
  assert.equal(stats.strokes,3)
  trail(ctx,path,480,colors)
  assert.equal(path.length,0)
  assert.equal(stats.strokes,3)
})

test('Touch follows native pan after pointercancel and caps the backing store',t=>{
  const ui=setup(t)
  ui.send('pointerdown')
  ui.send('pointercancel')
  ui.send('touchmove',{touches:[{clientX:290,clientY:51}]})
  ui.window.scrollY=100
  ui.send('scroll')
  ui.tick(55)
  assert.equal(ui.stats.curves.length,3*32)
  assert.ok(ui.stats.strokes<=25+3*7)
  assert.deepEqual(ui.stats.tips,[[290,51]])
  const canvas=ui.canvases[0]
  assert.equal(canvas.parentNode,ui.document.body)
  assert.ok(canvas.width*canvas.height<=515000)
  assert.equal(canvas.hidden,false)
  ui.send('touchend')
  ui.tick(700)
  ui.send('touchmove',{touches:[{clientX:240,clientY:80}]})
  assert.equal(canvas.hidden,true)
  assert.equal(ui.pending(),0)
})

test('Contact-only ripple bends nearby text, springs back and releases the surface',t=>{
  const ui=setup(t)
  ui.send('pointerdown',{},'.contact-water')
  ui.send('pointerup')
  ui.tick(18)
  const canvas=ui.canvases[0]
  assert.equal(canvas.parentNode,ui.contact)
  assert.equal(canvas.hidden,false)
  assert.equal(ui.count(),1)
  assert.ok(ui.stats.image.some((c,i)=>i%4===3&&c>0))
  assert.match(ui.label.style.transform,/translate\([^,]+,[0-9.]+px\)/)
  for(let t=30;t<=220;t+=10)ui.tick(t)
  assert.match(ui.label.style.transform,/translate\([^,]+,-/)
  ui.tick(1420)
  assert.equal(ui.label.style.transform,'')
  assert.equal(canvas.hidden,true)
  assert.equal(ui.pending(),0)
})

test('Crossing the Contact boundary draws a trail without seeding water outside',t=>{
  const ui=setup(t)
  ui.send('pointerdown',{},'.contact-water')
  ui.tick(60)
  ui.send('pointermove',{clientY:45})
  ui.tick(120)
  assert.equal(ui.count(),2)
  assert.equal(ui.stats.curves.length,3*21)
  ui.tick(1411)
  assert.equal(ui.pending(),0)
  assert.ok(ui.canvases.every(c=>c.hidden))
  ui.send('pointerdown',{clientY:119},'.contact-water')
  assert.equal(ui.pending(),0)
})

test('Water pushes out, interferes and dissipates within the grid',()=>{
  const p=pool(390,252),q=pool(390,252)
  p.drop(135,-1)
  assert.equal(p.sample(135,0),0)
  p.drop(135,124)
  q.drop(135,124)
  q.drop(205,124)
  assert.ok(p.sample(135,124)<-.7)
  for(let n=0;n<33;n++){p.step();q.step()}
  const h=p.sample(170,124)
  assert.ok(Math.abs(h)>.025)
  assert.ok(Math.abs(q.sample(170,124)-2*h)<.008)
  assert.equal(q.sample(170,-1),0)
  for(let n=0;n<100;n++)q.step()
  assert.ok(Math.abs(q.sample(170,124))<.004)
  const wide=pool(4096,1152)
  assert.ok(wide.cols<=480&&wide.rows<=192)
})

test('The logo, flight controls, pinch zoom and accessibility preferences stay clear',t=>{
  const ui=setup(t)
  for(const selector of ['.logo','.signet','.scene','.stick','.boost','input','.plate canvas']){
    ui.send('pointerdown',{},selector)
    ui.send('pointermove',{clientY:240},selector)
  }
  assert.equal(ui.count(),0)
  ui.send('pointerdown',{},'.contact-water')
  ui.send('pointermove',{clientY:240})
  assert.equal(ui.pending(),2)
  ui.send('pointerdown',{isPrimary:false})
  assert.equal(ui.pending(),0)
  for(const [preference,key] of [[ui.motion,'matches'],[ui.contrast,'matches'],[ui.connection,'saveData']]){
    ui.send('pointerdown',{},'.contact-water')
    ui.send('pointermove',{clientY:240})
    ui.tick(28)
    assert.equal(ui.pending(),2)
    preference[key]=true
    preference.dispatchEvent(new Event('change'))
    ui.send('pointerdown',{},'.contact-water')
    ui.send('pointermove',{clientY:240})
    assert.equal(ui.pending(),0)
    assert.ok(ui.canvases.every(c=>c.hidden))
    assert.equal(ui.label.style.transform,'')
    preference[key]=false
  }
})

test('A missing 2D canvas never blocks native actions or starts a render loop',t=>{
  const ui=setup(t,true)
  ui.send('pointerdown',{},'.contact-water')
  ui.send('pointermove',{clientY:240})
  ui.send('pointerup')
  assert.equal(ui.pending(),0)
})

test('A delayed Android pan stays connected through cancellation, a frame stall and release',t=>{
  const ui=setup(t)
  ui.send('pointerdown',{clientX:310,clientY:570})
  ui.send('pointermove',{clientX:311,clientY:558})
  ui.send('pointercancel',{clientX:0,clientY:0})
  ui.tick(190)
  ui.send('touchmove',{touches:[{clientX:314,clientY:395}]})
  ui.tick(205)
  assert.deepEqual(ui.stats.tips.at(-1),[314,395])
  ui.send('touchend',{changedTouches:[{clientX:315,clientY:343}]})
  ui.tick(222)
  assert.deepEqual(ui.stats.tips.at(-1),[315,343])
  assert.ok(ui.stats.curves.every(([[x,y],[u,v]])=>Math.hypot(u-x,v-y)<20))
  ui.tick(720)
  assert.equal(ui.pending(),0)
})

test('A second touch during momentum works without pointerdown and leaves separate tails',t=>{
  const ui=setup(t)
  ui.send('pointerdown',{clientX:12})
  ui.send('pointerup',{clientX:65})
  ui.tick(35)
  ui.send('touchstart',{touches:[{clientX:340,clientY:535}]})
  ui.send('touchend',{changedTouches:[{clientX:305,clientY:422}]})
  ui.tick(65)
  assert.deepEqual(ui.stats.tips.slice(-2),[[305,422],[65,211]])
  assert.ok(ui.stats.curves.every(([[x],[u]])=>Math.abs(u-x)<25))
  ui.tick(720)
  assert.equal(ui.pending(),0)
})

test('A held finger can move again after the light fades, with a bounded path',t=>{
  const ui=setup(t)
  ui.send('pointerdown')
  ui.send('pointermove',{clientX:125})
  ui.tick(600)
  assert.equal(ui.pending(),0)
  ui.send('pointermove',{clientX:180})
  ui.tick(616)
  assert.deepEqual(ui.stats.tips.at(-1),[180,211])
  const path=[]
  let last={x:5,y:135,at:0,distance:0}
  for(let i=1;i<500;i++)last=extend(path,last,i*6,150+Math.sin(i/5)*80,i*4)
  assert.ok(path.length<=72)
  assert.equal(path.at(-1).x,499*6)
})

test('Batched pointer samples preserve curves without a second tip',t=>{
  const ui=setup(t)
  ui.send('pointerdown',{clientX:51,clientY:128})
  ui.send('pointermove',{clientX:210,clientY:128,getCoalescedEvents:()=>[
    {clientX:85,clientY:178},{clientX:138,clientY:201},{clientX:210,clientY:128}
  ]})
  ui.tick(27)
  assert.deepEqual(ui.stats.tips,[[210,128]])
  assert.ok(ui.stats.curves.some(([,end])=>end[1]>196))
})

test('Collapsing a mobile toolbar keeps the overlay buffer, rotating resizes it',t=>{
  const ui=setup(t)
  ui.send('pointerdown')
  ui.send('pointermove',{clientY:156})
  ui.tick(30)
  const canvas=ui.canvases[0]
  const height=canvas.height
  ui.window.innerHeight+=47
  ui.send('resize')
  ui.tick(50)
  assert.equal(canvas.height,height)
  ui.window.innerHeight=390
  ui.window.innerWidth=844
  ui.send('resize')
  ui.tick(70)
  assert.ok(canvas.width>canvas.height)
  assert.ok(canvas.width*canvas.height<=515000)
})

test('A straight flick makes three curved, changing colours even across a graphite card',t=>{
  const ui=setup(t)
  ui.send('pointerdown',{clientX:200,clientY:620},'.work-link')
  ui.send('pointermove',{clientX:200,clientY:280})
  ui.tick(26)
  const {segments,curves,tips}=ui.stats
  assert.ok(new Set(segments.map(s=>s[2])).size>=15)
  assert.ok(curves.some(([,p])=>p[0]>207))
  assert.ok(curves.some(([,p])=>p[0]<193))
  assert.deepEqual(tips,[[200,280]])
  assert.ok(segments.length<=30)
  const old=segments.at(-1)[2]
  ui.send('pointermove',{clientX:240,clientY:200})
  ui.tick(42)
  assert.notEqual(segments.at(-1)[2],old)
  assert.deepEqual(tips.at(-1),[240,200])
})

test('A tap leaves the sky alone, swiping temporarily prioritizes input over background animation',t=>{
  const ui=setup(t)
  ui.send('pointerdown')
  assert.equal(ui.swiping(10),false)
  ui.send('pointermove',{clientY:185})
  assert.equal(ui.swiping(18),true)
  ui.send('pointercancel')
  ui.tick(120)
  ui.window.scrollY=35
  ui.send('scroll')
  assert.equal(ui.swiping(200),true)
  assert.equal(ui.swiping(300),false)
  ui.send('touchmove',{touches:[{clientX:110,clientY:176}]})
  ui.send('touchcancel')
  assert.equal(ui.swiping(120),false)
})

test('The swipe layer uses normal alpha compositing and only appears on a drawn frame',t=>{
  const ui=setup(t)
  ui.send('pointerdown')
  ui.send('pointermove',{clientY:132})
  const [layer]=ui.canvases
  assert.equal(layer.options.alpha,true)
  assert.equal(layer.options.desynchronized,false)
  assert.equal(layer.hidden,true)
  ui.tick(30)
  assert.equal(layer.hidden,false)
  assert.ok(ui.stats.curves.length)
  ui.send('pointercancel')
  ui.send('touchend')
  ui.tick(500)
  assert.equal(layer.hidden,true)
  ui.send('wheel')
  ui.window.scrollY=123
  ui.send('scroll')
  assert.equal(layer.hidden,true)
  ui.tick(525)
  assert.equal(layer.hidden,false)
  assert.equal(ui.count(),1)
  ui.send('blur')
  assert.equal(layer.hidden,true)
})

test('Fast contact swipes update the tip every frame without shading water every frame',t=>{
  const ui=setup(t)
  ui.send('pointerdown',{},'.contact-water')
  for(let i=1;i<=12;i++){
    ui.send('pointermove',{clientX:98+i*9})
    ui.tick(10+i*8)
  }
  assert.equal(ui.stats.tips.length,12)
  assert.deepEqual(ui.stats.tips.at(-1),[206,211])
  assert.equal(ui.stats.paints,3)
  ui.send('touchcancel')
  assert.equal(ui.pending(),0)
  assert.ok(ui.canvases.every(c=>c.hidden))
})
