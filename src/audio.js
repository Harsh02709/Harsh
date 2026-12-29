// Create audio only for the explorer. Retry blocked playback on a real gesture.
const tracks=new Map()
const volumes={orbit:.32,wind:.5,step:.32,portal:.18,jump:.54,entry:.63,periapsis:.7}
let enabled=false,blocked=false,scene='home',context,master,passage=false,last=0
function connect(name){
  const audio=new Audio((['jump','entry','periapsis'].includes(name)?'./cinema/':'./')+name+'.mp3')
  audio.loop=['orbit','wind','periapsis'].includes(name)
  const track={audio}
  audio.volume=volumes[name]
  if(context){
    const filter=context.createBiquadFilter(),gain=context.createGain(),pan=context.createStereoPanner()
    filter.type='lowpass';filter.frequency.value=16000
    gain.gain.value=volumes[name]
    context.createMediaElementSource(audio).connect(filter).connect(pan).connect(gain).connect(master)
    audio.volume=1
    Object.assign(track,{pan:pan.pan,volume:gain.gain,tone:filter.frequency})
  }
  tracks.set(name,track)
  return track
}
function ramp(param,value,s=.24){
  if(!param)return
  param.setTargetAtTime(value,context.currentTime,s)
}
function play(name){
  if(!enabled||document.hidden)return
  const track=tracks.get(name)??connect(name)
  if(!track.audio.loop)track.audio.currentTime=0
  if(['portal','entry','jump'].includes(name)){
    passage=true
    ramp(track.pan,name==='entry'?.48:-.58,.05)
    track.pan?.linearRampToValueAtTime(0,context.currentTime+1.6)
    mixPhase(scene)
  }
  if(!track.audio.loop||track.audio.paused)track.audio.play().catch(()=>{if(track.audio.loop)blocked=true})
}
export function toggle(on){
  enabled=on
  if(!on||document.hidden){
    tracks.forEach(({audio})=>audio.pause())
    return
  }
  if(!context&&window.AudioContext?.prototype.createStereoPanner){
    try{
      context=new AudioContext()
      master=context.createDynamicsCompressor()
      master.connect(context.destination)
    }catch{context=null}
  }
  blocked=false
  if(context&&context.state!=='running')context.resume().catch(()=>{blocked=true})
  play('orbit');play('periapsis');mixPhase(scene)
}
export function mixPhase(next){
  scene=next
  if(!enabled)return
  const ground=scene==='land',sailing=scene==='fly'||scene==='rings'
  const bed=tracks.get('orbit'),score=tracks.get('periapsis')
  ramp(score?.volume,passage?.29:ground?.46:sailing?.8:.65,.55)
  ramp(score?.tone,passage?780:ground?2100:sailing?14000:6200,.55)
  ramp(bed?.volume,ground?.09:.26)
  ramp(bed?.tone,ground?780:3200)
  ramp(bed?.pan,0)
  if(ground||scene==='rings'){
    play('wind')
    ramp(tracks.get('wind')?.volume,ground?.56:.21)
  }else tracks.get('wind')?.audio.pause()
}
export function motionAudio(bank,thrust){
  if(!enabled||passage||performance.now()-last<80)return
  last=performance.now()
  const bed=tracks.get('orbit')
  ramp(bed?.pan,Math.max(-1,Math.min(1,-bank*.74)))
  ramp(bed?.volume,.21+.29*thrust)
  ramp(bed?.tone,1300+8400*thrust)
  if(scene==='rings')ramp(tracks.get('wind')?.pan,bank*.65)
}
export function listenForSound(){
  const gestures=['pointerdown','pointerup','keydown','click']
  function unlock(e){
    if(document.hidden||e.target?.closest?.('.sound'))return
    if(!enabled||blocked||context&&context.state!=='running'||tracks.get('orbit')?.audio.paused)toggle(true)
    if(!blocked&&(!context||context.state==='running')&&!tracks.get('orbit')?.audio.paused)disarm()
  }
  function disarm(){for(const event of gestures)window.removeEventListener(event,unlock,{capture:true})}
  function arm(){for(const event of gestures)window.addEventListener(event,unlock,{capture:true,passive:true})}
  function visibility(){
    if(document.hidden){toggle(false);return}
    arm();toggle(true)
  }
  arm()
  if(!document.hidden)toggle(true)
  document.addEventListener('visibilitychange',visibility)
  return ()=>{disarm();document.removeEventListener('visibilitychange',visibility);toggle(false)}
}
export const cue=play
export function endPassage(){
  for(const name of ['jump','entry','portal'])tracks.get(name)?.audio.pause()
  if(passage){passage=false;mixPhase(scene)}
}
