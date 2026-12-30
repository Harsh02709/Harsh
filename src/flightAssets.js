import {mapSize} from './stream.js'
import {worlds} from './worlds.js'
import {mapsFor,stamp} from './planet.js'

export function flightAssets(art,view,compact){
  const limited=!!navigator.connection?.saveData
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
      bitmaps.get(id)?.close?.();bitmaps.delete(id)
      if(bitmaps.size>=6){
        const key=bitmaps.keys().next().value
        bitmaps.get(key).close?.();bitmaps.delete(key)
      }
      bitmaps.set(id,tile)
    }
  }
  async function load(id,radius=200){
    if(disposed||pending.size>=2||pending.has(id)||view?.blending(id))return
    const current=view?.width(id)??0
    const size=view?mapSize(radius,current,limited,!!worker)
      :radius<140?384:radius<295?720:compact?896:1152
    if(current>=size||(bitmaps.get(id)?.width??0)>=size)return
    pending.add(id)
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
      view?.dispose?.()
    }
  }
}
