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
  // Round the start of each long chord in the incoming direction.
  // Clamp its handle to avoid loops on a sudden change of direction.
  const prev=path[path.length-2]||from
  const vx=from.x-prev.x,vy=from.y-prev.y
  const reach=min(28,length*.48)
  const handle=reach/max(1,Math.hypot(vx,vy))
  const forward=vx*dx+vy*dy>0
  const bendX=forward?vx*handle-dx*reach/length:0
  const bendY=forward?vy*handle-dy*reach/length:0
  const count=Math.min(48,Math.ceil(length/8))
  for(let i=1;i<=count;i++){
    const t=i/count
    const curve=t*(1-t)**2
    path.push({x:from.x+dx*t+bendX*curve,y:from.y+dy*t+bendY*curve,
      at:start+(now-start)*t,distance:from.distance+length*t})
  }
  if(path.length>72)path.splice(0,path.length-72)
  return path.at(-1)
}

// Each scene starts the spectrum at a different colour. The sparks and
// filaments then travel through the same spectrum, even on the graphite cards.
const spectrum=['#51ffe0','#51cdff','#9093ff','#cd80ff','#ff75aa','#ffac58','#ffe58e','#56ffd5']
const inks=[star,ink,eye,pollen]
const phases=[0,1,4,5]
const gradient=spectrum.flatMap((a,i)=>{
  const b=spectrum[(i+1)%spectrum.length]
  return Array.from({length:32},(_,step)=>{
    let code='#'
    for(let c=1;c<7;c+=2){
      const start=parseInt(a.slice(c,c+2),16),end=parseInt(b.slice(c,c+2),16)
      code+=Math.round(start+(end-start)*step/32).toString(16).padStart(2,'0')
    }
    return code
  })
})

// One geometry pass per frame, shared by all three strands. The two
// remaining sine/cosine pairs are 120 degree rotations of the first.
const curl=new Float32Array(72*6)
const cosLane=[1,-.5,-.5],sinLane=[0,Math.sqrt(.75),-Math.sqrt(.75)]

// Work in arc length so we keep the curl through a fast or batched swipe.
// The newest point is always exact. Only the fading tail is smoothed.
export function trail(ctx,path,now,colors){
  const head=path.at(-1)
  if(!head||now-head.at>=life){path.length=0;return}
  while(path.length>2&&(now-path[1].at>=life||head.distance-path[1].distance>400))path.shift()
  if(path.length<2)return
  const shine=1-max(0,now-head.at)/life
  const origin=(phases[inks.indexOf(colors)]??0)*32
  const hue=origin+head.distance*.36+max(0,now-head.at)*.064
  const tail=path[0]
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],c=path[i+1]||b
    const dx=c.x-a.x,dy=c.y-a.y
    const behind=head.distance-b.distance
    const age=min(1,max(0,(now-b.at)/life,behind/400))
    const phase=b.distance*.034-age*2.4
    const spread=(1-Math.exp(-behind/38))*(9+age*10)/max(1,Math.sqrt(dx*dx+dy*dy))
    const k=i*6
    curl[k]=dy*spread
    curl[k+1]=dx*spread
    curl[k+2]=sin(phase)
    curl[k+3]=cos(phase)
    curl[k+4]=age
    curl[k+5]=behind
  }
  ctx.save()
  ctx.lineCap='round'
  ctx.lineJoin='round'
  for(let lane=0;lane<3;lane++){
    let x=tail.x,y=tail.y,px=x,py=y
    const s=sinLane[lane],c=cosLane[lane]
    ctx.beginPath()
    ctx.moveTo(x,y)
    for(let i=1;i<path.length;i++){
      const b=path[i],k=i*6
      const offset=curl[k+2]*c+curl[k+3]*s
      const u=b.x-curl[k]*offset,v=b.y+curl[k+1]*offset
      x=b===head?u:(px+u)*.5
      y=b===head?v:(py+v)*.5
      ctx.quadraticCurveTo(px,py,x,y)
      px=u;py=v
      // A single curved stroke covers several samples. Avoid hundreds of
      // separate draw calls and bright joins at every interpolated vertex.
      if(i%5&&b!==head)continue
      const age=curl[k+4],behind=curl[k+5]
      const depth=.76+.24*(curl[k+3]*c-curl[k+2]*s)
      const light=(1-age)**1.23*depth
      const tint=gradient[Math.floor(hue+lane*79-behind*.45)&255]
      ctx.strokeStyle=tint
      ctx.lineWidth=(1+1.12*depth)*(1-.48*age)
      ctx.globalAlpha=light
      ctx.stroke()
      ctx.fillStyle=tint
      ctx.fillRect(px+sin(b.distance)*age*33,py+cos(b.distance*.3)*age*33,1.7,1.7)
      if(b!==head){
        ctx.beginPath()
        ctx.moveTo(x,y)
      }
    }
  }
  // Only the small halo needs additive blending.
  ctx.globalCompositeOperation='lighter'
  glow(ctx,head.x,head.y,32,gradient[Math.floor(hue)&255],.88*shine)
  glint(ctx,head.x,head.y,7,colors[4],shine)
  ctx.restore()
}

const fract=n=>n-Math.floor(n)
// The same depth, arc and starting position survive a reversal.
let bands
function field(){
  if(bands)return bands
  // Sort once, keeping all 210 stars but submitting only 25 strokes.
  bands=Array.from({length:25},(_,j)=>({color:star[j%5],depth:(Math.floor(j/5)+.5)/5,dots:[]}))
  for(let i=0;i<210;i++){
    const d=fract(i*.12959+.82)
    bands[Math.floor(d*5)*5+i%5].dots.push({
      a:turn*fract(i*.618033989),b:fract(i*.38471+.54),c:fract(i*.732051+.27),
      depth:.35+d*d*1.09,spread:.095+d*d*d*.92,right:i%2===0,flare:i%31===0
    })
  }
  return bands
}

// Scroll distance advances the field. Faster, closer particles draw longer
// arcs around the two margins, leaving the reading column clear.
export function slipstream(ctx,width,height,shift,velocity){
  const light=Math.sqrt(min(1,Math.abs(velocity)/1.3))
  const widthAt=min(width*.255,200)
  ctx.save()
  ctx.lineCap='round'
  for(const band of field()){
    ctx.beginPath()
    for(const {a,b,c,depth,spread,right,flare} of band.dots){
      const t=fract(b-shift*depth/height)
      const y=t*(height+100)-50
      const span=right?-widthAt:widthAt
      const angle=t*7.6+2.7*right+shift*.00063
      const bend=sin(angle)
      const arc=.39+.19*bend
      const x=(right?width:0)+span*(arc+(c-.5)*spread+.054*sin(a+shift*.003))
      const reach=velocity*depth*(4+13*c*c)
      ctx.moveTo(x,y)
      ctx.lineTo(x+span*.19*(sin(angle+7.6*reach/(height+100))-bend),y+reach)
      if(flare)glow(ctx,x,y,3+depth*4,star[0],.34*light)
    }
    ctx.globalAlpha=light*(.17+band.depth*.58)
    ctx.lineWidth=.5+(.35+band.depth*band.depth*1.09)*.71
    ctx.strokeStyle=band.color
    ctx.stroke()
  }
  ctx.restore()
}
