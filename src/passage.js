import {butterfly} from './guide.js'

// Native scroll and deep links drive the same camera, in both directions.
export function followShore(root){
  const view=root.querySelector('.lake-view')
  const canvas=view.querySelector('canvas')
  const guide=butterfly(root)
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const data=navigator.connection
  let scene,loading=false,failed=false,frame=0,previous=0,clock=0,still=0
  let width,height,limit,position
  const enabled=()=>!motion.matches&&!data?.saveData
  const request=()=>{
    if(!frame&&!document.hidden&&enabled())frame=requestAnimationFrame(tick)
  }
  function measure(){
    width=innerWidth
    height=innerHeight
    limit=Math.max(1,document.documentElement.scrollHeight-height)
    guide.measure()
    position=undefined
    wake()
  }
  function wake(){
    still=performance.now()+4600
    request()
  }
  function fallback(){
    failed=true
    position=undefined
    wake()
    root.classList.remove('moonlit')
    scene?.dispose()
    scene=null
  }
  function tick(now){
    frame=0
    if(!enabled()||document.hidden)return
    const next=Math.max(0,Math.min(limit,scrollY))
    const moving=next!==position
    if(!moving&&now>still)return
    if(!moving&&now-previous<(scene?.slow?100:48)){request();return}
    clock+=Math.min(64,now-previous)/1000
    previous=now
    position=next
    const progress=next/limit
    if(moving){
      if(failed){
        view.classList.toggle('postcard',next>0)
        view.style.setProperty('--pan',(30+progress*40)+'%')
      }
      const veil=Math.min(1,next/(.76*height),.16+(limit-next)/(.79*height))
      view.style.setProperty('--veil',(.71*veil).toFixed(3))
    }
    if(scene){
      try{
        scene.draw(progress,width,height,clock,now)
        root.classList.add('moonlit')
      }catch{fallback()}
    }
    guide.draw(progress,width,height,next,clock,!!scene)
    if(scene)request()
  }
  async function activate(){
    if(!enabled()){
      root.classList.remove('moonlit')
      root.querySelector('.blue-guide').hidden=true
      return
    }
    root.querySelector('.blue-guide').hidden=false
    measure()
    if(scene||loading||failed)return
    loading=true
    try{
      const context=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'low-power'})
      if(!context)return fallback()
      const {landscape}=await import('./moonrise.js')
      scene=await landscape(canvas,context)
      if(failed)return fallback()
      measure()
      await guide.open()
      wake()
    }catch{fallback()}
    finally{loading=false}
  }
  canvas.addEventListener('webglcontextlost',fallback)
  motion.addEventListener('change',activate)
  data?.addEventListener?.('change',activate)
  addEventListener('scroll',wake,{passive:true})
  addEventListener('resize',measure)
  addEventListener('pageshow',measure)
  document.addEventListener('visibilitychange',wake)
  document.fonts?.ready.then(measure)
  if(window.ResizeObserver)new ResizeObserver(measure).observe(root)
  activate()
}
