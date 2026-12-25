import {clamp,smooth} from './worlds.js'

export const islandSites=[[-17,9,-44,4.6],[12.7,8,-36,3.7],[-5,8,-32,1.37],[2,15,-57,2],[25,15,-59,3.8],[-26,17,-62,3.4]]
export const startingPoint=()=>({east:0,forward:0,lift:0})

// Each axis is measured from the waterline camera. Keep a clear buffer
// from the platform and the edges of the terrain grid.
export function moveScout(eye,{side,ahead,climb},dt){
  const stride=clamp(dt,0,.1)*10/Math.max(1,Math.hypot(side,ahead))
  eye.east=clamp(eye.east+side*stride,-22,22)
  eye.forward=clamp(eye.forward+ahead*stride,-4,44)
  eye.lift=clamp(eye.lift+climb*stride,-2,17)
}

// Sample around the aircraft as well as directly below. Fine surface relief
// and the coarser grid can disagree near a steep wall.
export function clearance(x,z,altitude,height,islands=false){
  const ridge=Math.max(height(x,z),height(x+1,z),height(x-1,z),height(x,z+1),height(x,z-1))
  const edge=clamp((Math.abs(x)-(-z)*.148+1)/2,0,1)
  let safe=Math.max(altitude,ridge+2.1+2.1*edge,1.45+6.15*edge)
  if(islands)for(const [a,y,b,r] of islandSites){
    const ramp=smooth(clamp((1.24*r+7-Math.hypot(a-x,b-z))/7,0,1))
    safe=Math.max(safe,(y+.76*r+1.7)*ramp)
  }
  return safe
}
