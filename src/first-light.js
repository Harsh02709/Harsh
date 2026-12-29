import {dust} from './clock-dust.js'

// Only home awaits this set. The HTML owns an independent fifteen-second cutoff
// in case even the entry module or animation clock never starts.
// Leave headroom for frame quantisation before the independent cutoff.
const minimum=4500,fade=380,deadline=14850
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
  await stage([ready,pageReady(document,signal),...covers.map(img=>{
    img.loading='eager'
    return decode(img)
  })])
  if(signal.aborted)return
  if(root.classList.contains('postcard')){
    await Promise.allSettled(['after-wings','thread-bloom'].map(loadImage))
  }
  // Only warm the entry into Hollow. Individual worlds, video and audio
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

// A delayed stylesheet, font or document resource must not expose an
// unfinished first frame. The independent HTML timer handles broken loads.
export async function pageReady(page,signal){
  if(page.readyState!=='complete'){
    await new Promise(resolve=>{
      const finish=()=>{
        page.defaultView.removeEventListener('load',finish)
        signal.removeEventListener('abort',finish)
        resolve()
      }
      if(signal.aborted)return resolve()
      page.defaultView.addEventListener('load',finish,{once:true})
      signal.addEventListener('abort',finish,{once:true})
    })
  }
  if(!signal.aborted)await page.fonts?.ready
}

export function firstLight(loader,root){
  const start=Number(loader.dataset.start)
  const bar=loader.querySelector('.load-track i')
  const number=loader.querySelector('.load-meter span')
  const motion=matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)')
  const controller=new AbortController()
  let clock
  try{clock=dust(loader,controller.signal)}catch{/* The clock also runs without canvas. */}
  let total=0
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
    clock?.draw(now,ms,exitAt?unit((now-exitAt)/fade):0)
    frame=requestAnimationFrame(update)
  }
  loader.addEventListener('closed',()=>{
    cancelAnimationFrame(frame)
    controller.abort()
  },{once:true})
  motion.addEventListener('change',()=>{if(motion.matches)finish()},{signal:controller.signal})
  frame=requestAnimationFrame(update)
  return ready=>{
    if(controller.signal.aborted)return
    total=root.querySelectorAll('img').length+4 // font, guide, first paint, document
    const assets=prepare(root,ready,controller.signal,()=>done++)
    Promise.allSettled([clock?.ready,assets]).then(()=>{loaded=true})
  }
}
