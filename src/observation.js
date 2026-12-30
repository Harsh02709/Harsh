import {skyCycle} from './phenomena.js'
import {clamp,smooth} from './worlds.js'

export const seconds=22
export const contactTime=12
export const duration=event=>event==='Comet impact'?contactTime+2:seconds
export const skyName=event=>event==='Copper moon'?'Lunar eclipse':event
export const impactFlash=t=>Math.exp(-(((t-contactTime-.15)/.31)**2))
export function impactPath(t){
  const remaining=1-clamp(t/contactTime,0,1)
  return {x:-54*remaining,y:112*remaining,z:-265*remaining}
}
export const deepPasses={
  'Spiral galaxy':'Watch the star lanes turn around the brighter core.',
  'Fireball':'A single meteor splits into hot fragments.',
  'Star nursery':'Young stars shine through a cloud of gas and dust.',
  'Pulsar':'Twin jets sweep around a compact spinning star.',
  'Dark lens':'A glowing disc bends around a black hole.',
  'Light echo':'An expanding shell catches light from a stellar flash.',
  'Solar flare':'A loop of hot plasma arches over the stellar limb.',
  'Star trails':'A long exposure traces the rotation of the sky.'
}
export const sharedPasses={
  'Copper moon':'The planet’s shadow sweeps the valley into darkness, then moonlight returns.',
  'Kilonova':'Two neutron stars spiral together and scatter a fan of gold.',
  'Star flock':'A flock of lights folds into wings above the ridge.'
}
export const notes={
  ...deepPasses,...sharedPasses,
  'Comet impact':'An icy nucleus plunges into the valley. The sky goes black before the next sighting.',
  'Ring passage':'Watch two moons slip behind the ring plane.',
  'Aurora':'Curtains of charged particles ripple along the field.',
  'Comet':'The nucleus sheds a fan of sunlit dust.',
  'Meteor shower':'Trails diverge from a common radiant.',
  'Eclipse':'Look for the corona at mid-transit.',
  'Lightning':'Follow the branching discharge across the clouds.'
}
export function programme(world,site,extended=true){
  const events=['Comet impact',...Object.keys(sharedPasses),'Ring passage']
  const offset=world.id===2?0:world.seed%events.length
  const local=[...events.slice(offset),...events.slice(0,offset),...skyCycle(world,site)]
  return extended?[...local,...Object.keys(deepPasses)]:local
}

// Totality is short enough to see both the advancing edge and first light.
// A paused still must remain visible, including the reduced-motion poster.
const ramp=(t,a,b)=>smooth(clamp((t-a)/(b-a),0,1))
export function darkness(event,t,playing=true){
  if(!playing)return 0
  if(event==='Copper moon'||event==='Eclipse')return ramp(t,7.5,10.6)*(1-ramp(t,11.4,14.5))
  return 0
}

export function impactShade(event,t,reveal,playing){
  if(!playing)return 0
  if(event==='Comet impact')return ramp(t,contactTime+.48,contactTime+1.33)
  return reveal?1-ramp(t,0,1.2):0
}

// Discard suspended wall time. Viewing time and playhead are independent:
// a still scene under reduced motion counts toward discovery too.
export function tick(clock,now,blocked,playing,event){
  const end=duration(event)
  const dt=clock.last==null?0:clamp((now-clock.last)*.001,0,.25)
  clock.last=blocked?null:now
  if(blocked)return false
  clock.seen+=dt
  if(playing)clock.time=Math.min(end,clock.time+dt)
  return playing&&clock.time>=end
}

export function bindLens(node,lens,onTap){
  let tap
  const fingers=new Map()
  node.onpointerdown=e=>{
    if(e.button!==0||fingers.size===2)return
    tap=fingers.size?null:{id:e.pointerId,x:e.clientX,y:e.clientY}
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    node.setPointerCapture(e.pointerId)
  }
  node.onpointermove=e=>{
    const f=fingers.get(e.pointerId)
    if(!f)return
    const dx=e.clientX-f.x,dy=e.clientY-f.y
    if(tap&&Math.hypot(tap.x-e.clientX,tap.y-e.clientY)>7)tap=null
    f.x=e.clientX;f.y=e.clientY
    if(fingers.size===1){
      lens.x=clamp(lens.x+dx/node.clientWidth,-.26,.26)
      lens.y=clamp(lens.y+dy/node.clientHeight,-.129,.129)
    }
  }
  node.onpointerup=e=>{
    if(onTap&&tap?.id===e.pointerId){
      const b=node.getBoundingClientRect()
      onTap((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height)
    }
    fingers.delete(e.pointerId);tap=null
  }
  node.onpointercancel=node.onlostpointercapture=e=>{fingers.delete(e.pointerId);if(tap?.id===e.pointerId)tap=null}
  return ()=>{
    node.onpointerdown=node.onpointermove=node.onpointerup=node.onpointercancel=node.onlostpointercapture=null
  }
}
