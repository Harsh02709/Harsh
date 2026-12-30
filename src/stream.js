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
    // A body without rings uses the current colour map as its spare
    // sampler. Do not keep a reference to a closed preview bitmap.
    if(u.bands&&!parts[i].hasRing)u.bands.value=next.tex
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

// Flight and orbit own separate WebGL contexts. Pass only decoded pixels and
// camera state across the boundary, never a texture owned by the old renderer.
// A cancelled navigation must not leave unclaimed bitmaps in memory.
export function closeMaps({day,companion,night}){
  for(const image of new Set([day,companion,night]))image?.close?.()
}

export function transferSlot(ttl=3500){
  let pending,timer
  function discard(){
    clearTimeout(timer)
    if(pending)closeMaps(pending.maps)
    pending=null
  }
  return {
    store(id,art,entry){
      discard()
      pending={id,art,...entry}
      timer=setTimeout(discard,ttl)
    },
    take(id,art){
      if(!pending)return
      if(pending.id!==id||pending.art!==art){discard();return}
      clearTimeout(timer)
      const result=pending
      pending=null
      return result
    },
    discard
  }
}

export const arriving=transferSlot()

// Approximate CPU RGBA planes plus GPU storage and its mip chain. This is
// a limit on retained *maps*, independent of the geometry and framebuffers.
export function mapBytes({day,companion,night,material}){
  const planes=1+Number(!!companion)+Number(!!night)+Number(!!material)
  return Math.ceil(day.width*day.height*planes*4*7/3)
}

// Models are in least-recently-viewed order. Preserve every active body
// even while two levels of detail are resident during a crossfade.
export function trimMaps(models,limit){
  let total=0
  for(const model of models.values())total+=model.bytes
  for(const [id,model] of models){
    if(total<=limit)break
    if(model.root.visible)continue
    total-=model.bytes
    models.delete(id);model.dispose()
  }
}
