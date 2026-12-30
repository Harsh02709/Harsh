import {test} from 'node:test'
import assert from 'node:assert/strict'
import {installTouch} from '../src/touch-light.js'
import {ribbon,sample,paintEdges,paintRibbon} from '../src/orbital-light.js'

function scene(){
  const stats={strokes:0,points:0,tips:[],segments:[],curves:[],transforms:[]}
  const ctx=new Proxy({
    setTransform(...values){stats.transforms.push(values)},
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
    motion,contrast,connection,canvases,stats,window,document,count:()=>count,pending:()=>callbacks.size,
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

test('Fast scroll streaks stay on both sides and reverse with the page',()=>{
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
    paintEdges(ctx,390,844,215,v)
    assert.deepEqual(sides,[48,48])
  }
})

test('All 96 streaks retain their arc and tangent across wrapping and reverse scroll',()=>{
  const {ctx,stats}=scene()
  const frac=x=>x-Math.floor(x)
  for(const distance of [-7341,0,2304]){
    stats.segments.length=0
    const speed=distance<0?-2:2
    const starts=[]
    ctx.moveTo=(x,y)=>starts.push([x,y])
    ctx.lineTo=(x,y)=>{
      const k=starts.length-1,right=k%2===0
      const rate=.48+Math.floor(k/32)*.35
      const f=frac(frac(k*.618034)-distance*rate/944)
      const angle=2*Math.PI*f+(right?2:0)
      const span=(right?-1:1)*390*.19
      const length=(5+14*frac(k*.43573))*speed*rate
      const u=(right?390:0)+span*(.18+.57*frac(k*.754878)+.16*Math.sin(angle))
      const v=f*944-50
      const [a,b]=starts[k]
      assert.ok(Math.hypot(a-u,b-v)<1e-9)
      assert.ok(Math.hypot(x-u-length*span*.16*2*Math.PI*Math.cos(angle)/944,y-v-length)<1e-9)
    }
    paintEdges(ctx,390,844,distance,speed)
    assert.equal(starts.length,96)
    assert.equal(stats.segments.length,12)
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
  assert.equal(ui.stats.strokes,12)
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
    assert.equal(ui.stats.curves.length,(i+1)*3*6)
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
  const color=name=>ribbon({closest:s=>s.split(',').includes(name)},5,90,0).hue
  const colors=color('.opening')
  assert.notDeepEqual(colors,color('.work-link'))
  assert.notDeepEqual(colors,color('.novel'))
  assert.equal(color('.novel'),color('.piece[data-work="book"]'))
  assert.equal(color('#write'),color('.piece[data-work="bloom"]'))
  const {stats,ctx}=scene()
  const line=ribbon({closest:()=>false},5,90,0)
  sample(line,27,10,45)
  assert.ok(paintRibbon(ctx,line,125))
  const strokes=stats.strokes
  assert.ok(strokes>0)
  assert.equal(paintRibbon(ctx,line,600),false)
  assert.equal(stats.strokes,strokes)
})

test('Touch follows native pan after pointercancel and caps the backing store',t=>{
  const ui=setup(t)
  ui.send('pointerdown')
  ui.send('pointercancel')
  ui.send('touchmove',{touches:[{clientX:290,clientY:51}]})
  ui.window.scrollY=100
  ui.send('scroll')
  ui.tick(55)
  assert.equal(ui.stats.curves.length,3*26)
  assert.ok(ui.stats.strokes<=12+3*8)
  assert.deepEqual(ui.stats.tips,[[290,51]])
  const canvas=ui.canvases[0]
  assert.equal(canvas.parentNode,ui.document.body)
  assert.ok(canvas.width*canvas.height<=320000)
  assert.equal(canvas.hidden,false)
  ui.send('touchend')
  ui.tick(700)
  ui.send('touchmove',{touches:[{clientX:240,clientY:80}]})
  assert.equal(canvas.hidden,true)
  assert.equal(ui.pending(),0)
})

test('Contact taps leave native links alone and never start a ripple',t=>{
  const ui=setup(t)
  for(const selector of ['#write','.contact','.address','.copy']){
    ui.send('pointerdown',{},selector)
    ui.send('pointerup',{},selector)
    ui.tick(50)
  }
  assert.equal(ui.count(),0)
  assert.equal(ui.pending(),0)
})

test('One canvas and one frame callback serve an entire stroke across Contact',t=>{
  const ui=setup(t)
  ui.send('pointerdown',{},'#write')
  ui.send('pointermove',{clientY:147},'.address')
  ui.tick(60)
  ui.send('pointermove',{clientY:45},'.opening')
  ui.tick(80)
  assert.equal(ui.count(),1)
  assert.equal(ui.canvases[0].parentNode,ui.document.body)
  assert.equal(ui.pending(),1)
  assert.deepEqual(ui.stats.tips[0],[97.5,147])
  assert.ok(ui.stats.tips[1][1]<147&&ui.stats.tips[1][1]>45)
  ui.tick(100)
  assert.deepEqual(ui.stats.tips.at(-1),[97.5,45])
  ui.tick(620)
  assert.equal(ui.pending(),0)
  assert.ok(ui.canvases[0].hidden)
})

test('The logo, flight controls, pinch zoom and accessibility preferences stay clear',t=>{
  const ui=setup(t)
  for(const selector of ['.logo','.signet','.scene','.stick','.boost','input','.plate canvas']){
    ui.send('pointerdown',{},selector)
    ui.send('pointermove',{clientY:240},selector)
  }
  assert.equal(ui.count(),0)
  ui.send('pointerdown',{},'#write')
  ui.send('pointermove',{clientY:240})
  assert.equal(ui.pending(),1)
  ui.send('pointerdown',{isPrimary:false})
  assert.equal(ui.pending(),0)
  for(const [preference,key] of [[ui.motion,'matches'],[ui.contrast,'matches'],[ui.connection,'saveData']]){
    ui.send('pointerdown',{},'#write')
    ui.send('pointermove',{clientY:240})
    ui.tick(28)
    assert.equal(ui.pending(),1)
    preference[key]=true
    preference.dispatchEvent(new Event('change'))
    ui.send('pointerdown',{},'#write')
    ui.send('pointermove',{clientY:240})
    assert.equal(ui.pending(),0)
    assert.ok(ui.canvases.every(c=>c.hidden))
    preference[key]=false
  }
})

test('A missing 2D canvas never blocks native actions or starts a render loop',t=>{
  const ui=setup(t,true)
  ui.send('pointerdown',{},'#write')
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
  assert.ok(ui.stats.tips.at(-1)[1]<558&&ui.stats.tips.at(-1)[1]>395)
  ui.send('touchend',{changedTouches:[{clientX:315,clientY:343}]})
  ui.tick(222)
  ui.tick(239)
  ui.tick(256)
  assert.deepEqual(ui.stats.tips.at(-1),[315,343])
  ui.stats.tips.slice(1).forEach(([,y],i)=>{
    const step=ui.stats.tips[i][1]-y
    assert.ok(step>=0&&step<85)
  })
  assert.ok(ui.stats.curves.every(([[x,y],[u,v]])=>Math.hypot(u-x,v-y)<20))
  ui.tick(720)
  assert.equal(ui.pending(),0)
})

test('A late turn traverses the recorded bend, including when released before the next paint',t=>{
  const ui=setup(t)
  const at=(clientX,clientY)=>({clientX,clientY})
  ui.send('touchstart',{touches:[at(320,420)]})
  ui.send('touchmove',{touches:[at(320,460)]})
  ui.tick(26)
  ui.tick(90)
  ui.send('touchmove',{touches:[at(320,530)]})
  ui.send('touchmove',{touches:[at(210,530)]})
  ui.send('touchend',{changedTouches:[at(210,530)]})
  for(const time of [106,122,138])ui.tick(time)
  const [a,b,c]=ui.stats.tips.slice(-3)
  assert.ok(a[0]>315&&a[1]>500)
  assert.ok(b[0]<300&&b[0]>230&&b[1]>=530)
  assert.deepEqual(c,[210,530])
  ui.tick(650)
  assert.equal(ui.pending(),0)
})

test('A delayed sideways correction starts at the visible scroll tip and catches up at 120 Hz',t=>{
  const ui=setup(t)
  ui.send('touchstart',{touches:[{clientX:287,clientY:490}]})
  ui.window.scrollY=58
  ui.send('scroll')
  ui.tick(20)
  ui.tick(84)
  ui.send('touchmove',{touches:[{clientX:167,clientY:430}]})
  for(let time=92;time<=132;time+=8)ui.tick(time)
  const tips=ui.stats.tips.slice(-7)
  assert.deepEqual(tips[0],[287,432])
  for(let i=1;i<tips.length;i++){
    const dx=tips[i-1][0]-tips[i][0]
    assert.ok(dx>=0&&dx<35)
    assert.ok(Math.abs(tips[i][1]-430)<12)
  }
  assert.deepEqual(tips.at(-1),[167,430])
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
  const line=ribbon({closest:()=>null},5,135,0)
  for(let i=1;i<500;i++)sample(line,i*6,150+Math.sin(i/5)*80,i*4)
  assert.ok(line.knots.length<=96)
  assert.equal(line.knots.at(-1).x,499*6)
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

test('The trail reuses its transform until viewport change or context restoration',t=>{
  const ui=setup(t)
  ui.send('pointerdown')
  ui.send('pointermove',{clientY:156})
  for(let ms=25;ms<125;ms+=16)ui.tick(ms)
  const [canvas]=ui.canvases
  const {transforms}=ui.stats
  const scale=h=>[canvas.width/390,0,0,canvas.height/h,0,0]
  assert.deepEqual(transforms,[scale(844)])
  ui.window.innerHeight=870
  ui.send('resize')
  ui.tick(145)
  assert.deepEqual(transforms,[scale(844),scale(870)])
  canvas.oncontextrestored()
  ui.tick(161)
  assert.deepEqual(transforms,[scale(844),scale(870),scale(870)])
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
  assert.ok(canvas.width*canvas.height<=320000)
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
  ui.tick(600)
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

test('The contact tip follows every move without reading or uploading pixels',t=>{
  const ui=setup(t)
  ui.send('pointerdown',{},'#write')
  for(let i=1;i<=12;i++){
    ui.send('pointermove',{clientX:98+i*9})
    ui.tick(10+i*8)
  }
  assert.equal(ui.stats.tips.length,12)
  assert.deepEqual(ui.stats.tips.at(-1),[206,211])
  assert.equal(ui.stats.paints,undefined)
  ui.send('touchcancel')
  assert.equal(ui.pending(),0)
  assert.ok(ui.canvases.every(c=>c.hidden))
})

test('A pan fills silent touch frames from native scroll, then stops at lift',t=>{
  const ui=setup(t)
  ui.send('pointerdown',{clientX:124,clientY:570})
  ui.send('pointermove',{clientX:125,clientY:551})
  ui.send('pointercancel',{clientX:0,clientY:0})
  ui.tick(20)
  for(const y of [30,63,80,73]){
    ui.window.scrollY=y
    ui.send('scroll')
    ui.tick(36+ui.stats.tips.length*16)
    assert.deepEqual(ui.stats.tips.at(-1),[125,551-y])
  }
  ui.send('touchend',{changedTouches:[{clientX:126,clientY:472}]})
  ui.window.scrollY+=60
  ui.send('scroll')
  ui.tick(145)
  assert.deepEqual(ui.stats.tips.at(-1),[126,472])
  ui.tick(780)
  assert.equal(ui.pending(),0)
})

test('Touch positions win over scroll in either order with no double travel',t=>{
  const ui=setup(t)
  ui.send('pointerdown',{clientX:200,clientY:590})
  ui.send('pointercancel')
  const move=y=>ui.send('touchmove',{touches:[{clientX:205,clientY:y}]})
  const pan=y=>{ui.window.scrollY=y;ui.send('scroll')}
  move(566);pan(24);ui.tick(33)
  pan(53);move(537);ui.tick(50)
  pan(75);pan(88);ui.tick(66)
  move(495);ui.tick(83)
  assert.deepEqual(ui.stats.tips,[[205,566],[205,537],[205,502],[205,495]])
  assert.ok(ui.canvases[0].width*ui.canvases[0].height<=390*844)
})

test('A second stroke can start while browser momentum suppresses pointer events',t=>{
  const ui=setup(t)
  ui.send('touchstart',{touches:[{clientX:230,clientY:430}]})
  ui.window.scrollY=30
  ui.send('scroll');ui.tick(17)
  assert.deepEqual(ui.stats.tips,[[230,400]])
  ui.send('touchend')
  ui.window.scrollY=60
  ui.send('scroll');ui.tick(33)
  assert.deepEqual(ui.stats.tips.at(-1),[230,400])
  ui.send('touchstart',{touches:[{clientX:111,clientY:610}]})
  ui.send('touchmove',{touches:[{clientX:116,clientY:553}]})
  ui.tick(50)
  assert.deepEqual(ui.stats.tips.slice(-2),[[116,553],[230,400]])
  ui.send('touchcancel')
  assert.equal(ui.pending(),0)
})

test('Reading speed leaves both margins empty and a faster swipe lights them',t=>{
  const ui=setup(t)
  ui.send('wheel')
  for(let step=1;step<=20;step++){
    ui.window.scrollY+=6
    ui.send('scroll')
    ui.tick(10+step*16)
  }
  assert.equal(ui.count(),0)
  ui.window.scrollY+=32
  ui.send('scroll')
  ui.tick(346)
  assert.equal(ui.stats.strokes,12)
  const lit=ui.stats.strokes
  for(let step=1;step<=10;step++){
    ui.window.scrollY+=4
    ui.send('scroll')
    ui.tick(346+step*16)
  }
  assert.equal(ui.stats.strokes,lit)
  assert.equal(ui.canvases[0].hidden,true)
  assert.equal(ui.pending(),0)
})

test('One loop stays round through sparse touch samples and native pointer cancellation',t=>{
  const ui=setup(t)
  const point=i=>({clientX:185+76*Math.cos(i*Math.PI/4),clientY:350+76*Math.sin(i*Math.PI/4)})
  ui.send('pointerdown',point(0))
  ui.send('touchstart',{touches:[point(0)]})
  ui.send('pointercancel',{clientX:0,clientY:0})
  for(let i=1;i<=8;i++)ui.send('touchmove',{touches:[point(i)]})
  ui.tick(26)
  assert.equal(ui.stats.tips.length,1)
  const curves=ui.stats.curves,steps=curves.length/3
  assert.ok(Number.isInteger(steps)&&steps>=40)
  // The mean of three out-of-phase strands is the centre line. Measure
  // the radius between samples, where a series of chords would cut across.
  const at=(i,axis)=>[0,1,2].reduce((n,l)=>n+curves[i+steps*l][1][axis]/3,0)
  for(let i=0;i<steps;i++){
    const radius=Math.hypot(at(i,0)-185,at(i,1)-350)
    assert.ok(Math.abs(radius-76)<4,'loop radius '+radius)
  }
  assert.ok(Math.abs(at(steps-1,0)-261)<.01)
  assert.ok(Math.abs(at(steps-1,1)-350)<.01)
  ui.send('touchend')
  ui.tick(640)
  assert.equal(ui.pending(),0)
})

test('Stroke and edge drawing stay bounded on long flicks and sharp turns',()=>{
  const line=ribbon({closest:()=>false},3,50,0)
  for(let i=1;i<210;i++){
    sample(line,i%3===0?3820:80+i*3,i%2?160:160.05,i*2)
  }
  const {ctx,stats}=scene()
  paintRibbon(ctx,line,445)
  assert.ok(stats.strokes<=24)
  assert.ok(stats.curves.length<=480)
  assert.deepEqual(stats.tips,[[707,160]])
  const count=stats.strokes
  for(const speed of [.18,.6,0,-.7])paintEdges(ctx,390,844,500,speed)
  assert.equal(stats.strokes,count)
})

test('low-rate continuous movement never accumulates delay on the project list',t=>{
  const ui=setup(t)
  const point=i=>({clientX:i%2?70:300,clientY:250+i*18})
  ui.send('touchstart',{touches:[point(0)]},'.work-link')
  for(let i=1;i<=6;i++){
    ui.send('touchmove',{touches:[point(i)]},'.work-link')
    ui.tick(10+i*48)
    const {clientX,clientY}=point(i)
    assert.deepEqual(ui.stats.tips.at(-1),[clientX,clientY])
  }
})

test('a horizontal slide can start on pointer samples and continue through native pan',t=>{
  const ui=setup(t)
  ui.send('pointerdown')
  ui.send('touchstart',{touches:[{clientX:97.5,clientY:211}]})
  ui.send('pointermove',{clientX:148})
  ui.tick(26)
  assert.deepEqual(ui.stats.tips.at(-1),[148,211])
  ui.send('pointercancel')
  ui.send('touchmove',{touches:[{clientX:186,clientY:220}]})
  ui.tick(42)
  ui.tick(700)
  assert.deepEqual(ui.stats.tips.at(-1),[186,220])
  assert.equal(ui.canvases[0].hidden,false)
  assert.equal(ui.pending(),0)
  ui.send('touchend')
  ui.tick(720)
  assert.equal(ui.canvases[0].hidden,true)
  assert.equal(ui.pending(),0)
})

test('a looping touch on a project cannot open a tab, but the next tap and keyboard can',t=>{
  const ui=setup(t)
  const start={clientX:80,clientY:98}
  const press=()=>ui.send('touchstart',{touches:[start]},'.work-link')
  const release=()=>ui.send('touchend',{changedTouches:[start]},'.work-link')
  const click=detail=>ui.window.dispatchEvent(Object.assign(new Event('click',{cancelable:true}),{detail}))
  press()
  ui.send('touchmove',{touches:[{clientX:140,clientY:100}]},'.work-link')
  release()
  assert.equal(click(1),false)
  press()
  release()
  assert.equal(click(1),true)
  press()
  ui.send('touchmove',{touches:[{clientX:160,clientY:80}]},'.work-link')
  release()
  assert.equal(click(0),true)
})

test('a connection speed update never cuts off an active swipe',t=>{
  const ui=setup(t)
  const move=clientX=>ui.send('touchmove',{touches:[{clientX,clientY:260}]})
  ui.send('touchstart',{touches:[{clientX:50,clientY:260}]})
  move(92)
  ui.tick(26)
  ui.connection.dispatchEvent(new Event('change'))
  move(140)
  ui.tick(42)
  assert.deepEqual(ui.stats.tips.at(-1),[140,260])
  assert.equal(ui.canvases[0].hidden,false)
  ui.connection.saveData=true
  ui.connection.dispatchEvent(new Event('change'))
  assert.equal(ui.canvases[0].hidden,true)
  assert.equal(ui.pending(),0)
})

test('duplicate touch samples cannot swallow a native pan while the finger rests',t=>{
  const ui=setup(t)
  const touches=[{clientX:121,clientY:475}]
  ui.send('touchstart',{touches})
  ui.send('touchmove',{touches})
  ui.window.scrollY=32
  ui.send('scroll')
  ui.tick(30)
  assert.deepEqual(ui.stats.tips.at(-1),[121,443])
})

test('native pan without touchend cannot attach an old tip to later page jumps',t=>{
  const ui=setup(t)
  ui.send('pointerdown')
  ui.send('pointermove',{clientY:180})
  ui.send('pointercancel')
  ui.tick(26)
  ui.window.scrollY=30
  ui.send('scroll')
  ui.tick(42)
  assert.deepEqual(ui.stats.tips.at(-1),[97.5,150])
  ui.tick(900)
  ui.window.scrollY=130
  ui.send('scroll')
  ui.tick(940)
  assert.equal(ui.canvases[0].hidden,true)
  assert.equal(ui.pending(),0)
})
