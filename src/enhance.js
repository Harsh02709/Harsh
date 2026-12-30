// Start the optional homepage GPU layers only when the visitor is viewing
// the scene. Keep the vector inscription and the Blender still for readers
// with reduced motion, data saving, or a software-only graphics driver.
export function enhance(node,delay,run){
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  if(motion.matches||navigator.connection?.saveData)return ()=>{}
  const visible=()=>!document.hidden&&!document.querySelector('dialog[open]')&&node.getBoundingClientRect().bottom>0
  let timer,finished=false
  function start(interactive){
    if(finished||!visible()||motion.matches)return
    const ctx=node.getContext('webgl2',{alpha:true,antialias:true,failIfMajorPerformanceCaveat:!interactive})
    if(!ctx)return
    dispose()
    run()
  }
  function engage(e){
    if(e.target.closest('button:not(.moth),a,input,dialog'))return
    if(e.type==='pointermove'&&e.pointerType==='touch')return
    start(true)
  }
  function dispose(){
    finished=true;clearTimeout(timer)
    window.removeEventListener('pointermove',engage)
    window.removeEventListener('pointerdown',engage)
  }
  window.addEventListener('pointermove',engage,{passive:true})
  window.addEventListener('pointerdown',engage,{passive:true})
  // On a touch screen the still and vector artwork stay in place until
  // the visitor touches the scene. Reading projects never needs the GPU.
  if(matchMedia('(any-hover: hover)').matches)timer=setTimeout(()=>start(false),delay)
  return dispose
}
