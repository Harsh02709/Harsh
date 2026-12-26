import {clamp,smooth} from './worlds.js'
import {heights,survey} from './field.js'
const ease=(x,a,b)=>smooth(clamp((x-a)/(b-a),0,1))

// Compose against the live sky and flight renderers. Keep their centre of
// projection fixed on the chosen object while the camera changes focal length.
export function cameraMove({kind,plane,target},duration,gate){
  const animations=[]
  if(plane){
    const rect=plane.getBoundingClientRect()
    const dx=innerWidth/2-rect.left-rect.width/2,dy=innerHeight/2-rect.top-rect.height/2
    const scale=Math.hypot(innerWidth,innerHeight)/(.31*rect.height)
    const keys=Array.from({length:49},(_,i)=>{
      const t=i/48,u=ease(t,0,.85),z=Math.pow(scale,t*t)
      return {transform:'translate(-50%,-50%) translate('+dx*u+'px,'+dy*u+'px) rotate('+(-17*t*t)+'deg) scale('+z+')'}
    })
    animations.push(plane.animate(keys,{duration:duration*.46,fill:'both'}))
  }
  if(kind==='approach'&&target){
    // Change the projected viewing angle in flight.js. This keeps the
    // selected mesh rasterized at framebuffer resolution even at 14x zoom.
    const field=document.querySelector('.flight-field')
    if(field){
      field.dispatchEvent(new CustomEvent('capture-orbit',{detail:{target,gate,start:performance.now(),duration:duration*.64}}))
      return ()=>field.dispatchEvent(new CustomEvent('capture-orbit',{detail:null}))
    }
  }
  return ()=>animations.forEach(a=>a.cancel())
}

// Height-field perspective pass. Rasterize near-to-far into a small buffer.
// Projected per-column occlusion prevents distant terrain leaking through.
export function reliefPass(world){
  const site=survey(world),map=heights(world)
  const tile=document.createElement('canvas')
  const width=tile.width=innerWidth<700?360:704,height=tile.height=336
  const ctx=tile.getContext('2d'),image=ctx.createImageData(width,height),pixels=image.data
  const clip=new Int16Array(width)
  const sample=(x,y)=>map[((y&127)<<8)+(x&255)]
  const tint=site.ice?[139,173,204]:site.flora?[57,102,92]:site.ocean?[39,94,123]:[162,106,77]
  return (out,w,h,t)=>{
    if(t<=.46||t>=.965)return
    const u=ease(t,.46,.965),eye=91-57*u,forward=Math.floor(52*u+site.latitude)
    const aspect=w/h
    clip.fill(height);pixels.fill(0)
    for(let z=5;z<152;z++){
      const y=forward+z,haze=Math.exp(-z/77)
      for(let x=0;x<width;x++){
        const a=Math.floor((x/width-.5)*z*aspect*1.34+site.longitude+u*5)
        const top=sample(a,y)
        const b=Math.max(0,Math.floor(height*(.27+.16*u+(eye-(top-90)*.26)/z*.57)))
        if(b>=clip[x])continue
        const diffuse=clamp(.34+(sample(a+1,y)-sample(a-1,y))*.037+(sample(a,y+1)-top)*.02,.03,1)
        const light=(.16+.84*diffuse)*haze
        const r=tint[0]*light+65*(1-haze),g=tint[1]*light+92*(1-haze),blue=tint[2]*light+126*(1-haze)
        for(let j=b;j<clip[x];j++){
          const k=4*(j*width+x)
          pixels[k]=r;pixels[k+1]=g;pixels[k+2]=blue;pixels[k+3]=255
        }
        clip[x]=b
      }
    }
    ctx.putImageData(image,0,0)
    out.globalAlpha=ease(t,.46,.59)*(1-ease(t,.73,.965))
    out.drawImage(tile,-w/2,-h/2,w,h)
  }
}
