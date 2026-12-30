export function screening(root){
  const media=[...root.querySelectorAll('video')]
  const pref=matchMedia('(prefers-reduced-motion: reduce)')
  const save=!!navigator.connection?.saveData
  const status=root.querySelector('.feedback')
  let paused=pref.matches||save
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
  for(const b of root.querySelectorAll('.motion'))b.onclick=()=>{status.textContent='';paused=!paused;sync()}
  document.addEventListener('visibilitychange',sync)
  addEventListener('pageshow',sync)
  sync()
  pref.addEventListener('change',()=>{paused=pref.matches||save;sync()})
}
