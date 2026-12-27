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
      <canvas role="img" aria-label="A boy made of stardust walks out of the dark. He searches the sky with hollow eyes, gives a faint smile and walks away."></canvas>
      <button type="button" autofocus>Skip intro
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m5 5 10 7-10 7zM19 5v14"/></svg>
      </button>`
    document.body.append(dialog)
    const canvas=dialog.querySelector('canvas')
    let done=false,scene,raf,previous,elapsed=0,fade
    const deadline=setTimeout(failed,4000)

    function finish(){
      if(done)return
      done=true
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
    }
    function failed(){
      if(done)return
      if(!automatic)status.textContent='The prologue needs WebGL 2. You can still expand the artwork.'
      finish()
    }
    function visibility(){
      // Never skip the scene when the new tab opens in the background.
      previous=undefined
      cancelAnimationFrame(raf)
      if(!document.hidden&&scene&&!fade)raf=requestAnimationFrame(tick)
    }
    function preference(){if(motion.matches)finish()}
    function tick(now){
      if(done||document.hidden)return
      const dt=previous===undefined?0:now-previous
      previous=now
      elapsed+=dt/1000
      if(elapsed>=scene.duration){
        if(motion.matches)return finish()
        dialog.classList.add('revealing')
        fade=setTimeout(finish,540)
        return
      }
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
    import('./apparition.js').then(({apparition,runningTime})=>{
      if(done)return
      scene=apparition(canvas)
      scene.duration=runningTime
      clearTimeout(deadline)
      button.textContent='Replay prologue'
      visibility()
    }).catch(failed)
  }
  button.onclick=()=>play(false)
  if(!motion.matches&&!navigator.connection?.saveData)play(true)
}
