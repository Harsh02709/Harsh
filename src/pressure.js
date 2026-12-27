// The lens and the particle fields follow the same cut with sound on or off.
// Distances are in ink coordinates. Origin is the floor under the chair.
export const runningTime=7.6
export const emptyAt=5.45
const hits=[.08,.38,1.55,1.75,1.99,2.2,2.41,2.77,2.95,3.17,3.59,3.8,3.99,4.17,4.29,4.4,4.52,4.65,4.79,4.95,5.1,5.36]
const mix=(a,b,t)=>a+(b-a)*t
const ramp=x=>Math.max(0,Math.min(1,x))

export function poseAt(t,aspect){
  function rise(a,b){
    const u=ramp((t-a)/(b-a))
    return u*u*(3-2*u)
  }
  const hold=(a,b,c,d)=>rise(a,b)*(1-rise(c,d))
  const pulse=hits.reduce((p,hit)=>hit>t?p:Math.max(p,Math.exp(-13*(t-hit))),0)
  const present=t<emptyAt?1:0
  const recoil=hold(1.44,1.62,1.72,2.72)+.64*hold(3.07,3.23,3.3,3.57)+hold(5,5.29,5.46,5.58)
  const open=hold(2.72,2.84,5.02,5.25)*(1-.78*hold(3.13,3.21,3.25,3.37))
  const haunt=hold(3.8,4,5.37,emptyAt)
  const breath=2*Math.sin(3.1*t)+5*recoil
  const headX=-5+3*Math.sin(1.8*t)+3*recoil
  const headY=-798+breath+12*recoil-18*open
  const tilt=.031*Math.sin(2.5*t)-.07-.084*recoil
  const irisX=headX+40*Math.cos(tilt)
  const irisY=headY+40*Math.sin(tilt)
  const full=Math.min(.00073,aspect/872)
  const bust=Math.min(.00181,aspect/550)
  const face=Math.min(.0048,aspect/243)
  const macro=Math.min(.029,aspect/80)
  let x=0,y=-530,zoom=full,roll=0
  if(t<1.55){
    // Very little movement before the whip. Dolly in from across the room.
    const rush=rise(1.33,1.55)
    x=mix(-82,14,rise(0,1.5))
    y-=rush*118
    zoom=mix(full*(.72+.13*t),bust,rush)
    roll=-.046+.07*t
  }else if(t<2.81){
    const move=rise(1.55,2.81)
    x=mix(43,-16,move)
    y=-654-31*move
    zoom=bust*(1.1-.14*move+.038*pulse)
    roll=-.084+.12*move
  }else if(t<3.59){
    x=headX+17*(1-rise(2.81,3.18))
    y=headY+22
    zoom=face*(.93+.23*rise(2.81,3.59))
    roll=.113-.2*rise(2.81,3.59)
  }else if(t<3.99){
    const push=rise(3.58,3.91)
    x=irisX;y=irisY
    zoom=macro*(.78+.77*push)
    roll=tilt-.17+.49*push
  }else if(t<emptyAt){
    // Pull far enough back to see the guardian. A final drop of the
    // head hides the edit. Neither subject ever dissolves on camera.
    const punch=hold(4.99,5.158,5.18,5.32)
    const pull=rise(5.18,5.32)
    zoom=mix(full*(.774-.07*rise(4,5)),face*1.18,punch)*(1-.27*pull)
    x=mix(17,headX,punch)
    y=mix(-751,headY-35,punch)
    roll=-.075+.12*rise(3.99,5.12)-.28*punch-.041*pull
  }else{
    const retreat=rise(5.48,7.6)
    zoom=full*(.86-.20*retreat)
    y=-430-76*retreat
    x=24-69*retreat
  }
  // The echoes rock the lens, leaving the seated figure nearly still.
  const sway=hold(1.45,1.61,3.43,3.58)+hold(3.98,4.08,5.12,5.32)
  const dance=sway*Math.sin(15*t)
  roll+=dance*(.022+.031*pulse)
  x+=dance*.013*Math.min(1,aspect)/zoom
  y+=sway*.009*Math.cos(30*t)/zoom
  zoom*=1+sway*.051*pulse
  const shutter=(1-rise(5.32,5.405))+rise(5.59,5.75)
  const exposure=rise(0,.1)*shutter*(1-rise(6.95,runningTime))
  return {time:t,camera:[x,y,zoom,exposure],head:[headX,headY,tilt,open],
    action:[breath,recoil,pulse,roll],story:[present,haunt,rise(1.5,3.9)*present,rise(5.55,6.5)]}
}
