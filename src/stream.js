// Size is map width. A visible hemisphere spans only half the longitude.
// Request upgrades against the CSS footprint even after a resolution drop.
export function mapSize(radius,current,limited=false,worker=true){
  if(!current)return 512
  if(limited||radius<88)return 512
  if(radius<207||!worker)return 1024
  return 2048
}

// Promote a complete material set on one frame. All samplers, including the
// detached moon, share one interpolation factor. No second geometry pass.
export function blendMaps(parts,next,start,duration=420){
  for(const [i,part] of parts.entries()){
    const u=part.uniforms
    u.previousDay.value=u.dayMap.value
    u.previousDetail.value=u.materialMap.value
    u.previousNight.value=u.lightMap.value
    u.dayMap.value=i?next.other:next.tex
    u.materialMap.value=next.detail??next.tex
    u.lightMap.value=next.lights
    u.mixLevel.value=0
  }
  return now=>{
    const t=duration?Math.max(0,Math.min(1,(now-start)/duration)):1
    for(const {uniforms:u} of parts){
      u.mixLevel.value=t*t*(3-2*t)
      if(t===1){
        u.previousDay.value=u.dayMap.value
        u.previousDetail.value=u.materialMap.value
        u.previousNight.value=u.lightMap.value
      }
    }
    return t===1
  }
}
