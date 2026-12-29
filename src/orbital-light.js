// A stroke stores input knots, not pixels. The same short history works for a
// pencil, a finger moving in a loop and a browser that batches long flicks.
const duration=500, reach=640, limit=96
export const edgeThreshold=.88 // CSS pixels per millisecond
const tau=2*Math.PI
const spectrum=['#53ffe2','#55d7ff','#979aff','#d994ff','#ff89ae','#ffb568','#ffe098','#76ffcf']
const hues=spectrum.flatMap((from,i)=>{
  const to=spectrum[(i+1)%spectrum.length]
  return Array.from({length:32},(_,k)=>{
    const rgb=[1,3,5].map(at=>{
      const a=parseInt(from.slice(at,at+2),16),b=parseInt(to.slice(at,at+2),16)
      return Math.round(a+(b-a)*k/32)
    })
    return 'rgb('+rgb.join(',')+')'
  })
})

export function ribbon(target,x,y,at){
  const hue=target.closest('.novel,.piece[data-work="book"]')?128:
    target.closest('#write,.piece[data-work="bloom"]')?160:target.closest('.work-link')?32:0
  return {hue,knots:[{x,y,at,s:0}]}
}

export function sample(line,x,y,at){
  const p=line.knots,last=p.at(-1)
  // Touch, pointer and the last coalesced event often report the same tip.
  if((x===last.x&&y===last.y)||!Number.isFinite(x)||!Number.isFinite(y))return false
  let length=Math.hypot(x-last.x,y-last.y)
  if(length<(p.length===1?2:.6))return false
  if(at-last.at>=duration){
    // Start again at the resting finger, without bringing back its old tail.
    p.length=0
    line.cursor=null
    p.push({...last,at:at-16})
  }
  // Keep the latest tip exact, even during subpixel movement. Keep enough
  // space between interior knots for a stable tangent at high sample rates.
  const prev=p[p.length-2]
  if(prev&&last.s-prev.s<6){
    const chord=Math.hypot(x-prev.x,y-prev.y)
    if(chord>=.6){length=chord;p.pop()}
  }
  const s=p.at(-1).s+length
  p.push({x,y,at,s})
  while(p.length>limit||p.length>2&&(at-p[1].at>duration||s-p[1].s>reach))p.shift()
  return true
}

// Android can deliver several turns together after a silent stretch. Reveal
// that distance along the recorded curve, without cutting across the loop.
// Ordinary samples stay direct. A burst has at most 48 ms of travel left.
function playhead(line,now){
  const end=line.knots.at(-1).s
  const c=line.cursor
  if(!c){
    line.cursor={s:end,target:end,frame:now,changed:now,rate:0}
    return end
  }
  const held=c.frame>c.changed
  const dt=Math.min(20,Math.max(1,now-c.frame))
  c.frame=now
  if(c.target!==end){
    const gap=now-c.changed
    const distance=end-c.s
    // A phone painting continuously at 20–30 Hz is not a series of
    // stalls. Only bridge an isolated pause, never chase the finger.
    const burst=(held&&gap>=45&&distance>16)||(gap<24&&distance>96&&c.rate===0)
    const span=burst?Math.min(48,Math.max(28,gap*.6,distance*.33)):0
    const remaining=c.target-c.s
    if(remaining>0&&c.rate&&gap<30){
      // A release arriving during catch-up should not skip the last bend.
      c.rate=Math.max(c.rate,distance/42)
    }else c.rate=span?distance/span:0
    c.changed=now
    c.target=end
  }
  c.s=c.rate?Math.min(end,c.s+c.rate*dt):end
  if(c.s===end)c.rate=0
  // Discard anything outside the short visible history on very long flicks.
  c.s=Math.max(c.s,end-reach,line.knots[0].s)
  return c.s
}

// Cubic Hermite arcs with bisected tangents. Handles use the local chord,
// so a long interval cannot throw a short turn off course. A reversal
// naturally reduces the tangent to zero. All three colours share the fit.
const maxSteps=limit+Math.ceil(reach/10)+1
const xs=new Float32Array(maxSteps),ys=new Float32Array(maxSteps)
const waveX=new Float32Array(maxSteps),waveY=new Float32Array(maxSteps)
const crossX=new Float32Array(maxSteps),crossY=new Float32Array(maxSteps)
const opacity=new Float32Array(maxSteps),phase=new Float32Array(maxSteps)
function fit(p,now,tip){
  let n=0,ax=0,ay=0
  let first=1
  while(first<p.length-1&&tip-p[first].s>=reach)first++
  for(let i=first;i<p.length&&p[i-1].s<tip;i++){
    const a=p[i-1],b=p[i],c=p[i+1]
    const d=b.s-a.s,dx=b.x-a.x,dy=b.y-a.y
    const u=dx/d,v=dy/d
    let bx=u,by=v
    if(c){
      bx=.5*(u+(c.x-b.x)/(c.s-b.s))
      by=.5*(v+(c.y-b.y)/(c.s-b.s))
      // Circular-arc handles on broad turns. Suppress loops at a hairpin.
      const cosHalf=Math.sqrt(bx*bx+by*by)
      const gain=Math.min(1.7,2/(1+cosHalf)/Math.max(.01,cosHalf))
      bx*=gain;by*=gain
    }
    if(i===first){ax=u;ay=v}
    // Shorten the handles on uneven samples. A delayed move following
    // a short turn should not fling the tip outside that small corner.
    const left=i===first||ax*u+ay*v>.91?d:Math.min(d,a.s-p[i-2].s)
    const right=!c||bx*u+by*v>.91?d:Math.min(d,c.s-b.s)
    // Limit the chord to the visible tail, including after a cross-screen flick.
    const start=Math.max(0,(tip-reach-a.s)/d)
    const stop=Math.min(1,(tip-a.s)/d)
    const steps=Math.max(1,Math.ceil((stop-start)*d/10))
    for(let j=i===first?0:1;j<=steps;j++){
      const t=start+(stop-start)*j/steps,m=1-t
      const q=t*t*(3-2*t),l=t*m*m*left,r=-t*t*m*right
      xs[n]=a.x+q*dx+l*ax+r*bx
      ys[n]=a.y+q*dy+l*ay+r*by
      const s=a.s+t*d,behind=tip-s
      const age=Math.min(1,Math.max(0,(now-(a.at+(b.at-a.at)*t))/duration,behind/reach))
      const width=Math.min(1,behind/38,(s-p[0].s)/32)*(9+age*3)
      const angle=s*.034-1.7*age
      const wave=width*Math.sin(angle),cross=width*Math.cos(angle)
      const tx=ax*m+bx*t,ty=ay*m+by*t
      waveX[n]=-ty*wave;waveY[n]=tx*wave
      crossX[n]=-ty*cross;crossY[n]=tx*cross
      opacity[n]=(1-age)*(1-.44*age)
      phase[n]=s*.43
      n++
    }
    ax=bx;ay=by
  }
  return n
}

const lanes=[[1,0],[-.5,Math.sqrt(.75)],[-.5,-Math.sqrt(.75)]]
export function paintRibbon(ctx,line,now,held=false){
  const p=line.knots,head=p.at(-1)
  if(p.length<2)return false
  const age=Math.max(0,now-head.at)
  // Let a stationary fingertip keep one small still light. The caller
  // can sleep until the next move, scroll delta, or release.
  const fade=Math.max(held ? .44 : 0,1-age/duration)
  if(!fade)return false
  if(age>=duration){
    spark(ctx,head.x,head.y,line.hue+head.s*.43,fade)
    return false
  }
  while(p.length>2&&p[1].at<=now-duration)p.shift()
  const tip=playhead(line,now)
  const n=fit(p,now,tip),stride=Math.ceil((n-1)/8)
  if(n<2)return true
  const x=tip===head.s?head.x:xs[n-1],y=tip===head.s?head.y:ys[n-1]
  const hue=line.hue+Math.max(0,now-head.at)*.05
  ctx.save()
  ctx.lineCap='round'
  ctx.lineJoin='round'
  for(let lane=0;lane<3;lane++){
    const [s,c]=lanes[lane]
    let prevX=xs[0],prevY=ys[0]
    ctx.beginPath()
    ctx.moveTo(prevX,prevY)
    for(let i=1;i<n;i++){
      const u=xs[i]+s*waveX[i]+c*crossX[i],v=ys[i]+s*waveY[i]+c*crossY[i]
      const end=i===n-1
      const a=end?x:(u+prevX)*.5,b=end?y:(v+prevY)*.5
      ctx.quadraticCurveTo(prevX,prevY,a,b)
      prevX=u;prevY=v
      if(!end&&i%stride)continue
      ctx.strokeStyle=hues[(hue+phase[i]+lane*80)&255]
      ctx.lineWidth=1.05+opacity[i]*(lane===0?1.15:.85)
      ctx.globalAlpha=opacity[i]*(lane===0?1:.87)
      ctx.stroke()
      if(!end){
        ctx.beginPath()
        ctx.moveTo(a,b)
      }
    }
  }
  ctx.restore()
  spark(ctx,x,y,hue+phase[n-1],fade)
  return true
}

function spark(ctx,x,y,hue,fade){
  ctx.save()
  // A single small halo and a four-point spark. No blend passes, filters,
  // particle allocations or full-screen pixel reads.
  const glow=ctx.createRadialGradient(x,y,0,x,y,32)
  glow.addColorStop(0,'#fff')
  glow.addColorStop(.19,hues[hue&255])
  glow.addColorStop(1,'rgba(0,0,0,0)')
  ctx.globalAlpha=fade*.52
  ctx.fillStyle=glow
  ctx.fillRect(x-32,y-32,64,64)
  ctx.globalAlpha=fade
  ctx.fillStyle='#f8fffe'
  ctx.beginPath()
  ctx.moveTo(x-11,y)
  ctx.lineTo(x-1.6,y-1.4)
  ctx.lineTo(x,y-8)
  ctx.lineTo(x+1.6,y-1.4)
  ctx.lineTo(x+11,y)
  ctx.lineTo(x+1.6,y+1.4)
  ctx.lineTo(x,y+8)
  ctx.lineTo(x-1.6,y+1.4)
  ctx.fill()
  ctx.restore()
}

// Twelve batched strokes for both margins. Evaluate only during fast travel.
const frac=x=>x-Math.floor(x)
const bands=Array.from({length:12},(_,i)=>({
  ink:['#70ebda','#9bc6ff','#c7baff','#ffd7a3'][i%4],
  speed:.48+Math.floor(i/4)*.35,
  stars:Array.from({length:8},(_,j)=>{
    const k=i*8+j,right=j%2===0,y=frac(k*.618034)
    const angle=tau*y+(right?2:0)
    return {right,y,sin:Math.sin(angle),cos:Math.cos(angle),offset:.18+.57*frac(k*.754878),size:5+14*frac(k*.43573)}
  })
}))
export function paintEdges(ctx,w,h,distance,speed){
  const power=Math.min(1,(Math.abs(speed)-edgeThreshold)/1.45)
  if(power<=0)return
  const span=Math.min(145,w*.19),period=h+100
  // Four colours share each speed. Rotate the cached unit vectors once
  // per speed instead of evaluating both trig functions for every star.
  let lastSpeed,shift,sin,cos
  ctx.save()
  ctx.lineCap='round'
  for(const band of bands){
    if(band.speed!==lastSpeed){
      lastSpeed=band.speed
      shift=distance*lastSpeed/period
      const angle=tau*frac(shift)
      sin=Math.sin(angle);cos=Math.cos(angle)
    }
    const travel=speed*band.speed
    ctx.globalAlpha=power*(.22+.38*band.speed)
    ctx.strokeStyle=band.ink
    ctx.lineWidth=.85+.65*band.speed
    ctx.beginPath()
    for(const point of band.stars){
      const y=frac(point.y-shift)*period-50
      const k=(point.right?-1:1)*span
      const wave=point.sin*cos-point.cos*sin
      const slope=point.cos*cos+point.sin*sin
      const x=(point.right?w:0)+k*(point.offset+.16*wave)
      const length=point.size*travel
      ctx.moveTo(x,y)
      ctx.lineTo(x+length*k*.16*tau*slope/period,y+length)
    }
    ctx.stroke()
  }
  ctx.restore()
}
