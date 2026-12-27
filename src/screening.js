// A project can have a film alone or a film and an interactive sculpture.
export function screening(root){
  const media=[...root.querySelectorAll('video')]
  const bloom=root.querySelector('#flower video'),canvas=root.querySelector('#flower canvas')
  const pref=matchMedia('(prefers-reduced-motion: reduce)')
  const save=!!navigator.connection?.saveData
  const toggle=root.querySelector('.switch'),controls=root.querySelector('.bloom-controls')
  const status=root.querySelector('.feedback')
  let paused=pref.matches||save,sculpture,opening=false
  const visible=new Set()
  function sync(){
    for(const b of root.querySelectorAll('.motion')){
      b.setAttribute('aria-label',paused?'Play film':'Pause film')
      b.classList.toggle('paused',paused)
    }
    for(const video of media){
      if(paused||!visible.has(video)||document.hidden||video.hidden){video.pause();continue}
      video.muted=true
      if(!video.hasAttribute('src'))video.src='./films/'+video.dataset.film+'.mp4'
      if(video.paused)video.play().catch(error=>{
        if(error.name==='NotAllowedError'&&!paused){paused=true;sync()}
      })
    }
    sculpture?.run(visible.has(canvas)&&!document.hidden,!paused&&!pref.matches)
  }
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)entry.isIntersecting?visible.add(entry.target):visible.delete(entry.target)
    sync()
  })
  for(const video of media){
    observer.observe(video)
    video.onerror=()=>{
      video.removeAttribute('src')
      video.load()
      const b=video.parentElement.querySelector('.motion')
      b.title='Film unavailable. Press to retry.'
      status.textContent='Film unavailable. Press play to retry.'
      paused=true;sync()
    }
  }
  if(canvas)observer.observe(canvas)
  for(const b of root.querySelectorAll('.motion'))b.onclick=()=>{if(!sculpture)status.textContent='';paused=!paused;sync()}
  function film(message=''){
    if(document.activeElement===canvas||controls.contains(document.activeElement))toggle.focus({preventScroll:true})
    sculpture?.dispose()
    sculpture=null
    canvas.hidden=controls.hidden=true
    bloom.hidden=false
    toggle.textContent='Open sculpture'
    toggle.setAttribute('aria-pressed','false')
    status.textContent=message
    sync()
  }
  const unavailable=()=>film('The live sculpture needs WebGL 2. The original film is available here.')
  if(toggle)toggle.onclick=async()=>{
    if(opening)return
    if(sculpture)return film()
    opening=true
    toggle.textContent='Opening…'
    try{
      if(!canvas.getContext('webgl2',{alpha:false,antialias:false}))return unavailable()
      const {createBloom}=await import('./bloom.js')
      canvas.hidden=controls.hidden=false
      bloom.hidden=true
      sculpture=createBloom(canvas,controls,unavailable)
      status.textContent='Drag or use the arrow keys. Home resets the view.'
      toggle.textContent='Return to film'
      toggle.setAttribute('aria-pressed','true')
      canvas.focus({preventScroll:true})
      canvas.scrollIntoView({block:'nearest'})
      sync()
    }catch{unavailable()}
    finally{opening=false}
  }
  document.addEventListener('visibilitychange',sync)
  addEventListener('pageshow',sync)
  sync()
  pref.addEventListener('change',()=>{paused=pref.matches||save;sync()})
}
