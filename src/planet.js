import {bodies,silhouette} from './geometry.js'
import {engine,clamp,rng} from './worlds.js'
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
async function texture(world,w,illustrated,small=false){
  const h=w/2,cv=sheet(w)
  const ctx=cv.getContext('2d',{willReadFrequently:true})
  const {kind,seed}=world,rand=rng(seed)
  if(world.id<8){
    const [photo,clouds,lights]=await Promise.all([image(world.name.toLowerCase()),
      kind==='earth'&&image('clouds'),kind==='earth'&&!small&&image('nightmap')])
    if(photo){
      ctx.drawImage(photo,0,0,w,h)
      if(clouds){
        ctx.globalCompositeOperation='screen'
        ctx.globalAlpha=.84
        ctx.drawImage(clouds,0,0,w,h)
      }
      const night=lights?sheet(w):null
      if(lights)night.getContext('2d').drawImage(lights,0,0,w,h)
      return {day:cv,night}
    }
  }
  const gaseous=world.form==='twins'||['bands','rings','ice','sea','amber'].includes(kind)
  // Warp and recolour a real surface with the seed's elevation and weather.
  // Always finish async work before borrowing the shared WASM scratch space.
  const base=await image(gaseous?(seed%3?'jupiter':'saturn'):(world.form==='contact'||kind==='lunar'?'moon':seed%2?'mars':'mercury'))
  let detail
  if(base){
    ctx.drawImage(base,0,0,w,h)
    detail=ctx.getImageData(0,0,w,h).data
  }
  const drift=rand()*Math.PI*2,frequency=1+Math.floor(rand()*3)
  const amount=.35+rand()*.85,phase=rand()*w|0
  // Imagined terrain. The C++ module has a fixed 1024 x 512 scratch buffer.
  const ptr=engine?.terrain(seed,w)
  const heights=ptr?new Uint8Array(engine.memory.buffer,ptr,w*h):null
  const noise=(x,y)=>{
    const j=y%(h*2)
    if(heights)return heights[(j<h?j:2*h-j-1)*w+x%w]/255
    return .50+.14*Math.sin(32*Math.PI*x/w+Math.cos(y*.1))+.13*Math.cos(y*.07+x*8*Math.PI/w)+rand()*.08
  }
  const lo=rgb(world.low),mid=rgb(world.mid),hi=rgb(world.high)
  const img=ctx.createImageData(w,h)
  for(let j=0;j<h;j++){
    const lat=j/h
    for(let i=0;i<w;i++){
      const lon=i/w*Math.PI*2
      let t=noise(i,j)
      const idx=(i+w*j)*4,fine=noise(i*4,j*4),grain=(rand()-.5)*6
      const distort=(t-.5)*amount
      const sx=(i+phase+Math.floor(w*.083*distort))&(w-1)
      const sy=clamp(Math.floor(j+h*(.071*distort+.012*Math.sin(frequency*lon+drift+lat*21))),0,h-1)
      const sample=(sx+w*sy)*4
      const stock=detail?(.27*detail[sample]+.6*detail[sample+1]+.13*detail[sample+2])/255:.5
      const albedo=clamp(gaseous?stock-.15:(stock-.4)*1.38+.46,0,1)
      if(gaseous){
        const line=lat*Math.PI+distort*.079
        const wave=.075*Math.sin(line*26+drift)+.05*Math.sin(line*111+drift)+.025*Math.sin(line*236)
        t=albedo*.81+.19*t+wave+.11*(fine-.45)
      }else if(kind==='lava'){
        t=.12+albedo*.27+t*.22+Math.max(0,.74-Math.abs(t-.45)*39)
      }else t=(t-.23)*.88+fine*.105+albedo*.53
      t=clamp(t,0,1)
      if(illustrated)t=Math.floor(t*7)/7
      const gradient=detail?(detail[((sx+2)%w+sy*w)*4]-detail[((sx+w-2)%w+sy*w)*4])/255:0
      const relief=gaseous?1:clamp(1+1.85*(noise((i+1)%w,j+1)-noise((i+w-1)%w,j))+.64*gradient,.54,1.53)
      for(let ch=0;ch<3;ch++){
        const tone=t<.5?lo[ch]+(mid[ch]-lo[ch])*2*t:mid[ch]+(hi[ch]-mid[ch])*(2*t-1)
        img.data[idx+ch]=tone*relief+grain
      }
      img.data[idx+3]=255
    }
  }
  ctx.putImageData(img,0,0)
  return {day:cv,night:null}
}
const color=(world,art)=>art?'#ff845f':world.kind==='earth'?'#599bfa':world.sky
const longitude=world=>world.kind==='earth'?.13:.02
// Ray-cast orthographic ellipsoids. Keep a depth buffer and cache the
// intersections. Only the texture lookup changes as a world spins.
function projector(node,{day,night,profile},world,art,size){
  const ctx=node.getContext('2d')
  const s=node.width=node.height=size,w=day.width,h=day.height
  const read=map=>map?.getContext('2d').getImageData(0,0,w,h).data
  const surface=read(day),lights=read(night)
  const [ar,ag,ab]=rgb(color(world,art))
  const count=s*s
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
      let l=clamp((-.82*nx+.48*ny+.43*nz+.112)/.91,0,1)
      l=Math.sqrt(l*l*(3-2*l))
      if(art)l=Math.floor(l*5)/5
      if(b.ring){
        // Penumbra of the near portion of the ring on the cloud deck.
        const band=Y*flat+z*pitch
        if(band<0&&band>-.136)l*=.51+.49*Math.min(1,Math.abs(band+.068)*17)
      }
      if(rough)l=clamp(l+.016*Math.sin(23*x+Math.sin(7*y))*Math.cos(17*y),0,1)
      if(index&&world.form==='contact')l*=.48+.52*clamp((X+.78)*1.42,0,1)
      brightness[k]=.048+l*1.028
      rim[k]=(1-nz)**3*(.086+1.33*l)*(rough?.24:1)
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
      const alpha=profile?profile[u+3]/255:.54
      if(alpha<.015)continue
      const projected=x*.48+y*.82,behind=x*.82-y*.48
      const dist=Math.hypot(projected,z+.42*behind)/r
      const shade=behind>0?.24+.76*clamp((dist-.88)*5.4,0,1):1
      const lum=(.7+.3*Math.abs(X/r))*shade*(1+.51*(1-t))
      const tint=b.offset?[.85,1.05,1.32]:[1.18,1.115,1.04]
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
      out[q]=surface[i]*l*(secondary?.79:1)+ar*r+1+(t?lights[i]*t:0)
      out[q+1]=surface[i+1]*l+ag*r+2+(t?lights[i+1]*t:0)
      out[q+2]=surface[i+2]*l*(secondary?1.34:1)+ab*r+5+(t?lights[i+2]*t:0)
      const a=background[q+3]/255
      if(a)for(let c=0;c<3;c++)out[q+c]=out[q+c]*(1-a)+background[q+c]*a
    }
    ctx.putImageData(img,0,0)
  }
}
async function mapsFor(world,w,art,small=false){
  const [maps,profile]=await Promise.all([texture(world,w,art,small),
    bodies(world).some(b=>b.ring)?ringProfile():null])
  return {...maps,profile}
}
export async function stamp(world,art){
  const map=await mapsFor(world,world.id<8?512:256,art,true)
  const cv=makeCanvas()
  projector(cv,map,world,art,world.id<8?320:168)(longitude(world),.16)
  return cv
}
function software(node,maps,world,art){
  const project=projector(node,maps,world,art,innerWidth<700?536:792)
  return {paint:(yaw,tilt)=>project(yaw,tilt),dispose:()=>{},slow:true}
}
async function hardware(node,{day,night},world,art){
  const T=await import('three')
  if(!node.isConnected)return
  const render=new T.WebGLRenderer({canvas:node,antialias:true,alpha:true})
  const px=Math.min(1050,Math.max(520,node.clientWidth*devicePixelRatio))
  render.setSize(px,px,false)
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1.2,1.2,1.2,-1.2,.1,10)
  cam.position.z=4
  const tex=new T.CanvasTexture(day)
  const city=night?new T.CanvasTexture(night):tex
  city.wrapS=T.RepeatWrapping
  tex.wrapS=T.RepeatWrapping
  const material=new T.ShaderMaterial({
    uniforms:{cities:{value:city},night:{value:!!night},surface:{value:tex},tone:{value:new T.Color(art?'#ff7658':world.kind==='earth'?'#64b5ff':world.sky)},ink:{value:art}},
    vertexShader:`varying vec2 t;varying vec3 n;
    void main(){ t=uv;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`uniform sampler2D surface;uniform sampler2D cities;uniform bool night;uniform vec3 tone;uniform bool ink;
      varying vec2 t;varying vec3 n;
      void main(){
        vec3 normal=normalize(n);
        float day=dot(normal,normalize(vec3(-.85,.44,.42)));
        float light=smoothstep(-.15,.75,day);
        vec3 base=texture2D(surface,t).rgb;
        float edge=pow(1.-max(normal.z,0.),3.);
        if(ink) light=floor(light*4.)/4.;
        vec3 col=base*(.098+1.04*light)+tone*edge*(.27+.95*light)+vec3(.011,.019,.036);
        if(night)col+=texture2D(cities,t).rgb*max(.84-1.66*light,0.);
        if(ink)col+=tone*pow(edge,3.);
        gl_FragColor=vec4(col,1.);
      }`
  })
  const globe=new T.Mesh(new T.SphereGeometry(1,80,54),material)
  globe.rotation.order='ZXY';globe.rotation.z=.16
  scene.add(globe)
  return {
    paint(yaw,tilt){
      globe.rotation.y=-Math.PI*(.5+2*yaw)
      globe.rotation.x=tilt
      render.render(scene,cam)
    },
    dispose(){
      tex.dispose();if(city!==tex)city.dispose()
      scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
      render.dispose();if(!node.isConnected)render.forceContextLoss()
    }
  }
}
export async function sphere(node,world,art,ready,zoom){
  const w=world.id<8?(innerWidth<640?1024:2048):(innerWidth<640?512:1024)
  const maps=await mapsFor(world,w,art)
  if(!node.isConnected)return
  let view
  if(world.form==='sphere'&&node.getContext('webgl2',{alpha:true,antialias:true})){
    view=await hardware(node,maps,world,art)
  }else view=software(node,maps,world,art)
  if(!view)return
  let f,last=0,dirty=true,tilt=.16,yaw=longitude(world)
  const pointers=new Map()
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  function frame(now){
    f=requestAnimationFrame(frame)
    const moving=!still.matches&&!pointers.size
    if(document.hidden||(!dirty&&document.querySelector('dialog[open], .transit'))||(!moving&&!dirty)||now-last<(view.slow?(dirty?35:86):dirty?16:34))return
    const dt=Math.min(.12,(now-last)/1000);last=now
    if(moving)yaw-=dt*.015
    view.paint(yaw,tilt)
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
      yaw-=(e.clientX-p.x)*.00145
      tilt=clamp(tilt+(e.clientY-p.y)*.007,-1.3,1.3);dirty=true
    }
    p.x=e.clientX;p.y=e.clientY
    if(d>10){const ratio=distance()/d;zoom(z=>clamp(z*ratio,.68,1.48))}
  }
  node.onlostpointercapture=e=>pointers.delete(e.pointerId)
  node.onwheel=e=>{e.preventDefault();zoom(z=>clamp(z-e.deltaY*.001,.68,1.48))}
  f=requestAnimationFrame(frame)
  return ()=>{cancelAnimationFrame(f);view.dispose()}
}
