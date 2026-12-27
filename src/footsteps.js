// One unbroken move. Walk in profile, catch sight of the viewer, look
// through them and leave. The lens distances are in units of body height.
export const runningTime=11.6
const mix=(a,b,u)=>a+(b-a)*u
function ramp(t,start,end){
  const x=Math.max(0,Math.min(1,(t-start)/(end-start)))
  return x*x*(3-2*x)
}

export function poseAt(t,aspect){
  const ease=(a,b)=>ramp(t,a,b)
  const during=(a,b,c,d)=>ease(a,b)*(1-ease(c,d))
  const walk=1-during(1.94,2.55,8.88,9.45)
  const front=during(2.09,3.23,8.29,9.36)
  const turn=during(1.88,2.98,8.05,9.02)
  const close=during(2.35,3.78,7.77,9.05)
  const iris=during(4.03,5.26,5.83,6.81)
  const smile=during(6.67,7.36,7.74,8.51)
  // Quick saccades lead the head. Eye contact lingers before the gaze drops.
  const glance=-.91*during(2.41,2.64,3.12,3.31)+.87*during(3.12,3.33,3.86,4.31)
               -.45*during(4.26,4.6,4.95,5.32)+.17*during(5.28,5.64,5.67,5.86)
               +.40*during(6.85,7.19,7.55,8.24)
  const lower=during(6.66,7.65,8.2,9.22)
  const lift=.42*during(3.65,4.28,4.77,5.16)-lower*.65-.24*(1-front)
  const shut=Math.max(during(2.08,2.18,2.24,2.59),during(3.88,3.97,4,4.21),
                      during(6.05,6.28,6.38,6.82),during(7.88,8.08,8.28,8.6))
  const head=mix(1.35,.025,turn)+.21*glance*(1-iris)
  const nod=.17*(1-turn)+.18*lower-.12*lift
  const roll=-.038*turn-.092*smile+.049*iris
  const face=Math.min(1.2,aspect*1.47)
  const scale=mix(mix(.349,face,close),Math.min(6.24,aspect*4.82),iris)
  // Ease the last half stride to rest. Use travel, not wall time, for the
  // step phase so that he plants a foot when coming to a stop.
  function stride(u){
    if(u<=0)return 0
    return u<.54 ? u*u/1.08 : u-.27
  }
  const travelTime=stride(t-8.85)-stride(2.56-t)
  const speed=(aspect*.5+.153)/(.349*2.22)
  const travel=travelTime*speed
  const cadence=Math.max(4.65,Math.min(6.85,4.06+1.59*speed))
  const phase=travelTime*cadence
  const step=Math.min(.353,.5*Math.PI*speed/cadence)
  const bob=-.036*walk*Math.cos(phase)**2+.008*Math.sin(3.3*t)
  const exposure=during(0,.54,10.96,11.49)
  return {
    time:t, stepLength:step,
    camera:[travel-.107*iris,mix(1.05,1.664+bob,close)-.027*iris,scale,exposure],
    gait:[phase,walk,mix(1.38,.22,front),bob],
    look:[head,nod,roll,iris],
    eyes:[glance,lift,1-shut,smile]
  }
}
