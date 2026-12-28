// The same silver, teal and amber as the seven lanes of the opening planet.
const star=['#80f9eb','#83beff','#b5a0ff','#ffc782','#e3fffe']
const ink=['#818399','#bbc0ca','#9c9ca4','#fff0ce','#fffaf1']
const eye=['#ff4729','#ff6b41','#b02021','#ffad71','#ffe4ce']
const pollen=['#ffb46c','#ff805b','#ffa598','#ffc876','#fff6cc']
export function palette(node){
  if(node.closest('.novel,.piece[data-work="book"]'))return eye
  if(node.closest('.work-link'))return ink
  if(node.closest('#write,.piece[data-work="bloom"]'))return pollen
  return star
}

const {sin,cos,PI,min,max}=Math
const turn=PI*2

function glow(ctx,x,y,r,tint,alpha){
  const light=ctx.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,tint)
  light.addColorStop(.26,tint+'63')
  light.addColorStop(1,tint+'00')
  ctx.fillStyle=light
  ctx.globalAlpha=alpha
  ctx.fillRect(x-r,y-r,2*r,2*r)
}

function glint(ctx,x,y,r,tint,alpha){
  glow(ctx,x,y,r*2,tint,alpha*.65)
  ctx.fillStyle=tint
  ctx.globalAlpha=alpha
  ctx.beginPath()
  ctx.moveTo(x-r*1.7,y)
  ctx.lineTo(x-r*.13,y-r*.12)
  ctx.lineTo(x,y-r)
  ctx.lineTo(x+r*.13,y-r*.12)
  ctx.lineTo(x+r*1.7,y)
  ctx.lineTo(x+r*.13,y+r*.12)
  ctx.lineTo(x,y+r)
  ctx.lineTo(x-r*.13,y+r*.12)
  ctx.fill()
}

const life=426
// Android can deliver an entire flick in a couple of samples. Space the
// intermediate vertices by distance, but keep the tip on the newest sample.
export function extend(path,from,x,y,now){
  const dx=x-from.x,dy=y-from.y
  const length=Math.hypot(dx,dy)
  if(length<2)return from
  const start=Math.max(from.at,now-160)
  if(!path.length||from.at<now-life){
    path.length=0
    path.push({...from,at:start})
  }
  const count=Math.min(48,Math.ceil(length/8))
  for(let i=1;i<=count;i++){
    const t=i/count
    path.push({x:from.x+dx*t,y:from.y+dy*t,at:start+(now-start)*t,distance:from.distance+length*t})
  }
  if(path.length>72)path.splice(0,path.length-72)
  return path.at(-1)
}

// A short flick needs some separation between the strands even if the
// phone batches every sample into the same animation frame.
export function trail(ctx,path,now,colors){
  const head=path.at(-1)
  if(!head||now-head.at>=life){path.length=0;return}
  while(path.length>2&&(now-path[1].at>=life||head.distance-path[1].distance>400))path.shift()
  if(path.length<2)return
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  ctx.lineCap='round'
  for(let lane=0;lane<3;lane++){
    let x=path[0].x,y=path[0].y
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],c=path[i+1]||b
      const dx=c.x-a.x,dy=c.y-a.y
      const age=min(1,max(0,(now-b.at)/life,(head.distance-b.distance)/400))
      const phase=b.distance*.032+age*5+lane*turn/3
      const depth=.68+.32*cos(phase)
      const offset=sin(phase)*(1+age*23)/max(1,Math.hypot(dx,dy))
      const px=b.x-dy*offset,py=b.y+dx*offset
      ctx.lineWidth=(.64+1.76*depth)*(1-.53*age)
      ctx.globalAlpha=(1-age)**1.55*.97*depth
      ctx.strokeStyle=colors[lane===2?3:lane]
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.lineTo(px,py)
      ctx.stroke()
      ctx.fillStyle=colors[4]
      ctx.fillRect(px+sin(b.distance)*age*31,py+cos(b.distance*.3)*age*31,1.5,1.5)
      x=px;y=py
    }
  }
  const shine=1-max(0,now-head.at)/life
  glow(ctx,head.x,head.y,32,colors[0],.77*shine)
  glint(ctx,head.x,head.y,8,colors[4],shine)
  ctx.restore()
}

const fract=n=>n-Math.floor(n)
// The same depth, arc and starting position survive a reversal.
let points
function field(){
  return points??=Array.from({length:210},(_,j)=>({
    a:turn*fract(j*.618033989),b:fract(j*.38471+.54),c:fract(j*.732051+.27),d:fract(j*.12959+.82)
  }))
}

// Scroll distance advances the field. Faster, closer particles draw longer
// arcs around the two margins, leaving the reading column clear.
export function slipstream(ctx,width,height,shift,velocity){
  const speed=min(1,Math.abs(velocity)/1.3)
  const light=Math.sqrt(speed)
  const dots=field()
  const widthAt=min(width*.255,200)
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  ctx.lineCap='round'
  for(let i=0;i<dots.length;i++){
    const {a,b,c,d}=dots[i]
    const depth=.35+d*d*1.09
    const t=fract(b-shift*depth/height)
    const y=t*(height+100)-50
    const right=i%2===0
    const span=right?-widthAt:widthAt
    const angle=t*7.6+2.7*right+shift*.00063
    const arc=.39+.19*sin(angle)
    const x=(right?width:0)+span*(arc+(c-.5)*(.095+d*d*d*.92)+.054*sin(a+shift*.003))
    const reach=velocity*depth*(4+13*c*c)
    ctx.globalAlpha=light*(.17+d*.58)
    ctx.lineWidth=.5+depth*.71
    ctx.strokeStyle=star[i%5]
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+span*.19*(sin(angle+7.6*reach/(height+100))-sin(angle)),y+reach)
    ctx.stroke()
    if(i%31===0)glow(ctx,x,y,3+depth*4,star[0],.34*light)
  }
  ctx.restore()
}
