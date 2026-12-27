// Offline renders from the same shader timeline for browsers without WebGL.
// Only one orientation is fetched. Keep the frame intact if the phone turns.
export function screeningCopy(canvas,toggle,{ready,complete,failed}){
  const film=document.createElement('video')
  film.setAttribute('aria-label',canvas.getAttribute('aria-label'))
  film.playsInline=true
  film.defaultMuted=film.muted=true
  const tall=canvas.clientHeight>canvas.clientWidth
  canvas.replaceWith(film)
  const label=toggle.querySelector('span')
  let initiated=false,closed=false,deadline
  function guard(){
    clearTimeout(deadline)
    if(!closed&&!document.hidden)deadline=setTimeout(failed,5000)
  }
  function resume(){
    if(closed||film.ended)return
    guard()
    film.play().catch(()=>{if(!closed&&!document.hidden)failed()})
  }
  toggle.onclick=()=>{
    if(!initiated){
      initiated=true
      film.currentTime=0
    }
    film.muted=!film.muted
    label.textContent=film.muted?'Unmute':'Mute'
    if(film.paused)resume()
  }
  film.onplaying=()=>{clearTimeout(deadline);ready()}
  film.onwaiting=guard
  film.onerror=failed
  film.onended=complete
  film.src='./films/absence-'+(tall?'tall':'wide')+'.mp4'
  function visibility(){
    if(document.hidden){
      clearTimeout(deadline)
      film.pause()
    }else resume()
  }
  function dispose(){
    closed=true
    clearTimeout(deadline)
    film.onplaying=film.onwaiting=film.onerror=film.onended=null
    film.pause()
    film.removeAttribute('src')
    film.load()
  }
  return {visibility,dispose}
}
