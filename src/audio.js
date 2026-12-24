const tracks={}
const volumes={orbit:.64,wind:.74,step:.32,portal:.18,jump:.54,entry:.63}
let enabled=false
function play(name) {
  if(!enabled||document.hidden)return
  const a=tracks[name]??(tracks[name]=new Audio((['jump','entry'].includes(name)?'./cinema/':'./')+name+'.mp3'))
  a.volume=volumes[name]
  a.loop=['orbit','wind'].includes(name)
  if(!a.loop)a.currentTime=0
  a.play().catch(()=>{})
}
let landed=false
export function toggle(enabledNow){
  enabled=enabledNow
  if(enabled){play('orbit');if(landed)play('wind')}
  else Object.values(tracks).forEach(a=>a.pause())
}
export function surface(active){
  landed=active
  if(active)play('wind')
  else tracks.wind?.pause()
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)Object.values(tracks).forEach(a=>a.pause())
  else if(enabled)toggle(true)
})
export const cue=play

export function endPassage(){
  for(const name of ['jump','entry','portal'])tracks[name]?.pause()
}
