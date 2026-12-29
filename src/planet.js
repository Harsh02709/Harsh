import {arriving,closeMaps} from './stream.js'
import {shadeDisc} from './sunward.js'
import {recordFrame} from './instruments.js'
import {fertile,gasGiant} from './ecology.js'
import {bodies,silhouette} from './geometry.js'
import {engine,clamp,rng,initEngine} from './worlds.js'
const rgb=s=>s.slice(1).match(/../g).map(h=>parseInt(h,16))

let makeCanvas=()=>document.createElement('canvas')
let loadPhoto=path=>new Promise(resolve=>{
  const source=new Image()
  source.onload=()=>resolve(source)
  source.onerror=()=>resolve(null)
  source.src=path
})
// The optional Node atlas generator supplies native canvas and image I/O.
export function configureAtlas(canvas,photo){
  makeCanvas=canvas;loadPhoto=photo;cache.clear()
}
const cache=new Map()
function image(name){
  if(cache.has(name))return cache.get(name)
  const request=loadPhoto('./maps/'+name+(name==='rings'?'.png':'.webp')).then(photo=>{
    if(!photo)cache.delete(name)
    return photo
  })
  cache.set(name,request)
  return request
}
async function ringProfile(){
  const photo=await image('rings')
  if(!photo)return null
  const cv=makeCanvas()
  cv.width=1024;cv.height=1
  const c=cv.getContext('2d')
  c.drawImage(photo,0,0,1024,1)
  return c.getImageData(0,0,1024,1).data
}
function sheet(w){
  const cv=makeCanvas()
  cv.width=w;cv.height=w/2
  return cv
}
// The software renderer bakes the displaced light footprint before
// compositing the bright cloud layer. Sample the seam twice for wrapping.
function cloudShadow(ctx,map,w,h,phase){
  const dx=w*.003-phase,dy=h*.0034
  const mask=sheet(w),c=mask.getContext('2d')
  c.fillStyle='white';c.fillRect(0,0,w,h)
  c.globalCompositeOperation='difference'
  for(const offset of [-w,0,w])c.drawImage(map,dx+offset,dy,w,h)
  ctx.save();ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.38
  ctx.drawImage(mask,0,0);ctx.restore()
}
export function readBands(wasm,seed,w){
  if(!wasm?.terrainBand||w!==2048)return null
  const field=new Uint8Array(w*w/2)
  for(let y=0;y<w/2;y+=256){
    const ptr=wasm.terrainBand(seed,w,y,256)
    if(!ptr)return null
    field.set(new Uint8Array(wasm.memory.buffer,ptr,w*256),y*w)
  }
  return field
}

async function texture(world,w,illustrated,small=false,hardware=false){
  const h=w/2,cv=sheet(w)
  const ctx=cv.getContext('2d',{willReadFrequently:true})
  const {kind,seed}=world,rand=rng(seed)
  if(world.id<8){
    const [photo,clouds,lights]=await Promise.all([image(world.name.toLowerCase()),
      kind==='earth'&&image('clouds'),kind==='earth'&&!small&&image('nightmap')])
    if(photo){
      ctx.drawImage(photo,0,0,w,h)
      if(clouds&&!hardware){
        cloudShadow(ctx,clouds,w,h,0)
        ctx.globalCompositeOperation='screen'
        ctx.globalAlpha=.88
        ctx.drawImage(clouds,0,0,w,h)
      }
      const night=lights?sheet(w):null
      if(lights)night.getContext('2d').drawImage(lights,0,0,w,h)
      return {day:cv,night,clouds}
    }
  }
  const living=fertile(world)
  const gaseous=gasGiant(world)
  // Warp and recolour a real surface with the seed's elevation and weather.
  // Always finish async work before borrowing the shared WASM scratch space.
  const warm=kind!=='ice'&&kind!=='sea'
  const base=await image(gaseous?(warm?'jets':'cirrus'):(world.form==='contact'||kind==='lunar'?'moon':seed%2?'mars':'mercury'))
  let detail
  if(base){
    ctx.drawImage(base,0,0,w,h)
    detail=ctx.getImageData(0,0,w,h).data
  }
  const clouds=living?await image('clouds'):null
  const drift=rand()*Math.PI*2,frequency=1+Math.floor(rand()*3)
  const amount=.35+rand()*.85,phase=rand()*w|0
  // Only copy the 2K field. Smaller fields fit in a single WASM call.
  const ptr=w<=1024?engine?.terrain(seed,w):0
  const heights=ptr?new Uint8Array(engine.memory.buffer,ptr,w*h):readBands(engine,seed,w)
  const noise=(x,y)=>{
    const j=y%(h*2),v=j<h?j:2*h-j-1
    if(heights)return heights[v*w+x%w]/255
    // A periodic fallback uses normalized coordinates at every resolution.
    const a=(x%w)/w*2*Math.PI,b=v/h*Math.PI
    return .50+.14*Math.sin(16*a+Math.cos(b*13))+.13*Math.cos(b*11+4*a)+.04*Math.sin(a*43+b*39)
  }
  const lo=rgb(world.low),mid=rgb(world.mid),hi=rgb(world.high)
  const img=ctx.createImageData(w,h)
  const night=kind==='lava'||living?sheet(w):null
  const lights=night?.getContext('2d').createImageData(w,h)
  const shore=kind==='jade'?.488:.57
  for(let j=0;j<h;j++){
    const lat=j/h
    for(let i=0;i<w;i++){
      const lon=i/w*Math.PI*2
      let t=noise(i,j)
      const idx=(i+w*j)*4,fine=noise(i*4,j*4),grain=(rand()-.5)*6
      const distort=(t-.5)*amount
      if(living){
        const elevation=t*.87+.13*fine
        const coast=clamp((elevation-shore)*60,0,1)
        const foam=clamp(1-Math.abs(elevation-shore)*103,0,1)
        const reef=clamp((elevation-shore+.135)*7.6,0,1)
        const polar=clamp((Math.abs(.5-lat)+.11*(fine-.5)-.389)*24,0,1)
        const arid=clamp((elevation-.61)*6+.17*Math.cos(lat*31),0,1)
        const ridge=clamp((noise((i+1)%w,j)-noise((i+w-1)%w,j+1))*2+.8,.28,1.36)
        for(let ch=0;ch<3;ch++){
          const ocean=[5,22,53][ch]+reef*reef*[8,127,119][ch]
          const land=([43,90,64][ch]+arid*[143,74,48][ch]+foam*84)*ridge
          const col=ocean*(1-coast)+land*coast
          img.data[idx+ch]=(1-polar)*col+polar*[211,231,241][ch]+grain
          lights.data[idx+ch]=[8,202,235][ch]*Math.pow(reef,6)*(1-coast)*fine*fine
        }
        lights.data[idx+3]=img.data[idx+3]=255
        continue
      }
      // Advect the storm deck along latitude without erasing the small eddies.
      const wave=Math.sin(frequency*lon+drift+lat*21)
      const spin=gaseous?.017*Math.sin(38*lat+drift)+distort*.013:distort*.083
      const bend=gaseous?.012*distort+.003*wave:.071*distort+.012*wave
      const sx=(i+(world.id===16?0:phase)+Math.floor(w*spin))&(w-1)
      const sy=clamp(Math.floor(j+h*bend),0,h-1)
      const sample=(sx+w*sy)*4
      const stock=detail?(.27*detail[sample]+.6*detail[sample+1]+.13*detail[sample+2])/255:.5
      const albedo=clamp((stock-.4)*1.38+.46,0,1)
      if(gaseous){
        t=stock+.11*(t-.5)+.072*(fine-.5)
      }else if(kind==='lava'){
        const crust=.095+.31*albedo+.12*t
        const fault=Math.abs(t+.044*(fine-.5)-.45)
        const crack=Math.abs(fine-.55)+.28*Math.abs(t-.45)
        t=crust+Math.max(0,.84-fault*58,.52-crack*7)
      }else t=(t-.31)*.65+(fine-.47)*.18+albedo*.87+.017
      t=clamp(t,0,1)
      if(illustrated)t=Math.floor(t*7)/7
      const gradient=detail?(detail[((sx+2)%w+sy*w)*4]-detail[((sx+w-2)%w+sy*w)*4])/255:0
      const relief=gaseous?1:clamp(1+2.15*(noise((i+1)%w,j+1)-noise((i+w-1)%w,j))+.64*gradient,.54,1.53)
      for(let ch=0;ch<3;ch++){
        const tone=t<.5?lo[ch]+(mid[ch]-lo[ch])*2*t:mid[ch]+(hi[ch]-mid[ch])*(2*t-1)
        const rock=detail?detail[sample+ch]:tone
        if(gaseous&&detail&&!illustrated){
          const dye=kind==='sea'?.46:kind==='ice'?.33:.16
          img.data[idx+ch]=rock*(1-dye)+tone*dye+distort*23+grain
        }else{
          const shade=illustrated?1:kind==='lava'?clamp(.6+(t-.5)*2,.6,1):.66
          img.data[idx+ch]=(tone*shade+rock*(1-shade))*relief+grain
        }
      }
      if(lights){
        const heat=clamp((t-.51)*2.33,0,1)
        lights.data[idx]=255*heat;lights.data[idx+1]=114*heat*heat
        lights.data[idx+2]=42*heat**3;lights.data[idx+3]=255
      }
      img.data[idx+3]=255
    }
  }
  ctx.putImageData(img,0,0)
  if(clouds&&!hardware){
    cloudShadow(ctx,clouds,w,h,phase)
    ctx.globalCompositeOperation='screen';ctx.globalAlpha=.72
    ctx.drawImage(clouds,-phase,0,w,h);ctx.drawImage(clouds,w-phase,0,w,h)
  }
  if(night)night.getContext('2d').putImageData(lights,0,0)
  return {day:cv,night,clouds}
}
const color=(world,art)=>art?'#ff845f':world.kind==='earth'?'#62acff':fertile(world)?'#6ce0ff':world.sky
const longitude=world=>world.kind==='earth'?.13:.02
// Ray-cast orthographic ellipsoids. Keep a depth buffer and cache the
// intersections. Only the texture lookup changes as a world spins.
function projector(node,{day,night,profile,companion},world,art,size){
  const ctx=node.getContext('2d')
  const s=node.width=node.height=size,w=day.width,h=day.height
  const read=map=>map?.getContext('2d').getImageData(0,0,w,h).data
  const surface=read(day),lights=read(night),other=read(companion)
  const [ar,ag,ab]=rgb(color(world,art))
  const count=s*s
  const wet=world.id===2||fertile(world)
  const specular=wet?new Float32Array(count):null
  const uv=new Uint32Array(count),brightness=new Float32Array(count),rim=new Float32Array(count)
  const img=ctx.createImageData(s,s),out=img.data
  const depth=new Float32Array(count).fill(-9)
  const owner=new Uint8Array(count)
  const system=bodies(world),unit=2.4/s
  const ringPixels=[]
  const camera=system.map(b=>({...b,cos:Math.cos(b.ax),sin:Math.sin(b.ax),pitch:.275+.094*Math.sin(world.seed)}))
  // Cache surface normals in the local reference frame to make dragging cheap.
  const sx=new Float32Array(count),sy=new Float32Array(count)
  camera.forEach((b,index)=>{
    const {x:cx,y:cy,cos:c,sin:d,size:r,flat,rough,pitch}=b
    const reach=r*(1+rough)
    const left=Math.max(0,Math.floor((cx-reach+1.2)/unit)),right=Math.min(s,Math.ceil((cx+reach+1.2)/unit))
    const top=Math.max(0,Math.floor((1.2-cy-reach)/unit)),bottom=Math.min(s,Math.ceil((1.2-cy+reach)/unit))
    for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
      const x=(i+.5)*unit-1.2-cx,y=1.2-(j+.5)*unit-cy
      const X=(x*c+y*d)/r,Y=(y*c-x*d)/r/flat
      const angle=rough?Math.atan2(Y,X):0
      const rad=rough?1+(silhouette(b,angle,world.seed)-1)*Math.min(1,(X*X+Y*Y)*1.42):1
      const a=rad*rad-X*X-Y*Y
      if(a<0)continue
      const z=Math.sqrt(a),k=j*s+i
      if(z*r<depth[k])continue
      depth[k]=z*r;owner[k]=index+1
      sx[k]=X/rad;sy[k]=Y/rad
      // Ellipsoid normal, including the derivative of the rocky silhouette.
      const slope=rough?.18*(silhouette(b,angle+.016,world.seed)-silhouette(b,angle-.016,world.seed))/.032*Math.min(1,(X*X+Y*Y)*1.42):0
      let ax=X+slope*Y,ay=(Y-slope*X)/flat
      const len=Math.sqrt(ax*ax+ay*ay+a)||1
      const nx=(ax*c-ay*d)/len,ny=(ax*d+ay*c)/len,nz=z/len
      let l=clamp((-.87*nx+.47*ny+.29*nz+.081)/1.08,0,1)
      l=Math.sqrt(l*l*(3-2*l))
      if(art)l=Math.floor(l*5)/5
      if(b.ring){
        // Trace the ray to the actual ring plane, including transparent gaps.
        const ca=Math.sqrt(1-pitch*pitch),lx=-.87*c+.47*d,ly=.87*d+.47*c
        const denom=ly*ca+.29*pitch
        const distance=-(Y*flat*ca+z*pitch)/denom
        if(profile&&distance>0){
          const rad=Math.hypot(X+distance*lx,Y*flat+distance*ly,z+.29*distance)
          const t=(rad-1.08)/(b.ring-1.08)
          if(t>0&&t<1)l*=1-.79*profile[4*(t*1023|0)+3]/255
        }
      }
      if(rough)l=clamp(l+.016*Math.sin(23*x+Math.sin(7*y))*Math.cos(17*y),0,1)
      if(index&&world.form==='contact')l*=.48+.52*clamp((X+.78)*1.42,0,1)
      if(world.form==='twins'){
        // Project the sibling across the light direction, including the penumbra.
        const sibling=camera[1-index],dx=x+cx-sibling.x,dy=y+cy-sibling.y,dz=z*r
        const along=-.84*dx+.455*dy+.28*dz
        if(along<0){
          const offset=Math.sqrt(Math.max(0,dx*dx+dy*dy+dz*dz-along*along))
          l*=.29+.71*clamp((offset/sibling.size-.81)*4.8,0,1)
        }
      }
      const air=world.kind==='lunar'||rough?0:world.id===2||fertile(world)?1:.49
      const extinction=1-Math.exp(-.071*air/Math.sqrt(.012+nz*nz))
      brightness[k]=(.024+l*1.065)*(1-extinction*.65)
      rim[k]=(1-nz)**3*(.045+1.08*l)*(rough?.12:.78)+extinction*(.07+.78*l)
      if(!index&&wet){
        const highlight=clamp(-.536*nx+.29*ny+.792*nz,0,1)**58
        specular[k]=.39*highlight
      }
      out[k*4+3]=255
    }
  })
  // Intersect the line of sight with each inclined annulus. Only the part
  // closer than the visible atmosphere contributes to the final pixel.
  for(const b of camera){
    if(!b.ring)continue
    const {size:r,cos:c,sin:d,pitch}=b
    for(let j=0;j<s;j++)for(let i=0;i<s;i++){
      const x=(i+.5)*unit-1.2-b.x,y=1.2-(j+.5)*unit-b.y
      const Y=(y*c-x*d)/pitch
      if(Math.abs(Y)>r*b.ring)continue
      const X=x*c+y*d,rad=Math.sqrt(X*X+Y*Y)/r
      const k=j*s+i,z=-Y*Math.sqrt(1-pitch*pitch)
      if(rad<1.08||rad>b.ring||depth[k]>z)continue
      const t=(rad-1.08)/(b.ring-1.08),u=4*(t*1023|0)
      const gap=Math.min(1,Math.abs(t-.634)*138,Math.abs(t-.845)*204)
      const alpha=(profile?profile[u+3]/255:.54)*gap
      if(alpha<.015)continue
      const projected=x*.48+y*.82,behind=x*.82-y*.48
      const dist=Math.hypot(projected,z+.42*behind)/r
      const shade=behind>0?.24+.76*clamp((dist-.88)*5.4,0,1):1
      const lum=(.7+.3*Math.abs(X/r))*shade*(1+.51*(1-t))
      const tint=b.offset?[.88,.96,1.08]:[1.09,1.035,.94]
      const col=tint.map((v,m)=>v*lum*(profile?profile[u+m]:164))
      ringPixels.push([k*4,alpha,...col,z])
    }
  }
  if(camera.length>1)ringPixels.sort((a,b)=>a[5]-b[5])
  const background=new Uint8ClampedArray(out.length)
  for(const [q,a,R,G,B] of ringPixels){
    const inv=1-a,prev=background[q+3]*inv/255,sum=prev+a
    background[q]=(R*a+background[q]*prev)/sum
    background[q+1]=(G*a+background[q+1]*prev)/sum
    background[q+2]=(B*a+background[q+2]*prev)/sum
    background[q+3]=255*sum
  }
  let tilt0
  function directions(tilt){
    const co=Math.cos(tilt),si=Math.sin(tilt)
    for(let k=0;k<count;k++){
      if(!owner[k])continue
      const nx=sx[k],ny=sy[k],b=camera[owner[k]-1]
      const z=Math.sqrt(Math.max(0,1-nx*nx-ny*ny))
      const u=Math.atan2(nx,z*co-ny*si)/(2*Math.PI)+.5+b.offset
      const v=Math.acos(clamp(ny*co+z*si,-1,1))/Math.PI
      uv[k]=Math.min(h-1,v*h|0)*w+((u*w|0)&(w-1))
    }
    tilt0=tilt
  }
  return (yaw,tilt)=>{
    if(tilt!==tilt0)directions(tilt)
    const shift=(yaw*w|0)&(w-1)
    for(let k=0;k<count;k++){
      const q=k*4
      if(!owner[k]){
        if(background[q+3]){
          out[q]=background[q];out[q+1]=background[q+1];out[q+2]=background[q+2];out[q+3]=background[q+3]
        }
        continue
      }
      const p=uv[k],i=4*((p&~(w-1))+((p+shift)&(w-1)))
      const l=brightness[k],r=rim[k],t=lights?Math.max(0,.94-l*1.7):0
      const secondary=owner[k]===2
      const moon=secondary&&world.form==='moon'
      const base=secondary&&other?other:surface
      const emission=moon?0:t
      // Only deep blue water reflects the source. Clouds and desert are diffuse.
      const glint=specular?specular[k]*clamp((base[i+2]-base[i]-12)/35,0,1):0
      out[q]=base[i]*l+ar*r+255*glint+1+(emission?lights[i]*emission:0)
      out[q+1]=base[i+1]*l+ag*r+221*glint+2+(emission?lights[i+1]*emission:0)
      out[q+2]=base[i+2]*l+ab*r+194*glint+4+(emission?lights[i+2]*emission:0)
      const a=background[q+3]/255
      if(a)for(let c=0;c<3;c++)out[q+c]=out[q+c]*(1-a)+background[q+c]*a
    }
    ctx.putImageData(img,0,0)
  }
}
// Pack two tangent derivatives, roughness and the independent cloud deck
// into one RGBA texture. Keep alpha opaque in transit by using raw bytes.
function materialChannels(world,day,clouds){
  if(!clouds&&['bands','rings','ice','sea','amber'].includes(world.kind))return null
  const w=day.width,h=day.height
  const dst=new Uint8Array(w*h*4)
  const src=day.getContext('2d').getImageData(0,0,w,h).data
  let vapor
  if(clouds){
    const cv=sheet(w),ctx=cv.getContext('2d')
    const phase=world.id===2?0:Math.floor((world.seed%1024)*w/1024)
    ctx.drawImage(clouds,-phase,0,w,h);ctx.drawImage(clouds,w-phase,0,w,h)
    vapor=ctx.getImageData(0,0,w,h).data
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=4*(x+w*y)
    const sea=!!vapor&&src[i+2]>src[i]+12
    const gain=(sea?.026:vapor?.16:.38)*Math.min(1.4,w/1024)
    const dx=src[x?i-4:i+w*4-4]-src[x===w-1?i-w*4+4:i+4]
    const dy=src[y?i-w*4:i]-src[y===h-1?i:i+w*4]
    dst[i]=clamp(128+dx*gain,30,225)
    dst[i+1]=clamp(128-dy*gain,30,225)
    dst[i+2]=sea?47:Math.min(248,177+(src[i]>>2))
    dst[i+3]=vapor?vapor[i]:0
  }
  return dst
}
export async function mapsFor(world,w,art,small=false,hardware=false){
  const [maps,profile]=await Promise.all([texture(world,w,art,small,hardware),
    bodies(world).some(b=>b.ring)?ringProfile():null])
  let companion=null
  if(world.form==='moon'||world.form==='twins'){
    const name=world.form==='moon'?'moon':world.kind==='ice'?'jets':'cirrus'
    const photo=await image(name)
    if(photo){
      companion=sheet(w)
      companion.getContext('2d').drawImage(photo,0,0,w,w/2)
    }
  }
  const {day,night,clouds}=maps
  const material=hardware?materialChannels(world,day,clouds):null
  return {day,night,material,profile,companion}
}
export async function stamp(world,art,size=0){
  const map=await mapsFor(world,size>400?(world.id<8?2048:1024):world.id<8?512:256,art,size<=400)
  const cv=makeCanvas()
  projector(cv,map,world,art,size||(world.id<8?320:168))(longitude(world),.16)
  return cv
}
function software(node,maps,world,art,mode){
  const project=projector(node,maps,world,art,innerWidth<700?720:1064)
  return {paint(yaw,tilt,drift){project(yaw,tilt);shadeDisc(node,mode?.current,drift)},dispose:()=>{},slow:true}
}
export async function sphere(node,world,art,ready,zoom,stream,forceCanvas=false,mode){
  const w=world.id<8&&innerWidth>=640?2048:1024
  await initEngine()
  const hardware=!forceCanvas&&!!node.getContext('webgl2',{alpha:true,antialias:true})
  if(!node.isConnected)return
  const entry=hardware?arriving.take(world.id,art):null
  const maps=entry?.maps??await mapsFor(world,hardware&&stream?512:w,art,false,hardware)
  if(!node.isConnected){closeMaps(maps);return}
  let view
  if(hardware){
    try{
      const {orbitView}=await import('./system.js')
      if(!node.isConnected){closeMaps(maps);return}
      view=orbitView(node,maps,world,art,entry?.sun,mode)
    }catch(error){closeMaps(maps);throw error}
  }else view=software(node,maps,world,art,mode)
  if(!view)return
  const refresh=()=>{dirty=true}
  window.addEventListener('orbit-layers',refresh)
  let weather=entry?.weather??0,inertia=0,f,last=0,dirty=true,tilt=entry?.tilt??.16,yaw=entry?.yaw??longitude(world)
  const pointers=new Map()
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  // Share the same worker path in orbit. A paused/reduced-motion view must
  // still repaint when its material arrives. Keep the mesh and pose intact.
  let width=maps.day.width,assets
  if(hardware&&stream&&width<2048){
    assets=stream(art,{
      width:()=>width,blending:()=>view.blending,
      add(_,maps){
        width=maps.day.width
        view.sharpen(maps,still.matches)
        dirty=true
      }
    },innerWidth<700)
  }
  let lastView
  function frame(now){
    f=requestAnimationFrame(frame)
    if(!document.hidden&&!document.querySelector('dialog[open]')&&width<2048)assets?.load(world.id,420)
    const moving=!still.matches&&!pointers.size
    if(lastView!==mode?.current){lastView=mode?.current;dirty=true}
    if(view.blending)dirty=true
    if(document.hidden||(!dirty&&document.querySelector('dialog[open], .transit'))||(!moving&&!dirty)||now-last<(view.slow?(dirty?35:86):dirty?15:31))return
    const dt=Math.min(.12,(now-last)/1000);last=now
    if(moving){
      weather-=dt*.00087
      yaw+=dt*(inertia-.011)
      inertia*=Math.exp(-5*dt)
    }
    view.paint(yaw,tilt,weather)
    if(view.slow)recordFrame(node,null)
    dirty=false
    if(ready){ready();ready=null}
  }
  const distance=()=>{
    const [a,b]=pointers.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  node.onpointerdown=e=>{node.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})}
  node.onpointermove=e=>{
    const p=pointers.get(e.pointerId)
    if(!p)return
    const d=pointers.size===2?distance():0
    if(pointers.size===1){
      inertia=clamp((p.x-e.clientX)*.068,-.68,.68)
      yaw-=(e.clientX-p.x)*.00145
      tilt=clamp(tilt+(e.clientY-p.y)*.007,-1.3,1.3);dirty=true
    }
    p.x=e.clientX;p.y=e.clientY
    if(d>10){const ratio=distance()/d;zoom(z=>clamp(z*ratio,.68,1.48))}
  }
  node.onlostpointercapture=e=>pointers.delete(e.pointerId)
  node.onwheel=e=>{e.preventDefault();zoom(z=>clamp(z-e.deltaY*.001,.68,1.48))}
  f=requestAnimationFrame(frame)
  return ()=>{
    cancelAnimationFrame(f);window.removeEventListener('orbit-layers',refresh)
    assets?.dispose();view.dispose()
    node.onpointerdown=node.onpointermove=node.onlostpointercapture=node.onwheel=null
  }
}
