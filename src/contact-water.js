// A small height field under Contact. One empty cell surrounds the surface,
// so pressure from the edges can reflect but cannot cross into the flower.
export function pool(width,height){
  const spacing=Math.max(1.75,width/480,height/192)
  const cols=Math.min(480,Math.ceil(width/spacing)),rows=Math.min(192,Math.ceil(height/spacing))
  const stride=cols+2
  let field=new Float32Array(stride*(rows+2))
  let prior=new Float32Array(field.length)
  const gx=x=>.5+cols*x/width
  const gy=y=>.5+rows*y/height
  const bound=v=>Math.max(-1.5,Math.min(1.5,v))

  function drop(x,y,strength=1){
    if(x<0||y<0||x>=width||y>=height)return
    const cx=gx(x),cy=gy(y),r=Math.max(4.5,18/spacing)
    const left=Math.max(1,Math.floor(cx-3*r)),right=Math.min(cols,cx+3*r)
    for(let j=Math.max(1,Math.floor(cy-3*r));j<=Math.min(rows,cy+3*r);j++){
      for(let i=left;i<=right;i++){
        const d=((i-cx)**2+(j-cy)**2)/(r*r)
        // Push a dimple below a raised lip, displacing roughly equal volumes.
        const push=strength*((d-1)*Math.exp(-d)+.21*Math.cos(6.7*Math.sqrt(d))*Math.exp(-.76*d))
        const k=j*stride+i
        field[k]=bound(field[k]+push)
        prior[k]=bound(prior[k]+push*.92)
      }
    }
  }
  function step(){
    for(let y=1;y<=rows;y++){
      for(let k=y*stride+1,end=k+cols;k<end;k++){
        const h=field[k]
        const curve=field[k-1]+field[k+1]+field[k-stride]+field[k+stride]-4*h
        prior[k]=.996*h+.951*(h-prior[k])+.39*curve
      }
    }
    const swap=prior
    prior=field
    field=swap
  }
  function sample(x,y){
    if(x<0||x>=width||y<0||y>=height)return 0
    const u=gx(x),v=gy(y),i=Math.floor(u),j=Math.floor(v)
    const dx=u-i,dy=v-j,k=j*stride+i
    return (1-dy)*(field[k]*(1-dx)+field[k+1]*dx)+dy*(field[k+stride]*(1-dx)+field[k+stride+1]*dx)
  }
  // Raking light from the bloom. Opposite slopes catch pearl and rose,
  // with a dark trough between. A flat surface is fully transparent.
  function shade(pixels){
    let p=0
    for(let y=1;y<=rows;y++){
      for(let k=y*stride+1,end=k+cols;k<end;k++){
        const dx=field[k+1]-field[k-1],dy=field[k+stride]-field[k-stride]
        const tilt=dy*.88+dx*.47
        const slope=Math.sqrt(dx*dx+dy*dy)
        const curve=field[k-1]+field[k+1]+field[k-stride]+field[k+stride]-4*field[k]
        const glint=Math.max(0,curve)*(.58+Math.abs(tilt)*7)
        const shine=Math.min(1,glint*85)
        const warm=tilt>0
        pixels[p++]=warm?255:139+103*shine
        pixels[p++]=(warm?133:110)+112*shine
        pixels[p++]=warm?112+111*shine:210+40*shine
        pixels[p++]=Math.min(134,slope*118+Math.abs(tilt)*148+glint*4700)
      }
    }
  }
  return {width,height,cols,rows,drop,step,sample,shade}
}

const stepTime=1000/84
export function contactWater(surface){
  const canvas=document.createElement('canvas')
  canvas.setAttribute('aria-hidden','true')
  let ctx
  try{ctx=canvas.getContext('2d')}catch{}
  if(!ctx)return {press(){},drag(){},reset(){}}
  canvas.hidden=true
  surface.appendChild(canvas)
  const type=surface.querySelectorAll('small,.address span,.links a span,.copy span')
  let pond,image,labels=[],frame=0,clock=0,last,painted=0

  function reset(){
    cancelAnimationFrame(frame)
    frame=0
    canvas.hidden=true
    for(const {node} of labels)node.style.transform=''
    labels=[]
    painted=0
    pond=last=null
  }
  function measure(box){
    pond=pool(box.width,box.height)
    canvas.width=pond.cols
    canvas.height=pond.rows
    image=ctx.createImageData(pond.cols,pond.rows)
    labels=Array.from(type,node=>{
      const r=node.getBoundingClientRect()
      return {node,x:r.left-box.left+r.width/2,y:r.top-box.top+r.height/2}
    })
  }
  function draw(now){
    if(now-last.time>1400||!surface.isConnected){reset();return}
    // The light trail gets every display frame. Sample the slower water
    // separately, keeping elapsed time for the simulation below.
    if(painted&&now-painted<30){
      frame=requestAnimationFrame(draw)
      return
    }
    painted=now
    // Fixed physics rate on high refresh displays. Bound catch-up on stalls.
    clock=Math.max(clock,now-60)
    while(clock+stepTime<=now){
      pond.step()
      clock+=stepTime
    }
    pond.shade(image.data)
    ctx.putImageData(image,0,0)
    if(canvas.hidden)canvas.hidden=false
    for(const {node,x,y} of labels){
      const lift=Math.tanh(pond.sample(x,y)*2.4)
      const bend=Math.tanh((pond.sample(x+5,y)-pond.sample(x-5,y))*1.8)
      node.style.transform=Math.abs(lift)+Math.abs(bend)<.003?'':
        'translate('+(-bend*1.7)+'px,'+(-lift*5)+'px) rotate('+(bend*2.5)+'deg) scale('+(1-lift*.04)+','+(1+lift*.09)+')'
    }
    frame=requestAnimationFrame(draw)
  }
  function disturb(point,dragging){
    const time=performance.now()
    if(dragging&&last&&time-last.time<32)return
    const box=surface.getBoundingClientRect()
    const x=point.clientX-box.left,y=point.clientY-box.top
    if(x<0||x>=box.width||y<0||y>=box.height)return
    if(dragging&&last&&Math.hypot(x-last.x,y-last.y)<10)return
    if(!pond||pond.width!==box.width||pond.height!==box.height){
      reset()
      measure(box)
      clock=time
    }
    pond.drop(x,y,dragging ? .19 : 1)
    last={x,y,time}
    if(!frame)frame=requestAnimationFrame(draw)
  }
  return {press:p=>disturb(p,false),drag:p=>disturb(p,true),reset}
}
