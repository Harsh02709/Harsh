// One transport for the reel and all the inline films. Offscreen media stays idle.
export function screening(root,films){
  const media=[...root.querySelectorAll('video')]
  const hero=media[0],bloom=media.at(-1),canvas=root.querySelector('#flower canvas')
  const pref=matchMedia('(prefers-reduced-motion: reduce)')
  const save=!!navigator.connection?.saveData
  const toggle=root.querySelector('.switch'),controls=root.querySelector('.bloom-controls')
  const status=root.querySelector('.feedback')
  let paused=pref.matches||save,slot=0,sculpture,opening=false
  const visible=new Set()
  function sync(){
    for(const b of root.querySelectorAll('.motion')){
      b.setAttribute('aria-label',paused?'Play films':'Pause films')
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
      paused=true;sync()
    }
  }
  observer.observe(canvas)
  for(const b of root.querySelectorAll('.motion'))b.onclick=()=>{paused=!paused;sync()}
  hero.ontimeupdate=()=>root.querySelector('.track span').style.transform='scaleX('+(hero.currentTime/hero.duration||0)+')'
  function change(n){
    slot=(slot+n+films.length)%films.length
    const [name,title,label]=films[slot]
    hero.pause()
    hero.removeAttribute('src')
    hero.poster='./folio/'+name+'.webp'
    hero.dataset.film=name
    hero.setAttribute('aria-label',label)
    hero.load()
    root.querySelector('.cut small').textContent='Film 0'+(slot+1)+' / 0'+films.length
    root.querySelector('.cut div span').textContent=title
    sync()
  }
  root.querySelectorAll('.advance button').forEach((b,i)=>b.onclick=()=>change(i?1:-1))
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
  toggle.onclick=async()=>{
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
  pref.onchange=()=>{paused=pref.matches||save;sync()}
  document.addEventListener('visibilitychange',sync)
  addEventListener('pageshow',sync)
  sync()
}
