import test from 'node:test'
import assert from 'node:assert/strict'
import {worlds} from '../src/worlds.js'
import {survey} from '../src/field.js'
import {bindLens,notes,programme,seconds,tick,darkness,impactPath,impactShade,contactTime,duration} from '../src/observation.js'
import {attachStick,propulsion,stickVector,swipePitch} from '../src/pilot.js'

test('every world gets a repeatable local programme with a distinct description for each pass',()=>{
  for(const world of worlds){
    const site=survey(world),events=programme(world,site)
    assert.deepEqual(events,programme(world,site))
    assert.equal(events.length,new Set(events).size)
    assert.ok(events.every(k=>notes[k]))
    assert.ok(events.length>=6)
    for(const list of [events,programme(world,site,false)]){
      for(const name of ['Copper moon','Comet impact','Star flock','Kilonova'])assert.ok(list.includes(name))
      assert.ok(!list.some(k=>['Lunar relay','Twin transit','Solar fleet'].includes(k)))
    }
    if(site.weather==='Vacuum'||world.kind==='lunar'){
      assert.ok(!events.includes('Lightning')&&!events.includes('Aurora'))
    }
    if(site.plate==='tides')assert.ok(!events.includes('Eclipse'))
  }
  const earth=programme(worlds[2],survey(worlds[2]))
  assert.equal(earth.length,18)
  assert.ok(earth.reduce((n,event)=>n+duration(event),0)>360)
  assert.equal(programme(worlds[2],survey(worlds[2]),false).length,10)
  assert.deepEqual(earth.slice(0,2),['Comet impact','Copper moon'])
})

test('hidden time and jumps in the playhead cannot earn discoveries or skip an event',()=>{
  const clock={time:0,last:null,seen:0}
  tick(clock,0,false,true)
  tick(clock,100,false,true)
  tick(clock,200,true,true)
  tick(clock,90000,false,true)
  assert.equal(clock.time,.1)
  assert.equal(clock.seen,.1)
  clock.time=seconds
  assert.equal(tick(clock,90100,false,false),false)
  assert.equal(clock.seen,.2)
  assert.equal(tick(clock,90200,false,true),true)
})

test('Watch Sky ignores pinch and wheel zoom and resumes a single finger pan without jumping',()=>{
  const node=Object.assign(new EventTarget(),{clientWidth:310,clientHeight:550,setPointerCapture(){}})
  const lens={zoom:1,x:0,y:0},release=bindLens(node,lens)
  const touch=(pointerId,clientX,clientY=0)=>({pointerId,clientX,clientY,button:0})
  node.onpointerdown(touch(5,10));node.onpointerdown(touch(6,30))
  node.onpointermove(touch(6,210))
  node.dispatchEvent(Object.assign(new Event('wheel'),{deltaY:-300}))
  assert.deepEqual(lens,{x:0,y:0,zoom:1})
  node.onpointercancel(touch(5,10))
  node.onpointermove(touch(6,210))
  assert.equal(lens.x,0)
  node.onpointermove(touch(6,40,220))
  assert.equal(lens.x,-.26);assert.equal(lens.y,.129)
  node.onlostpointercapture(touch(6,40))
  const rest={...lens}
  node.onpointermove(touch(6,180))
  assert.deepEqual(lens,rest)
  release();assert.equal(node.onpointermove,null)
})

test('stick filters jitter and axis drift, then ramps progressively to a circular limit',()=>{
  assert.deepEqual(stickVector(2,-1,35),[0,0])
  const [turn,creep]=stickVector(35,2,35)
  assert.ok(turn>.99&&turn<=1)
  assert.equal(creep,0)
  assert.ok(stickVector(14,0,35)[0]<.3)
  assert.ok(Math.abs(Math.hypot(...stickVector(-120,45,35))-1)<1e-9)
})

test('thumb capture starts neutral and a second finger cannot steal or release it',()=>{
  let last,held
  const stick={clientWidth:100,firstChild:{style:{}},classList:{add(){},remove(){}},
    setPointerCapture:id=>{held=id},hasPointerCapture:id=>held===id,releasePointerCapture:()=>{held=null}}
  const pad=attachStick(stick,(...args)=>{last=args})
  const touch=(pointerId,clientX,clientY)=>({pointerId,clientX,clientY,button:0})
  stick.onpointerdown(touch(1,380,290))
  assert.deepEqual(last,[0,0])
  stick.onpointermove(touch(1,380,251))
  assert.deepEqual(last,[0,1])
  stick.onpointerdown(touch(2,415,290))
  stick.onlostpointercapture(touch(2))
  assert.deepEqual(last,[0,1])
  stick.onpointercancel(touch(1))
  assert.deepEqual(last,[0,0])
  assert.equal(held,null)
  pad.dispose();assert.equal(stick.onpointerdown,null)
})

test('diagonal flight has one speed limit and boost respects reverse and keyboard idle',()=>{
  assert.ok(Math.abs(Math.hypot(...propulsion(1,-1,1,true))-460)<1e-8)
  assert.ok(Math.abs(Math.hypot(...propulsion(1,1,0,false))-132)<1e-8)
  assert.deepEqual(propulsion(0,0,0,true,false),[0,0,0])
  assert.deepEqual(propulsion(.02,0,0,true),[460,0,0])
  assert.deepEqual(propulsion(-1,0,0,true),[-460,0,0])
})
test('only a deliberate single touch aims the camera or ripples the lake',()=>{
  const hits=[]
  const node=Object.assign(new EventTarget(),{clientWidth:400,clientHeight:600,setPointerCapture(){},
    getBoundingClientRect:()=>({left:10,top:20,width:400,height:600})})
  const stop=bindLens(node,{zoom:1,x:0,y:0},(x,y)=>hits.push([x,y]))
  const finger=(pointerId,clientX)=>({pointerId,clientX,clientY:470,button:0})
  node.onpointerdown(finger(1,210));node.onpointerup(finger(1,210))
  node.onpointerdown(finger(2,100));node.onpointermove(finger(2,140));node.onpointerup(finger(2,140))
  node.onpointerdown(finger(3,100));node.onpointerdown(finger(4,115))
  node.onpointerup(finger(3,100));node.onpointerup(finger(4,115))
  node.onpointerdown(finger(5,110));node.onpointercancel(finger(5,110));node.onpointerup(finger(5,110))
  assert.deepEqual(hits,[[.5,.75]])
  stop()
})

test('vertical flight drags look in the swipe direction and stop at the pitch limits',()=>{
  assert.equal(swipePitch(0,-50),.2)
  assert.equal(swipePitch(0,50),-.2)
  assert.equal(swipePitch(.4,0),.4)
  assert.equal(swipePitch(1,-900),1.48)
  assert.equal(swipePitch(-1,900),-1.48)
})

test('the eclipse reaches total darkness, returns to light and never blacks out a paused view',()=>{
  for(const name of ['Eclipse','Copper moon']){
    assert.deepEqual([0,7,11,16,22].map(t=>darkness(name,t)),[0,0,1,0,0])
    assert.equal(darkness(name,11,false),0)
    assert.ok(darkness(name,9)>0&&darkness(name,9)<1)
    assert.ok(Math.abs(darkness(name,9)-darkness(name,13))<1e-6)
  }
})

test('the comet reaches the floor, blacks out and releases the next event exactly once',()=>{
  const name='Comet impact',end=duration(name)
  const point=impactPath(contactTime)
  assert.ok(Math.hypot(point.x,point.y,point.z)===0)
  assert.ok(impactPath(contactTime-1).y>0)
  assert.equal(impactShade(name,contactTime,false,true),0)
  assert.equal(impactShade(name,end-.5,false,true),1)
  assert.equal(impactShade(name,end-.5,false,false),0)
  const clock={last:0,time:end-.12,seen:1}
  assert.equal(tick(clock,100,false,true,name),false)
  assert.equal(tick(clock,200,false,true,name),true)
  assert.equal(impactShade('Ring passage',0,true,true),1)
  assert.equal(impactShade('Ring passage',1.2,true,true),0)
  assert.equal(impactShade('Ring passage',0,false,true),0)
})
