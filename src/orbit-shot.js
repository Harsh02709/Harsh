// Normalised section marks allow adding works without retiming the flight.
export const stops=['start','work','profile','write']
const times=[0,3,9,10]
const clamp=x=>Math.min(1,Math.max(0,x))
const mix=(a,b,t)=>a+(b-a)*t
const ease=x=>clamp(x)**2*(3-2*clamp(x))
export function sectionTime(offsets,y){
  const i=offsets.findIndex(v=>v>y)
  if(i<0)return times.at(-1)
  if(i===0)return 0
  return mix(times[i-1],times[i],(y-offsets[i-1])/Math.max(1,offsets[i]-offsets[i-1]))
}

// Positions use viewport fractions and radii use viewport height.
// These overlapping windows share a single reversible scroll clock.
export function viewAt(t,aspect,x=0,y=0,clock=0){
  const time=Math.max(0,Math.min(10,t))
  const tall=aspect<=1.2?1:0
  const release=ease((time-.08)/1.94)
  const shell=1-ease((time-.18)/1.21)
  const end=ease((time-7.93)/1.63)
  const bloom=ease((time-8.86)/1.14)
  const radius=mix(Math.min(.247,.166*aspect),Math.min(.124,.277*aspect),tall)
  const cx=mix(mix(.721,.5,tall),.5,release)
  const cy=mix(mix(.48,.295,tall),.5,release)
  const wing=ease((time-3.23)/2.13)*(1-ease((time-6.88)/1.3))
  return {
    lens:[cx+x*mix(.014,.021,tall),cy+y*mix(.017,.009,tall),radius*(1+.39*release)],
    orbit:[x,y,tall,wing],time,clock,shell,end,
    flower:[.5+.218*(1-tall)*(1-bloom)+.016*x,.55-(.012+.049*tall)*bloom+.012*y,Math.min(.353,.391*aspect)]
  }
}
