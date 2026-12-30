import React,{useRef,useEffect} from 'react'
import {rng} from './worlds'
import {landform,landscapeURL} from './ecology'

function Vista({world}){
 const ref=useRef(),image=useRef()
 const name=landform(world)
 const origin=.69+.15*rng(world.seed)()
 useEffect(()=>{
   const canvas=ref.current,still=matchMedia('(prefers-reduced-motion: reduce)')
   const base=image.current
   let dispose,alive=true
   async function start(){
     if(still.matches||!canvas.getContext('webgl2',{alpha:true}))return
     const depth=new Image()
     depth.src='./surfaces/'+name+'-z.webp'
     const [{relief}]=await Promise.all([import('./relief.js'),base.decode(),depth.decode()])
     if(alive)dispose=relief(canvas,base,depth,name,origin,still)
   }
   start().catch(()=>{canvas.hidden=true})
   return ()=>{alive=false;dispose?.()}
 },[name,origin])
 return <div className="landscape vista">
   <img ref={image} style={{objectPosition:origin*100+'% 50%'}} src={landscapeURL(world,'vista')} alt=""/>
   <canvas aria-hidden="true" ref={ref}/>
 </div>
}
function Overlook({world,view,light}){
 const ref=useRef()
 useEffect(()=>{
   let live=true,dispose
   const canvas=ref.current
   import('./overlook.js').then(({overlook})=>{
     if(live)dispose=overlook(canvas,world,view==='eclipse',light)
   }).catch(()=>{canvas.style.opacity='0'})
   return ()=>{live=false;dispose?.()}
 },[world,view,light])
 return <div className="landscape overlook" aria-hidden="true">
   <img alt="" src={landscapeURL(world,view)}/>
   <canvas ref={ref}/>
 </div>
}
export function Landscape({world,view,light}){
 if(view==='vista')return <Vista key={world.id} world={world}/>
 return <Overlook key={view} view={view} world={world} light={light}/>
}
