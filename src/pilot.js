// Positive yaw points right, just like the stick and ArrowRight.
export function swipeYaw(yaw,dx){return yaw+dx*.004}

// Screen Y increases downwards. Positive camera pitch looks up.
export function swipePitch(pitch,dy){
  return Math.max(-1.48,Math.min(1.48,pitch-dy*.004))
}

// Measure displacement from contact, so even a thumb on the rim starts at rest.
export function stickVector(dx,dy,radius){
  const length=Math.hypot(dx,dy)
  if(radius<=0||length<=radius*.105)return [0,0]
  const travel=(Math.min(1,length/radius)-.105)/.895
  const gain=travel*(.47+.53*travel)/length
  // Narrow axis lock prevents a straight turn creeping the ship forward.
  return [Math.abs(dx)<length*.1?0:dx*gain,Math.abs(dy)<length*.1?0:dy*gain]
}

export function propulsion(forward,side,lift,boost,drive=boost){
  // Keep reverse under the pilot's control while boosting.
  if(drive&&side===0&&lift===0)forward=forward<-.12?-1:1
  const speed=(boost?460:132)/Math.max(1,Math.hypot(forward,side,lift))
  return [forward*speed,side*speed,lift*speed]
}

export function attachStick(stick,change){
  let thumb
  const set=(x,y)=>{
    const radius=stick.clientWidth*.298
    stick.firstChild.style.transform='translate('+x*radius+'px,'+-y*radius+'px)'
    change(x,y)
  }
  const release=e=>{
    if(!thumb||(e&&e.pointerId!==thumb.id))return
    const {id}=thumb
    thumb=null
    stick.classList.remove('held')
    set(0,0)
    if(stick.hasPointerCapture(id))stick.releasePointerCapture(id)
  }
  stick.onpointerdown=e=>{
    if(thumb||e.button!==0)return
    thumb={id:e.pointerId,x:e.clientX,y:e.clientY,r:stick.clientWidth*.35}
    stick.setPointerCapture(e.pointerId)
    stick.classList.add('held')
    set(0,0)
  }
  stick.onpointermove=e=>{
    if(e.pointerId!==thumb?.id)return
    set(...stickVector(e.clientX-thumb.x,thumb.y-e.clientY,thumb.r))
  }
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=release
  return {release,dispose(){
    release()
    stick.onpointerdown=stick.onpointermove=stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=null
  }}
}
