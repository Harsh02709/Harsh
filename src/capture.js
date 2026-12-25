import {bodies,silhouette} from './geometry.js'
import {clamp,smooth,worlds} from './worlds.js'

// Find the actual upper limb of the primary, including tilted, irregular and
// double bodies. Using the atlas centre here would dive between the twins.
export function horizon(id){
  const world=worlds[id],b=bodies(world)[0]
  const c=Math.cos(b.ax),s=Math.sin(b.ax)
  let top=-Infinity,x
  for(let index=0;index<192;index++){
    const t=Math.PI*2*index/192,r=b.size*silhouette(b,t,world.seed)
    const dx=r*Math.cos(t),dy=r*b.flat*Math.sin(t)
    const h=b.y+dx*s+dy*c
    if(h>top){top=h;x=b.x+dx*c-dy*s}
  }
  return {x,top,size:b.size}
}

// Reframe along the incoming line of sight. End just above the horizon,
// keeping the same scale on every member of the system.
export function insertion(target,limb,w,h,time){
  const t=smooth(clamp(time,0,1))
  const tilt=smooth(clamp((time-.12)/.7,0,1))
  const aim=Math.min(4700,Math.max(.92*w,h*1.12)/limb.size)
  const zoom=Math.pow(clamp(aim/target.r,1,76),t)
  const r=zoom*target.r
  return {
    x:target.x+(w*.5-target.x)*t+(.13*w-limb.x*r)*tilt,
    y:target.y+(h*.5-target.y)*t+(limb.top*r-h*.17)*tilt,
    zoom
  }
}

// Copy once, immediately after both renderers submit. WebGL is allowed to
// discard the colour buffer after that frame. The source can then unmount.
export function exposure(canvas,globe){
  const plate=document.createElement('canvas')
  plate.width=canvas.width;plate.height=canvas.height
  const c=plate.getContext('2d')
  c.fillStyle='#030710';c.fillRect(0,0,plate.width,plate.height)
  if(globe)c.drawImage(globe,0,0,plate.width,plate.height)
  c.drawImage(canvas,0,0)
  return plate
}
