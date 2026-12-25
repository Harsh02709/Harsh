import {clamp,smooth} from './worlds.js'

// A smooth, open arc around the target. Begin exactly at the pilot's pose.
// Swoop to periapsis outside the full ring envelope, then climb into a
// tracking shot. The camera remains where the pilot takes back control.
export function flyby({x,y,z,yaw,pitch},target){
  const [a,b,c]=target.centre
  const dx=a-x,dy=b-y,dz=c-z
  const radius=target.radius,initial=Math.hypot(dx,dy,dz)
  const angle=yaw+Math.atan2(Math.sin(Math.atan2(dx,dz)-yaw),Math.cos(Math.atan2(dx,dz)-yaw))
  const elev=Math.atan2(dy,Math.hypot(dx,dz))
  const duration=clamp(8+initial/220,9,15)
  return seconds=>{
    const t=clamp(seconds/duration,0,1)
    const aim=smooth(clamp(t*4,0,1)),sweep=smooth(t)
    const bearing=angle+1.95*sweep
    const rise=elev+.22*Math.sin(2*Math.PI*sweep)
    const radiusAt=initial+(2.34*radius-initial)*smooth(Math.min(1,t/.58))
      +radius*1.32*smooth(Math.max(0,(t-.58)/.42))
    const far=radiusAt*Math.cos(rise)
    return {x:a-far*Math.sin(bearing),y:b-radiusAt*Math.sin(rise),z:c-far*Math.cos(bearing),
      yaw:yaw+(bearing-yaw-.062)*aim,pitch:pitch+(clamp(rise-.068,-1.48,1.48)-pitch)*aim,
      bank:Math.sin(Math.PI*sweep)*.67,done:t===1}
  }
}
