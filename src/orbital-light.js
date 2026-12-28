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

const {sin,cos,PI,pow,min,max}=Math
const turn=PI*2
const fract=n=>n-Math.floor(n)
// Reuse one stratified particle field, including when several taps overlap.
let points
function field(){
  return points??=Array.from({length:540},(_,j)=>({
    a:turn*fract(j*.618033989),b:fract(j*.38471+.54),c:fract(j*.732051+.27),d:fract(j*.12959+.82)
  }))
}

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

// A short impact, then a spreading wave packet. Only its central wake
// carries the orbit. Leave the last half-second for the surface to settle.
export function waterAt(hit,now){
  const t=max(0,now-hit.at)/(hit.compact?940:1460)
  if(t>=1)return
  const reach=(125+76*hit.strength)*(hit.compact?.52:1)
  const radius=3+reach*t*(1.54-.54*t)
  const amplitude=(.28+.72*hit.strength)*(1-t*t)**2*(hit.compact?.73:1)
  return {t,radius,amplitude}
}

// A dark trough under a narrow silvery crest. Opposite sides catch
// different light as each crest rolls out from the central depression.
function water(ctx,hit,pulse){
  const {radius:r,amplitude,t}=pulse
  const {colors}=hit
  const spread=3.4+.091*r
  const shine=amplitude*min(1,t*17)
  ctx.save()
  ctx.rotate(-.51+.21*sin(t*5))
  const key=ctx.createLinearGradient(0,-r,0,r)
  key.addColorStop(0,colors[4])
  key.addColorStop(.11,colors[0]+'ae')
  key.addColorStop(.36,colors[1]+'06')
  key.addColorStop(.76,colors[2]+'58')
  key.addColorStop(1,colors[4])
  for(let i=0;i<3;i++){
    const radius=r-i*spread*1.64
    if(radius<2)break
    const weight=shine*(1-i*.27)*min(1,radius/spread)
    const w=min(radius*.85,spread*(.98-.1*i))
    const body=ctx.createRadialGradient(0,0,radius-w,0,0,radius+w)
    body.addColorStop(0,'#03071800')
    body.addColorStop(.19,'#010412d3')
    body.addColorStop(.42,'#041021b0')
    body.addColorStop(.51,colors[1]+'32')
    body.addColorStop(.56,colors[0]+'70')
    body.addColorStop(.72,colors[1]+'15')
    body.addColorStop(1,colors[1]+'00')
    ctx.strokeStyle=body
    ctx.lineWidth=2*w
    ctx.globalAlpha=weight*.78
    ctx.beginPath()
    ctx.arc(0,0,radius,0,turn)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0,-.035*w,radius+.1*w,0,turn)
    ctx.strokeStyle=key
    ctx.lineWidth=.84+w*.054
    ctx.globalAlpha=weight*.94
    ctx.stroke()
    // The crest and the trailing slope reflect the light at different angles.
    // Short, moving highlights keep the wave readable over a black sky.
    const a=-1.64+.2*sin(8*t+i)
    ctx.lineCap='round'
    ctx.beginPath()
    ctx.arc(0,0,radius-.36*w,a-.37,a+.14)
    ctx.moveTo((radius+.27*w)*cos(a+PI-.23),(radius+.27*w)*sin(a+PI-.23))
    ctx.arc(0,0,radius+.27*w,a+PI-.23,a+PI+.43)
    ctx.strokeStyle=colors[4]
    ctx.globalAlpha=weight*.48
    ctx.lineWidth=.66
    ctx.stroke()
    ctx.rotate(.14)
  }
  ctx.restore()
}

// Project the original inclined disk around a dark, reflective dimple.
export function orbit(ctx,hit,now){
  const pulse=waterAt(hit,now)
  if(!pulse)return false
  const {x,y,strength:s,colors}=hit
  const t=min(1,pulse.t*1.56)
  const ease=1-pow(1-t,4)
  const fade=(.48+.52*s)*(1-t*t)**2
  const radius=(31+39*s)*(.14+.76*ease+.15*t)
  const core=(7+7*s)*(1-t*t)*(.4+.6*min(1,t*13))*(1+.18*sin(15*t))
  const tilt=.36+.23*sin(5*t+.4)
  ctx.save()
  ctx.translate(x,y)
  water(ctx,hit,pulse)
  if(t>=1){ctx.restore();return true}
  if(hit.compact)ctx.scale(.65,.65)
  ctx.rotate(-.58+.46*t)
  ctx.globalCompositeOperation='lighter'
  glow(ctx,0,0,core*2.8,colors[0],.54*fade)
  ctx.save()
  ctx.scale(1,tilt)
  glow(ctx,0,0,radius*1.17,colors[1],.25*fade)
  ctx.restore()

  const count=Math.round((48+s*272)*(hit.compact?.54:1))
  const dots=field()
  for(let side=0;side<2;side++){
    if(side===1){
      ctx.globalCompositeOperation='source-over'
      ctx.beginPath()
      ctx.arc(0,0,core,0,turn)
      const pool=ctx.createRadialGradient(-.2*core,-.32*core,0,0,0,core)
      pool.addColorStop(0,'#01030a')
      pool.addColorStop(.59,'#03071a')
      pool.addColorStop(.9,colors[1]+'52')
      pool.addColorStop(1,colors[4]+'aa')
      ctx.fillStyle=pool
      ctx.globalAlpha=fade*.92
      ctx.fill()
      ctx.globalCompositeOperation='lighter'
      ctx.lineWidth=1.25
      ctx.strokeStyle=colors[0]
      ctx.globalAlpha=fade*.68
      ctx.stroke()
      glint(ctx,-core*.61,-core*.79,2.8+4*s,colors[4],fade)
    }
    // Arcs share the same perspective as their grains.
    for(let lane=0;lane<3;lane++){
      const r=radius*(.5+lane*.204)
      ctx.strokeStyle=colors[lane===1?3:0]
      ctx.globalAlpha=(side?.41:.21)*fade
      ctx.lineWidth=lane===1?.78:.55
      ctx.beginPath()
      for(let k=0;k<=36;k++){
        const a=(side+k/36)*PI
        const d=r/(1+.25*sin(a)*r/radius)
        ctx.lineTo(d*cos(a),d*sin(a)*tilt)
      }
      ctx.stroke()
    }
    for(let i=0;i<count;i++){
      const {a,b,c,d}=dots[i]
      const lane=i%3,loose=i%5===1
      const span=loose?.36+1.24*c:.50+lane*.204
      const theta=a+(1.38*ease+t)/span
      const z=-sin(theta)
      if((z>=0)!==!!side)continue
      const r=span+(b-.5)*(.047+t*t)+t*t*.67*d
      const depth=1/(1-.25*z*r)
      const u=radius*cos(theta)*r*depth
      const v=radius*(-z*r*tilt+(d-.5)*(loose?.65:.045+.35*t*t))*depth
      const w=(.54+1.28*pow(b,4))*depth
      const tint=colors[b>.89?4:lane===1?3:i%3]
      const light=fade*(.31+.63*d)*(side?1:.72)
      if(i%61===3&&s>.35)glint(ctx,u,v,w*2.67,tint,light)
      else{
        ctx.fillStyle=tint
        ctx.globalAlpha=light
        ctx.fillRect(u-w/2,v-w/2,w,w)
      }
    }
  }
  ctx.restore()
  return true
}

// Three fine strands twist around the swipe path. Reuse the last projected
// endpoint so fast, unevenly spaced touch samples never separate the lines.
export function trail(ctx,path,now,s,colors){
  const life=138+288*s
  while(path.length&&now-path[0].at>life)path.shift()
  if(path.length<2)return
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  ctx.lineCap='round'
  for(let lane=0;lane<3;lane++){
    let x=path[0].x,y=path[0].y
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i]
      const dx=b.x-a.x,dy=b.y-a.y
      const age=max(0,now-b.at)/life
      const phase=b.distance*.032+age*5+lane*turn/3
      const depth=.68+.32*cos(phase)
      const offset=sin(phase)*(1+age*23)*s/max(1,Math.hypot(dx,dy))
      const px=b.x-dy*offset,py=b.y+dx*offset
      ctx.lineWidth=(.64+1.76*s*depth)*(1-.53*age)
      ctx.globalAlpha=(1-age)**1.55*(.17+.8*s)*depth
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
  const head=path.at(-1)
  const shine=(1-max(0,now-head.at)/life)*(.2+.8*s)
  glow(ctx,head.x,head.y,8+24*s,colors[0],.77*shine)
  if(s>.15)glint(ctx,head.x,head.y,4+4*s,colors[4],shine)
  ctx.restore()
}

// Scroll distance advances the field. Faster, closer particles draw longer
// arcs around the two margins, leaving the reading column clear.
export function slipstream(ctx,width,height,shift,velocity,s,colors){
  const speed=min(1,Math.abs(velocity)/1.3)
  const light=(.16+.84*s)*Math.sqrt(speed)
  const dots=field()
  const count=Math.round(38+172*s)
  const widthAt=min(width*.255,200)
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  ctx.lineCap='round'
  for(let i=0;i<count;i++){
    const {a,b,c,d}=dots[i]
    const depth=.35+d*d*1.09
    const t=fract(b-shift*depth/height)
    const y=t*(height+100)-50
    const right=i%2===0
    const span=right?-widthAt:widthAt
    const angle=t*7.6+2.7*right+shift*.00063
    const arc=.39+.19*sin(angle)
    const x=(right?width:0)+span*(arc+(c-.5)*(.095+pow(d,3)*.92)+.054*sin(a+shift*.003))
    const reach=velocity*depth*(4+13*c*c)
    ctx.globalAlpha=light*(.17+d*.58)
    ctx.lineWidth=.5+depth*.71
    ctx.strokeStyle=colors[i%5]
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(x+span*.19*(sin(angle+7.6*reach/(height+100))-sin(angle)),y+reach)
    ctx.stroke()
    if(i%31===0)glow(ctx,x,y,3+depth*4,colors[0],.34*light)
  }
  ctx.restore()
}
