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

const {sin,cos,PI,max}=Math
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

// Three fine strands twist around the swipe path. Reuse the last projected
// endpoint so fast, unevenly spaced touch samples never separate the lines.
export function trail(ctx,path,now,colors){
  const life=426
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
  const head=path.at(-1)
  const shine=1-max(0,now-head.at)/life
  glow(ctx,head.x,head.y,32,colors[0],.77*shine)
  glint(ctx,head.x,head.y,8,colors[4],shine)
  ctx.restore()
}
