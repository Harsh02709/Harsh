// Only home awaits this set. The HTML owns an independent ten-second cutoff
// in case even the entry module or animation clock never starts.
// Leave headroom for frame quantisation before the independent cutoff.
const minimum=4000,fade=380,deadline=9850
const unit=x=>Math.max(0,Math.min(1,x))
export function exposure(ms,ready){
  return {
    reveal:(ms>=minimum&&ready)||ms>=deadline-fade,
    finish:ms>=deadline
  }
}

async function decode(img){
  if(img.decode)return img.decode()
  if(img.complete)return Promise.resolve()
  return new Promise(resolve=>{img.onload=img.onerror=resolve})
}

function loadImage(name){
  const image=new Image()
  image.src='./folio/'+name+'.webp'
  return decode(image)
}

// The responsive hero gets first use of the connection. Covers are decoded
// in place, so there is no second set of thumbnails behind the loading view.
async function prepare(root,ready,signal,report){
  const images=Array.from(root.querySelectorAll('img'))
  const hero=images.filter(img=>img.loading!=='lazy')
  const covers=images.filter(img=>img.loading==='lazy')
  async function stage(tasks){
    await Promise.allSettled(tasks.map(task=>Promise.resolve(task).finally(report)))
  }
  await stage([...hero.map(decode),document.fonts?.load('500 1em Buenard'),loadImage('luna')])
  if(signal.aborted)return
  await stage([ready,...covers.map(img=>{
    img.loading='eager'
    return decode(img)
  })])
  if(signal.aborted)return
  if(root.classList.contains('postcard')){
    await Promise.allSettled(['after-wings','thread-bloom'].map(loadImage))
  }
  // Only warm the entry into Orbit. Individual worlds, video and audio
  // are still on demand, especially important on cellular connections.
  if(signal.aborted||navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType))return
  for(const href of ['./field/dawn.webp','./maps/atlas.webp','./cinema/cosmos.webp']){
    const link=document.createElement('link')
    link.rel='prefetch'
    link.as='image'
    link.href=href
    document.head.append(link)
  }
}

// Camera roll is about the Great Red Spot. A nearer, faster satellite
// crosses the line of sight as we close in on the atmosphere.
function approach(loader){
  const stars=loader.querySelector('.deep-field')
  const planet=loader.querySelector('.jove')
  const glint=planet.querySelector('i')
  const moon=loader.querySelector('.flypast')
  return (p,dwell)=>{
    const travel=p+.12*dwell
    const scale=.34+travel*(.65+travel*1.39)
    const tilt=-26+16*travel
    stars.style.transform='scale('+(1+.17*travel)+') rotate('+(-2*travel)+'deg)'
    planet.style.transform='translate('+(-5+4*travel)+'vmin,'+(-5*travel)+'vmin) rotate('+tilt+'deg) scale('+scale+')'
    glint.style.transform='rotate('+(-tilt)+'deg)'
    glint.style.opacity=.12+.85*unit(1-Math.abs(travel-.46)*2.7)**2
    const near=travel*(.52+travel*1.2)
    moon.style.transform='translate('+(28-near*65)+'vmin,'+(-12+near*33)+'vmin) scale('+(.29+near*1.4)+')'
  }
}

export function firstLight(loader,root,ready){
  const start=Number(loader.dataset.start)
  const bar=loader.querySelector('.load-track i')
  const number=loader.querySelector('.load-meter span')
  const motion=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
  const controller=new AbortController()
  const draw=approach(loader)
  const total=root.querySelectorAll('img').length+3 // font, guide, first paint
  let frame,done=0,loaded=false,progress=0,previous=-1,exitAt=0,last=start
  const finish=()=>loader.dispatchEvent(new Event('reveal'))
  function update(now){
    const ms=Math.max(0,now-start)
    const state=exposure(ms,loaded)
    if(state.finish||(exitAt&&now-exitAt>=fade))return finish()
    if(!exitAt&&state.reveal){
      exitAt=now
      loader.classList.add('revealing')
    }
    // Percentage measures readiness of the whole opening including the
    // minimum wait. A stalled asset cannot advance the meter to 100%.
    const duration=unit(ms/minimum)
    const assets=loaded?1:done/(total+1)
    const target=.64*duration+.36*assets
    const dt=Math.max(0,Math.min(64,now-last))
    last=now
    progress=exitAt&&loaded?1:progress+(target-progress)*(1-Math.exp(-dt/240))
    const pct=Math.floor(100*progress)
    if(pct!==previous){number.textContent=pct+'%';previous=pct}
    bar.style.transform='scaleX('+progress+')'
    // Keep the camera continuous when the last decode finishes late.
    draw(duration,unit((ms-minimum)/(deadline-minimum)))
    frame=requestAnimationFrame(update)
  }
  loader.addEventListener('closed',()=>{
    cancelAnimationFrame(frame)
    controller.abort()
  },{once:true})
  motion.addEventListener('change',()=>{if(motion.matches)finish()},{signal:controller.signal})
  const settle=()=>{loaded=true}
  prepare(root,ready,controller.signal,()=>done++).then(settle,settle)
  frame=requestAnimationFrame(update)
}
