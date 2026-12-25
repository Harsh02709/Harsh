import {worlds} from './worlds.js'
import {mapsFor,stamp} from './planet.js'

export function flightAssets(art,view,compact){
  const bitmaps=new Map(),pending=new Set()
  let worker,disposed=false
  const canWork=typeof OffscreenCanvas!=='undefined'&&typeof Worker!=='undefined'&&typeof createImageBitmap!=='undefined'
  if(canWork)try{
    worker=new Worker(new URL('./flight.worker.js',import.meta.url),{type:'module'})
    worker.onmessage=({data})=>{
      if(data.failed){fallback();return}
      accept(data)
    }
    worker.onerror=fallback
  }catch{worker=null}
  function fallback(){
    worker?.terminate();worker=null
    pending.clear()
  }
  function accept({id,tile,...maps}){
    pending.delete(id)
    if(disposed){tile?.close?.();maps.day?.close?.();maps.night?.close?.();maps.companion?.close?.();return}
    if(view)view.add(worlds[id],maps)
    else{
      if(bitmaps.size>=8){
        const key=bitmaps.keys().next().value
        bitmaps.get(key).close?.();bitmaps.delete(key)
      }
      bitmaps.set(id,tile)
    }
  }
  async function load(id){
    if(disposed||pending.size>=2||pending.has(id)||bitmaps.has(id)||view?.has(id))return
    pending.add(id)
    const size=view?(id<8&&!compact?2048:1024):(compact?576:864)
    if(worker){
      worker.postMessage({id,art,size,hardware:!!view,base:document.baseURI})
      return
    }
    try{
      if(view)accept({id,...await mapsFor(worlds[id],size,art,false,true)})
      else accept({id,tile:await stamp(worlds[id],art,size)})
    }catch{pending.delete(id)}
  }
  return {
    load,
    tile(id){
      const t=bitmaps.get(id)
      if(t){bitmaps.delete(id);bitmaps.set(id,t)}
      return t
    },
    dispose(){
      disposed=true;worker?.terminate()
      bitmaps.forEach(t=>t.close?.());bitmaps.clear()
      view?.dispose()
    }
  }
}
