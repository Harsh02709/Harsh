// Render close-up material maps off the animation thread. Keep only ImageBitmaps
// on the main thread. Older browsers keep the same code path there instead.
import {configureAtlas,mapsFor,stamp} from './planet.js'
import {initEngine,worlds} from './worlds.js'

let configured
self.onmessage=async({data:{id,art,hardware,size,base}})=>{
  try{
    if(!configured){
      configureAtlas(()=>new OffscreenCanvas(1,1),async file=>{
        try{return await createImageBitmap(await (await fetch(new URL(file,base))).blob())}
        catch{return null}
      })
      configured=fetch(new URL('sky.wasm',base)).then(response=>response.arrayBuffer()).then(bytes=>initEngine(bytes)).catch(()=>null)
    }
    await configured
    if(hardware){
      const maps=await mapsFor(worlds[id],size,art,false,true)
      // Three uploads a CanvasTexture with flipY, which ImageBitmap ignores.
      const bitmap=c=>createImageBitmap(c,{imageOrientation:'flipY'})
      const day=await bitmap(maps.day),night=maps.night?await bitmap(maps.night):null
      const companion=maps.companion?await bitmap(maps.companion):null
      self.postMessage({id,day,night,companion,material:maps.material,profile:maps.profile},[day,night,companion,maps.material?.buffer].filter(Boolean))
    }else{
      const tile=(await stamp(worlds[id],art,size)).transferToImageBitmap()
      self.postMessage({id,tile},[tile])
    }
  }catch{self.postMessage({id,failed:true})}
}
