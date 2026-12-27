import {screeningCopy} from './readingRoom.js'
import {score} from './score.js'

// The novel opens as a regular link. Its prologue lives inside the new
// page, where it can be skipped even while the renderer is downloading.
export function prologue(root){
  if(!window.HTMLDialogElement?.prototype.showModal)return
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const button=document.createElement('button')
  const status=root.querySelector('.feedback')
  button.className='prologue-play'
  button.type='button'
  button.textContent='Play prologue'
  button.setAttribute('aria-haspopup','dialog')
  root.querySelector('.links').append(button)
  let active=false

  function play(automatic){
    if(active)return
    active=true
    status.textContent=''
    const dialog=document.createElement('dialog')
    dialog.className='prologue'
    dialog.setAttribute('aria-label','Novel prologue')
    dialog.innerHTML=`
      <canvas role="img" aria-label="A boy sits with his head down. A single tear escapes his hollow eyes. A larger shadow looms above him. Cut to an empty chair."></canvas>
      <button type="button" autofocus>Skip intro
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 5 10 7-10 7zM19 5v14"/></svg>
      </button>
      <button class="soundtrack" type="button" hidden>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4"/></svg>
        <span>Play with sound</span>
      </button>`
    document.body.append(dialog)
    const canvas=dialog.querySelector('canvas')
    const toggle=dialog.querySelector('.soundtrack')
    const audio=score(toggle)
    let done=false,scene,film,raf,previous,elapsed=0,fade
    const deadline=setTimeout(failed,4000)

    function finish(){
      if(done)return
      done=true
      audio.stop()
      clearTimeout(deadline)
      clearTimeout(fade)
      cancelAnimationFrame(raf)
      window.removeEventListener('pagehide',finish)
      document.removeEventListener('visibilitychange',visibility)
      motion.removeEventListener('change',preference)
      canvas.removeEventListener('webglcontextlost',failed)
      if(dialog.open)dialog.close()
      dialog.remove()
      document.documentElement.classList.remove('viewing')
      active=false
      scene?.dispose()
      film?.dispose()
    }
    function failed(){
      if(done)return
      if(!automatic)status.textContent='The prologue could not load. You can still expand the artwork.'
      finish()
    }
    function visibility(){
      // Never skip the scene when the new tab opens in the background.
      if(film)return film.visibility()
      audio.visibility()
      previous=undefined
      cancelAnimationFrame(raf)
      if(!document.hidden&&scene&&!fade)raf=requestAnimationFrame(tick)
    }
    function ready(){
      clearTimeout(deadline)
      toggle.hidden=false
      button.textContent='Replay prologue'
    }
    function complete(){
      if(done||fade)return
      if(motion.matches)return finish()
      toggle.disabled=true
      audio.stop()
      dialog.classList.add('revealing')
      fade=setTimeout(finish,540)
    }
    function fallback(){
      if(done||scene)return failed()
      clearTimeout(deadline)
      canvas.removeEventListener('webglcontextlost',failed)
      film=screeningCopy(canvas,toggle,{ready,complete,failed})
      film.visibility()
    }
    function preference(){if(motion.matches)finish()}
    function tick(now){
      if(done||document.hidden)return
      const dt=previous===undefined?0:now-previous
      previous=now
      elapsed=audio.clock(elapsed+dt/1000,dt)
      if(elapsed>=scene.duration)return complete()
      try{scene.draw(elapsed,dt)}catch{return failed()}
      raf=requestAnimationFrame(tick)
    }
    dialog.oncancel=e=>{e.preventDefault();finish()}
    dialog.onclose=finish
    dialog.querySelector('button').onclick=finish
    window.addEventListener('pagehide',finish)
    canvas.addEventListener('webglcontextlost',failed)
    document.addEventListener('visibilitychange',visibility)
    motion.addEventListener('change',preference)
    try{dialog.showModal()}catch{return failed()}
    document.documentElement.classList.add('viewing')
    import('./apparition.js').then(async({apparition,runningTime,masks})=>{
      if(done)return
      const image=await masks()
      if(done)return
      scene=apparition(canvas,image)
      scene.duration=runningTime
      ready()
      visibility()
    }).catch(fallback)
  }
  button.onclick=()=>play(false)
  if(!motion.matches&&!navigator.connection?.saveData)play(true)
}
