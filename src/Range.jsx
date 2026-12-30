import React,{useEffect,useRef} from 'react'
import {initEngine,rng} from './worlds'
import {heights,ridge} from './field'

export function Range({world,site}){
 const ref=useRef()
 useEffect(()=>{
   let disposed=false,observer
   const canvas=ref.current,ctx=canvas.getContext('2d')
   initEngine().catch(()=>null).then(()=>{
     if(disposed)return
     const map=heights(world)
     function draw(){
       const r=rng(world.seed+75)
       const scale=Math.min(1.3,devicePixelRatio,1680/Math.max(1,canvas.clientWidth))
       const w=canvas.width=Math.ceil(canvas.clientWidth*scale),h=canvas.height=Math.ceil(canvas.clientHeight*scale)
       if(!w||!h)return
       const horizon=ridge(ctx,w,h,world,site,map)
       if(site.flora||world.landing==='crystal'){
         // Seeded silhouettes at the crest are denser in valleys.
         for(let n=0;n<w*.34;n++){
           const x=Math.floor(w*r()),y=horizon[x],size=(.008+.055*r()**3)*h
           if(y<h*.81||x>w*.65&&x<w*.81)continue
           ctx.save();ctx.translate(x,y+3);ctx.rotate(.25*(r()-.5))
           ctx.fillStyle=site.flora?'#0b1819':'#1d344a'
           ctx.beginPath();ctx.moveTo(-size*.18,1);ctx.lineTo(0,-size);ctx.lineTo(size*.16,1);ctx.fill()
           if(site.flora)for(let j=0;j<5;j++){
             ctx.beginPath();ctx.ellipse((r()-.5)*size*.35,-size*(.45+.12*j),size*.18,size*.13,r(),0,7);ctx.fill()
           }
           else{ctx.fillStyle='#86b5d449';ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.16,0);ctx.lineTo(size*.04,0);ctx.fill()}
           ctx.restore()
         }
       }
     }
     observer=new ResizeObserver(draw);observer.observe(canvas);draw()
   })
   return()=>{disposed=true;observer?.disconnect()}
 },[world,site])
 return <canvas ref={ref} className="range" aria-hidden="true"/>
}
