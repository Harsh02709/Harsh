// Frames are counted at the renderer, not by an independent RAF timer.
export const defaults={wire:false,air:true,weather:true,lights:true,rings:true,relief:true}
export const layers={...defaults}
export function setLayers(changes){
  Object.assign(layers,changes)
  window.dispatchEvent(new Event('orbit-layers'))
}
let source,start=0,last=0,count=0,interval=0,render={}
export function recordFrame(canvas,info,now=performance.now(),textureWidth=0){
  if(canvas!==source||now-last>1500){
    source=canvas;start=now;count=interval=0
  }else{
    count++
    if(now-start>=700){interval=(now-start)/count;start=now;count=0}
  }
  last=now
  render={hardware:!!info,calls:info?.calls,triangles:info?.triangles,width:canvas.width,height:canvas.height}
  if(textureWidth)render.textureWidth=textureWidth
}
export function readFrame(now=performance.now()){
  const dt=now-last>1500?0:interval
  return {...render,ms:dt||null,fps:dt?1000/dt:null}
}
