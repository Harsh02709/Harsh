import React,{useRef,useEffect} from 'react'
import {rng} from './worlds'
import {landform,landscapeURL} from './ecology'

// A layered 2D cut-paper landscape. Illustration only, including the gas giants.
export function landscape(canvas,world,art){
 const c=canvas.getContext('2d'),w=canvas.width=1600,h=canvas.height=960
 const {seed,biome}=world,r=rng(seed)
 const air=art?'#f46868':world.sky
 const fill=(v)=>{c.fillStyle=v;c.fill()}
 const rect=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b)}
 const path=(pts,col)=>{c.beginPath();for(const p of pts)c.lineTo(...p);c.closePath();fill(col)}
 const dot=(x,y,rad,col)=>{c.beginPath();c.arc(x,y,rad,0,Math.PI*2);fill(col)}
 const sky=c.createLinearGradient(0,0,0,740)
 ;['#060b1b',art?'#281632':world.low,air,world.mid].forEach((col,j)=>sky.addColorStop(j/3,col))
 rect(0,0,w,h,sky)
 for(let i=0;i<860;i++){
   let x=r()*w,y=r()*h*.51
   dot(x,y,r()**3*1.75+.35,'#fffbeab5')
 }
 let x=940+390*r(),y=216+102*r(),radius=84+r()*100
 const halo=c.createRadialGradient(x,y,0,x,y,radius*2.45)
 halo.addColorStop(0,'#ffebbcce');halo.addColorStop(1,'#ffe6b100')
 dot(x,y,2.45*radius,halo);dot(x,y,radius,art?'#220f29':'#ffedc4')
 if(art){c.lineWidth=4;c.strokeStyle='#ff9a67';c.stroke()}
 if(biome==='rings'||biome==='crystal'){
   for(let j=0;j<6;j++){
     c.beginPath();c.ellipse(x,y,radius*(1.55+j*.09),radius*(.35+j*.025),-.46,0,Math.PI*2)
     c.lineWidth=3+5*r();c.strokeStyle='#ffe5bb99';c.stroke()
   }
 }
 for(let j=0;j<28;j++){
   const x=r()*w,y=140+r()*340
   for(let i=0;i<7;i++)rect(x+r()*260-200,y+r()*29,20+r()*160,2+10*r(),'#ffe4e919')
 }
 function ridge(layer,color){
   let pts=[],base=446+63*layer
   const scale=biome==='dunes'?41:biome==='canyon'?92:biome==='storm'?20:79
   let phase=r()*9
   for(let x=-40;x<w+55;x+=10){
     let y=base+scale*(.57*Math.sin(x*.009+phase)+.32*Math.sin(x*.026+phase)+.53*Math.sin(x*.003+phase))
     if(!['dunes','sea','rings','storm'].includes(biome))y-=r()*(layer<3?19:9)
     if(biome==='canyon')y=Math.round(y/52)*52
     pts.push([x,y])
   }
   path([...pts,[w,960],[0,960]],color)
   for(let [x,y] of pts){
     if(['ice','crystal'].includes(biome)){
       if(r()>.74){
         const a=r()*96+30
         path([[x-35,y+40],[x-23,y-a*.77],[x+11,y-a],[x+21,y+40]],color)
         path([[x-35,y+40],[x-23,y-a*.77],[x+11,y-a],[x-8,y+38]],'#e8fbff31')
       }
     }else if(biome==='forest'&&layer>1){
       const a=(.5+r())*(layer*18)
       for(let j=0;j<4;j++){
         const k=y-a+j*.24*a,d=(j+2)*a*.049
         path([[x,k],[x-d,k+a*.53],[x+d,k+a*.53]],color)
       }
     }else if(biome==='city'||biome==='storm'){
       const a=24+r()**3*layer*58
       rect(x,y-a,23,a+21,color);rect(x+3,y-a-8,5,9,color)
       for(let j=6;j<a;j+=7)if(r()>.57)rect(x+6,y-a+j,8,2,'#fbb77080')
     }else if(biome==='canyon'&&r()>.95)rect(x,y-r()*132,42,154,color)
   }
 }
 ridge(0,art?'#6c3b54':world.mid);ridge(1,art?'#4d2c49':world.low)
 ridge(2,'#28304b');ridge(3,'#141e32')
 const water=biome==='sea'||biome==='forest'||biome==='lava'||biome==='rings'
 if(water){
   const color=biome==='lava'?'#e84723':'#223346'
   rect(0,633,w,220,color)
   for(let i=0;i<1200;i++){
     let q=r()*w
     rect(q,634+r()*180,4+r()*49,r()*3,Math.abs(q-x)<r()*220?'#ffdbad6a':'#ffffff15')
   }
 }else{
   ridge(4,'#111625')
   for(let i=0;i<76;i++){
     c.beginPath();c.ellipse(r()*w,700+r()*110,10+r()*75,5+r()*10,0,0,Math.PI*2);fill('#080e1b77')
   }
 }
 const land=[[0,730],[448,800],[863,783],[1030,734],[1270,714],[w,715],[w,h],[0,h]]
 path(land,'#090f1b')
 path([[862,782],[1030,728],[1271,704],[1600,709],[1600,728],[1150,735]],air+'90')
 for(let j=0;j<360;j++){
   const x=r()*w,y=806+r()*164,b=5+r()*47
   path([[x,y],[x+b*.52,y-b*.38],[x+b,y],[x+.3*b,y+.1*b]],'#1b243660')
 }
 for(let j=0;j<30;j++)dot(950+650*r(),y+r()*480,r()*2.6,'#ffdc8ba1')
}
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
export function Landscape({world,art,view}){
 const ref=useRef()
 useEffect(()=>{if(art)landscape(ref.current,world,art)},[world,art])
 if(view==='vista')return <Vista key={world.id} world={world}/>
 if(!art){
   if(world.id===2)return <img alt="" className="landscape" src="./ridge.webp"/>
   // The landing is a 2D stage. Palette, crop and sky vary by world seed.
   const r=rng(world.seed)
   return <div className="landscape terrain" style={{'--tint':world.sky,'--shift':(46+r()*42)+'%','--scale':1+.132*r(),'--tone':(r()*22-11)+'deg'}}>
     <img alt="" src={world.landing==='basalt'?'./basalt.webp':'./landings/'+world.landing+'.webp'}/>
     {world.landing==='basalt'&&<div className="distant-sky" style={{backgroundPosition:(r()*100)+'% '+(r()*60+20)+'%'}}/>}
   </div>
 }
 return <canvas ref={ref} className="landscape" aria-hidden="true"/>
}


