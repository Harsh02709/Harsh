// Screen-space cinders. Each stroke has a permanent place in the flow,
// so a resize or a long pause never shuffles the ink around the eye.
const tau = Math.PI * 2
const {cos,sin,min,max} = Math
const soot = '#000003', coal = '#621014', red = '#eb271a', ember = '#ff6742', paper = '#ffe7c6'
const edgeAlpha = [.87,.76,.94,.8,.9,.41,.68]
function palette(shadow,accent,glint,highlight){
  return {
    shadow,
    dust:[soot,soot,soot,shadow,accent,accent,glint,highlight],
    edge:[soot,accent,soot,shadow,accent,glint,soot]
  }
}
const vermilion=palette(coal,red,ember,paper)
const graphite=palette('#24262b','#56595e','#9a9ca0','#e4e2df')

function seeds(count,colors,offset){
  let n = 421+offset*73
  const random = () => (n = Math.imul(1664525,n) + 1013904223 >>> 0) / 4294967296
  return Array.from({length:count},()=>({
    x:random(),y:random(),speed:.055+.12*random(),size:random(),color:colors[Math.floor(random()*colors.length)]
  }))
}

export function frameSize(width,height,ratio){
  const dpr = min(ratio,2,Math.sqrt(540000/(width*height)))
  return [Math.floor(width*dpr),Math.floor(height*dpr)]
}

// Ink pools at two opposite corners. A small disturbance travels along
// the frame towards the eye when a pointer or keyboard meets the link.
function seam(u,t,side,heat,point){
  const reach = 1-u
  const pulse = heat*Math.exp(-90*(u-point)**2)
  return .9 + reach*reach*6 + 1.9*(1+sin(15*u+t+side)) + 6*pulse
}

function fray(u,t){
  return .52*sin(u*19+t)+.27*sin(u*57-1.6*t)+.19*cos(u*119+t)+.21*sin(u*413-t)
}

function draw(ctx,shape,dust,t,heat,point){
  const {w,h,p,eye,field,ink} = shape
  const cx = eye*.497, cy = h*.48, radius = max(eye/1.5,h)*.179
  ctx.clearRect(-p,-p,w+2*p,h+2*p)
  const time = t*.87
  const stroke = (x,y,X,Y,size,color,opacity)=>{
    ctx.globalAlpha = opacity
    ctx.strokeStyle = color
    ctx.lineWidth = size
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(X,Y)
    ctx.stroke()
  }
  // How far the folds reach into the row is deliberately capped. The
  // canvas carries no copy and cannot intercept a tap or a scroll.
  for (const side of [-1,1]){
    ctx.save()
    if(side===1){ctx.translate(w,h);ctx.rotate(Math.PI)}
    const count = field.length-1
    for(let i=0;i<=count;i++){
      const u=i/count
      field[i]=seam(u,time,side,heat,side>0?1-point:point)
    }
    for(let j=0;j<7;j++){
      const base = j*.62
      ctx.beginPath()
      for(let i=0;i<=count;i++){
        const u=i/count
        const drift = fray(u+.011*j,time+.33*j+side)
        const depth = min(p-1,field[i])*(.82-.067*j)
        const y = depth*(drift+base*.21-.46)+1
        ctx.lineTo(u*w,y)
      }
      ctx.lineWidth = j===0 ? 2.7 : j===2 ? 1.4 : .55
      ctx.globalAlpha = edgeAlpha[j]
      ctx.strokeStyle = ink.edge[j]
      ctx.stroke()
    }
    for(let i=0;i<dust.length;i++){
      const d=dust[i]
      const phase = (d.x+t*d.speed)%1
      const u = (d.y+1-phase*.17)%1
      const y = fray(u,time+side)*field[Math.floor(u*count)] + (1-phase)**2 * (i%3?1:-1)*p*d.size
      const a = sin(phase*Math.PI)
      const len = .65+4.5*d.size**4
      stroke(u*w,y,u*w-len,y+cos(phase*5+i)*len*.65,
        .44+d.size*(d.color===soot?2.2:1.1),d.color,a*(.8+.15*heat))
    }
    ctx.restore()
  }

  // The lower corner frays into black ribbons. Traces of light peel
  // off the brush and travel inward, below the arrow and the title.
  ctx.save()
  ctx.translate(w,h)
  const reach = min(.31*w,h*1.4)
  const lift = h*(.19+.045*heat+.018*sin(time))
  for(let j=0;j<32;j++){
    const d=dust[j]
    const a=.38+d.x*.62, b=d.y*.91+.08
    const curl=.48+.45*sin(time*.7+5*d.size)
    ctx.beginPath()
    ctx.moveTo(0,-lift*b)
    ctx.bezierCurveTo(-reach*a*.32,-lift*(b*.1+curl),-reach*a*.69,2-lift*.32,-reach*a,-lift*.07)
    ctx.globalAlpha=j%6===0?.58:.76
    ctx.strokeStyle=j%6===0?ink.shadow:soot
    ctx.lineWidth=j%6===0?.72:1+d.size*3
    ctx.stroke()
  }
  ctx.restore()
  for(let j=0;j<dust.length*.23;j++){
    const d=dust[j], u=(t*d.speed*1.34+d.x)%1
    const x=w-reach*u, y=h-lift*(.17+(1-u)*d.y+sin(5*u+time+d.x)*.21)
    const length=1+6*d.size*d.size
    stroke(x,y,x-length,y+length*.28,.55+d.y,d.color,.78*sin(u*Math.PI))
  }

  if(!eye)return

  // A handful of curved wisps spiral into the hollow centre. Leave the
  // middle ink-black. The two red glints trace the scratched iris rim.
  const beat=.5-.5*cos(t*2.18)
  const flare=ctx.createRadialGradient(cx-radius,cy,0,cx-radius,cy,radius*1.61)
  flare.addColorStop(0,'#ffefcf')
  flare.addColorStop(.09,'#ff3918')
  flare.addColorStop(.34,'#ba0400aa')
  flare.addColorStop(1,'#9a000000')
  ctx.globalAlpha=.42+.41*beat+.15*heat
  ctx.globalCompositeOperation='lighter'
  ctx.fillStyle=flare
  ctx.fillRect(cx-radius*2.7,cy-radius*1.64,radius*3.4,radius*3.28)
  stroke(0,cy,cx-radius,cy,.8,red,.5+.5*beat)
  ctx.globalCompositeOperation='source-over'
  for(let j=0;j<dust.length*.58;j++){
    const d=dust[j]
    const path=(d.x+t*d.speed*1.3)%1
    const angle=tau*d.y+path*(1.6+.8*d.size)+.5*time
    const r=radius*(1+(1-path)**2*(1.48+.38*heat))
    const x=cx+cos(angle)*r, y=cy+sin(angle)*r
    if(x<0 || y<0 || y>h || x>eye*.95)continue
    const length=.4+(1+heat)*d.size**3*radius*.22
    stroke(x,y,x-sin(angle)*length,y+cos(angle)*length,.55+d.size,d.color,sin(path*Math.PI)*.92)
  }
  for(let j=0;j<2;j++){
    const a = t*.81+j*Math.PI
    ctx.beginPath()
    ctx.arc(cx,cy,radius*(1+.035*sin(time+j)),a,a+.35+.38*beat)
    ctx.strokeStyle=j?paper:red
    ctx.lineWidth=j?.83:1.4
    ctx.globalAlpha=.63+heat*.29
    ctx.stroke()
  }
  ctx.globalAlpha=1
}

// Shares the homepage clock and motion preferences. The canvas backing
// store is only allocated when a work actually comes into view.
export function inkFrame(link,index=0,still=false){
  if (!link || (!still&&!window.IntersectionObserver)) return
  const novel=link.classList.contains('novel')
  const ink=novel?vermilion:graphite
  const offset=novel?0:index+1
  const canvas=link.querySelector('canvas')
  const image=link.querySelector('.ink')
  let ctx,shape,dust,visible=still,dirty=true,failed=false
  let heat=0,focus=false,hover=false,point=.18,previous=-1
  // A one-shot copy for the Break title never retains observers or handlers.
  if(!still){
    new window.IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      if(visible&&!ctx)dirty=true
    }).observe(link)
    const resize=()=>{dirty=true}
    if(window.ResizeObserver)new window.ResizeObserver(resize).observe(link)
    else window.addEventListener('resize',resize)
    const aim=e=>{
      const rect=link.getBoundingClientRect()
      point=min(1,max(0,(e.clientX-rect.left)/rect.width))
    }
    link.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'){hover=true;aim(e)}})
    link.addEventListener('pointerdown',e=>{aim(e);heat=1})
    link.addEventListener('pointerleave',()=>{hover=false})
    link.addEventListener('focus',()=>{focus=true;point=.18})
    link.addEventListener('blur',()=>{focus=false})
  }
  return (time,coasting=false)=>{
    // Stagger the quieter frames and reserve the original cadence for
    // the eye and active links. No extra animation loops or timers.
    if(!visible||failed)return
    if(coasting&&!dirty&&time-previous<.075)return
    if(!dirty && !novel && !hover && !focus && heat<.1){
      if(Math.floor(time*18+index*.25)===Math.floor(previous*18+index*.25))return
    }else if(time-previous<.033)return
    try{
      if(dirty){
        const w=link.clientWidth,h=link.clientHeight,p=(canvas.clientWidth-w)/2
        if(w<=0||h<=0||p<0)return
        shape={w,h,p,ink,eye:novel?image.clientWidth:0,field:new Float32Array(Math.ceil(w/(novel?2.5:4))+1)}
        const width=w+2*p,height=h+2*p
        const [x,y]=frameSize(width,height,window.devicePixelRatio||1)
        canvas.width=x
        canvas.height=y
        ctx=canvas.getContext('2d')
        if(!ctx){failed=true;return}
        ctx.setTransform(x/width,0,0,y/height,p*x/width,p*y/height)
        dust=seeds(max(32,min(520,Math.round(w*(novel?.68:.32)))),ink.dust,offset)
        dirty=false
      }
      heat+=((focus||hover?1:0)-heat)*(1-Math.exp(-min(.1,time-previous)*8))
      draw(ctx,shape,dust,time+offset*3.71,heat,point)
      previous=time
      return true
    }catch{
      // A canvas allocation failure must not interrupt the main render loop.
      failed=true
      canvas.hidden=true
    }
  }
}
