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

// The first shot crosses the photon ring. The stream of light inside it
// opens into four wings and finally unwinds into an edge-on disc.
export function viewAt(t,aspect,x=0,y=0,clock=0){
  const time=Math.max(0,Math.min(10,t))
  const tall=ease((1.36-aspect)/.39)
  const plunge=ease(time/2.23)
  const end=ease((time-8.12)/1.88)
  const radius=mix(.217,Math.min(.168,.249*aspect),tall)
  const cx=mix(mix(.725,.52,tall),.5,ease(time/1.74))
  const cy=mix(mix(.464,.311,tall),.5,ease(time/1.9))
  const wing=ease((time-3.22)/2.14)*(1-ease((time-6.81)/1.67))
  return {
    lens:[cx+x*.025,cy+y*.018,radius*(1+plunge*plunge*17)],
    orbit:[x,y,tall,wing],time,clock,
    end
  }
}
