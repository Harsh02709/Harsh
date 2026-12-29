import {assemble} from './watch-grains.js'

// Typeset the fragments once, then project them around the escapement.
// This canvas never receives input or samples a pixel of the homepage.
const tau=Math.PI*2
export function dust(loader,signal){
  const chain=loader.querySelector('.chain')
  for(let i=0;i<32;i++){
    const link=document.createElement('i')
    link.style.bottom='calc(var(--size)*'+(i*.033-.012)+')'
    chain.append(link)
  }
  const canvas=loader.querySelector('.cinders')
  const ctx=canvas.getContext('2d')
  if(!ctx)return
  const atlas=document.createElement('canvas')
  const glyphs='0:.+1*7:|✧'
  const palette=['#edf4ff','#a2bdce','#ecc78d','#080b10']
  atlas.width=20*glyphs.length
  atlas.height=20*palette.length
  const pen=atlas.getContext('2d')
  if(!pen)return
  pen.font='bold 17px monospace'
  pen.textAlign='center'
  palette.forEach((color,row)=>{
    pen.fillStyle=color
    for(let j=0;j<glyphs.length;j++)pen.fillText(glyphs[j],10+j*20,row*20+15)
  })
  let seed=2709
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pieces=Array.from({length:1720},(_,i)=>({
    a:random()*tau,r:random(),z:random(),size:random()**4,
    hue:i%7===1?2:i%3===0?3:i%2,glyph:i%glyphs.length
  }))
  let w,h,r,count,last=-100
  function resize(){
    w=loader.clientWidth;h=loader.clientHeight
    r=loader.querySelector('.timepiece').offsetWidth*.47
    if(!w||!h)return
    const ratio=Math.min(1.5,devicePixelRatio||1,Math.sqrt(680000/(w*h)))
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,canvas.width/2,canvas.height*.48)
    count=w<620?1050:pieces.length
  }
  resize()
  addEventListener('resize',resize,{signal})
  const face=assemble(loader,atlas,random,signal)
  function draw(now,ms,release){
    if(ms-last<30||!r)return
    last=ms
    face?.draw(now)
    const t=ms*.001
    ctx.clearRect(-w*.5,-h*.49,w,h)
    for(let i=0;i<count;i++){
      const p=pieces[i]
      const drift=i%4===0
      const wind=Math.max(0,1-t/(.9+1.82*p.z))
      const a=p.a+t*(.15+p.r*.22)+wind*wind*3.7
      const radius=r*(1.025+.26*p.r*p.r+wind*(.47+p.r*1.65)+
        (drift?p.r*1.94:0)+release*release*(1.5+p.r))
      const depth=Math.sin(a)
      const x=radius*Math.cos(a)
      const y=radius*depth*(1-.72*wind)-x*wind*.51
      const s=(1.57+p.size*9.8)*(1+.5*wind)*(drift?1.24:1)
      if(Math.abs(x)>w*.5+s||Math.abs(y)>h*.55+s)continue
      ctx.globalAlpha=(.47+.33*p.z+.2*Math.sin(a*7+t*2))*(drift?.62:1)
      if(s<3){
        ctx.fillStyle=palette[p.hue]
        ctx.fillRect(x,y,1,1)
      }else ctx.drawImage(atlas,20*p.glyph,20*p.hue,20,20,x,y,s,s)
    }
  }
  return {draw,ready:face?.ready}
}
