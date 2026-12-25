import {rng,firstFiction} from './worlds.js'

// Schematic positions. IDs retain the same 3D address when filtering the atlas.
export function system(id){
  if(id<8)return {centre:[-4.1,0,0],radius:1.04+.42*id,tilt:.09}
  if(id===8)return {centre:[2.4,1.6,-4],radius:.91,tilt:.73}
  return {centre:[4.1,-.55,1.15],radius:.91+.38*(id-9),tilt:-.25}
}

export function ellipse({centre:[x,y,z],radius:r,tilt},a){
  return [x+r*Math.cos(a),y+r*Math.sin(a)*Math.sin(tilt),z+r*Math.sin(a)*Math.cos(tilt)]
}

export function spiral(arm,r,turbulence){
  return arm*Math.PI*.5+.46*r+turbulence
}

export function address(id,systems){
  if(systems)return ellipse(system(id),2.4*id+.45)
  const index=id-firstFiction,roll=rng(id*76539+91)
  const r=id<firstFiction?1.35+roll()*.7:2.18+5.9*Math.sqrt(((index>>2)+roll())/64)
  const a=spiral(index&3,r,(roll()-.5)*.57)
  return [Math.cos(a)*r,(roll()-.5)*2.45+.36*Math.sin(a*3),Math.sin(a)*r]
}
