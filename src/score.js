// A gesture starts the soundtrack from the first beat. Once playing, the
// media clock drives every cut, even for a slow frame or a rate change.
// If the asset or playback fails, continue silently from the same frame.
export function score(toggle){
  const label=toggle.querySelector('span')
  let track,lastTime=0,stall=0
  function stop(){
    if(!track)return
    const old=track
    track=undefined
    old.onerror=null
    old.pause()
    old.removeAttribute('src')
    old.load()
  }
  function unavailable(audio){
    if(audio!==track)return
    stop()
    label.textContent='Sound unavailable'
    toggle.disabled=true
  }
  function start(){
    const audio=track
    if(audio.ended)return
    audio.play().catch(()=>{if(!document.hidden)unavailable(audio)})
  }
  toggle.onclick=()=>{
    if(track){
      track.muted=!track.muted
      label.textContent=track.muted?'Unmute':'Mute'
      return
    }
    const audio=new Audio('./films/absence.mp3')
    track=audio
    label.textContent='Mute'
    audio.onerror=()=>unavailable(audio)
    start()
  }
  function visibility(){
    if(track){
      if(document.hidden)track.pause()
      else start()
    }
  }
  function clock(silentTime,dt){
    if(!track||track.ended)return silentTime
    const now=track.currentTime
    stall=now===lastTime?stall+dt:0
    lastTime=now
    if(stall>1450){
      unavailable(track)
      return silentTime
    }
    return now
  }
  return {clock,stop,visibility}
}
