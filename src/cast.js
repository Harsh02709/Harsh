import * as T from 'three'
import {layout} from './letters.js'
import {rng} from './worlds.js'

function trace(path,data){
  const t=data.split(' ')
  while(t.length){
    const op=t.shift()
    if(op==='Z'){path.closePath();continue}
    const x=Number(op.slice(1)),y=-Number(t.shift())
    if(op[0]==='M')path.moveTo(x,y)
    if(op[0]==='L')path.lineTo(x,y)
    if(op[0]==='Q')path.quadraticCurveTo(x,y,Number(t.shift()),-Number(t.shift()))
  }
  return path
}

// The broad face reflects the cold sky. A much narrower grazing light
// follows the pointer along the cut edge, as if reflected from the sunrise.
const vertexShader=`
varying vec3 n;
varying vec2 screen;varying vec2 facet;
void main(){
 facet=position.xy;
 n=normalize(normalMatrix*normal);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 screen=gl_Position.xy/gl_Position.w;
}`
const fragmentShader=`
uniform float phase;
uniform vec2 pointer;
uniform bool ember;
varying vec3 n;
varying vec2 screen;varying vec2 facet;
void main(){
 vec3 normal=normalize(n);
 float face=smoothstep(.84,.996,normal.z);
 float v=screen.y*.56+.5;
 float beam=exp(-pow(abs(4.*(screen.x-.18*screen.y-phase)),2.));
 float lobe=exp(-3.*length(screen-pointer));
 // A brushed alloy face reflects the horizon and the key above it.
 float line=fract(sin(dot(floor(facet*vec2(.18,1.94)),vec2(12.79,78.23)))*43758.5)-.5;
 float y=facet.y*.01+.5+screen.x*.041+.035*pointer.y;
 float reflected=.62+.34*smoothstep(.48,.95,y)+.37*(1.-smoothstep(.21,.49,y));
 reflected-=.23*exp(-24.*abs(y-.473))+.17*exp(-42.*abs(y-.025));
 reflected+=.048*line+.095*exp(-28.*abs(y-.52));
 vec3 pearl=ember?mix(vec3(.71,.21,.085),vec3(1.11,.875,.59),reflected*1.26-.32):
   mix(vec3(.12,.275,.475),vec3(1.05,1.09,1.12),reflected);
 pearl+=vec3(.17,.14,.10)*beam+vec3(.12,.06,.02)*lobe;
 float shine=dot(normal,normalize(vec3(.55,.79,.33)));
 vec3 wall=mix(vec3(.15,.18,.26),vec3(.83,.87,.97),smoothstep(-.85,.6,shine));
 wall+=vec3(.63,.42,.18)*pow(max(0.,shine),8.)*(.55+beam+lobe);
 wall+=.21*smoothstep(.45,.92,normal.z);
 if(ember)wall*=vec3(1.19,.69,.32);
 gl_FragColor=vec4(mix(wall,pearl,face),1.);
}`

export function cast(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(20,1,1,2000)
 const plate=new T.Group()
 camera.position.z=1100;scene.add(plate)
 const pointer=new T.Vector2(),target=new T.Vector2()
 const phase={value:-1.3},make=ember=>new T.ShaderMaterial({vertexShader,fragmentShader,
   uniforms:{phase,pointer:{value:pointer},ember:{value:ember}}})
 const silver=make(false),copper=make(true)
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 let frame,compact,active=true,lost=false,last=0,start=performance.now(),cloud
 function reset(){
   for(const obj of plate.children)obj.geometry.dispose()
   plate.clear()
   if(cloud){scene.remove(cloud);cloud.geometry.dispose();cloud.material.dispose()}
 }
 function resize(){
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   const mode=w/h>3
   const d=Math.min(devicePixelRatio*1.2,2.3,1580/w)
   renderer.setSize(Math.round(w*d),Math.round(h*d),false)
   const {items,width,height}=layout(mode)
   const frustum=Math.max(width+12,(height+12)*w/h)
   camera.aspect=w/h
   camera.fov=T.MathUtils.radToDeg(2*Math.atan(1.029*frustum/(2*camera.aspect*camera.position.z)))
   camera.updateProjectionMatrix()
   if(mode===compact)return
   reset();compact=mode
   const samples=[],rand=rng(8434)
   for(const item of items){
     const shape=trace(new T.Shape(),item.path)
     if(item.hole)shape.holes.push(trace(new T.Path(),item.hole))
     const geometry=new T.ExtrudeGeometry(shape,{curveSegments:12,depth:15,bevelEnabled:true,bevelThickness:1.65,bevelSize:1.25,bevelSegments:3})
     const mesh=new T.Mesh(geometry,plate.children.length>=5?copper:silver)
     mesh.position.set(item.x-width/2,height/2-item.y,-3)
     for(const point of shape.getSpacedPoints(48)){
       samples.push(point.x+mesh.position.x,point.y+mesh.position.y,8,rand())
     }
     // Rotate each glyph about its own centre. Preserve the typographic
     // advance and baseline, including counters and the separate dot.
     geometry.computeBoundingBox()
     const centre=geometry.boundingBox.getCenter(new T.Vector3())
     geometry.translate(-centre.x,-centre.y,-centre.z)
     mesh.position.add(centre)
     mesh.userData.rest=mesh.position.clone()
     mesh.userData.screen=new T.Vector3()
     plate.add(mesh)
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('samplePoint',new T.Float32BufferAttribute(samples,4))
   geo.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(samples.length/4*3),3))
   cloud=new T.Points(geo,new T.ShaderMaterial({
     transparent:true,depthWrite:false,blending:T.AdditiveBlending,
     uniforms:{phase},vertexShader:`
      attribute vec4 samplePoint; uniform float phase; varying float opacity;
      void main(){
        vec4 projected=projectionMatrix*modelViewMatrix*vec4(samplePoint.xyz,1.);
        float age=clamp((phase-projected.x+.12-projected.y*.18)*2.85,0.,1.);
        float q=samplePoint.w;
        opacity=sin(3.14159*age)*q;
        projected.xy+=vec2(q*.08*age,(q-.36)*.26*age);
        gl_Position=projected;gl_PointSize=1.+q*1.5;
      }`,fragmentShader:`varying float opacity;void main(){gl_FragColor=vec4(1.,.69,.38,opacity);}`
   }))
   cloud.frustumCulled=false;scene.add(cloud)
 }
 let contact=-Infinity,held=false,hover=false,pressure=0,travel=0
 const move=e=>{
   const rect=canvas.getBoundingClientRect()
   hover=rect.left<=e.clientX&&e.clientX<=rect.right&&rect.top<=e.clientY&&e.clientY<=rect.bottom
   target.set(T.MathUtils.clamp((e.clientX-rect.left)/rect.width*2-1,-1,1),T.MathUtils.clamp(1-(e.clientY-rect.top)/rect.height*2,-1,1))
 }
 const press=e=>{
   move(e)
   held=hover
   if(held)contact=performance.now()
 }
 const release=()=>{held=false;hover=false}
 const draw=t=>{
   if(!active||document.hidden||motion.matches||lost)return
   frame=requestAnimationFrame(draw)
   if(t-last<30||document.querySelector('dialog[open]'))return
   const dt=Math.min(100,t-last)
   last=t
   const spring=1-Math.exp(-dt*.015)
   pointer.lerp(target,spring)
   const touch=canvas.parentElement
   const stamp=Number(touch.dataset.pulse)
   if(stamp>contact){
     contact=stamp
     target.set(Number(touch.dataset.x),Number(touch.dataset.y))
   }
   const age=(t-contact)*.001
   pressure+=((held?1:hover?.54:0)-pressure)*spring
   travel+=(Math.min(1,window.scrollY/(innerHeight*.56))-travel)*spring
   const time=(t-start)*.001
   phase.value=Math.min(1.8,(time%10)*1.36-1.3)
   plate.rotation.y=.084+pointer.x*.061
   plate.rotation.x=-.195-pointer.y*.058+.014*Math.sin(time)+travel*.118
   camera.updateMatrixWorld()
   for(const glyph of plate.children){
     const {rest,screen}=glyph.userData
     const projected=screen.copy(rest).project(camera)
     const dx=projected.x-pointer.x,dy=projected.y-pointer.y
     const radius=Math.hypot(dx,dy/camera.aspect)
     const wave=age>=0&&age<1.2?Math.exp(-((radius-2.55*age)**2)*22-age*2.4):0
     const lift=pressure*Math.exp(-radius*radius*9)+wave
     glyph.position.z=rest.z+lift*13+travel*Math.sin(3*projected.x+travel*3)*6
     glyph.position.y=rest.y+lift*1.65
     glyph.rotation.set(-.11*lift,.19*lift*Math.tanh(7*dx),-.023*wave)
   }
   renderer.render(scene,camera)
   canvas.parentElement.classList.add('cast-live')
 }
 const play=()=>{
   cancelAnimationFrame(frame)
   if(motion.matches||lost)canvas.parentElement.classList.remove('cast-live')
   else draw(performance.now())
 }
 const lose=()=>{lost=true;play()}
 const observer=new ResizeObserver(resize)
 const eye=new IntersectionObserver(([e])=>{active=e.isIntersecting;play()})
 resize();observer.observe(canvas);eye.observe(canvas)
 window.addEventListener('pointerdown',press,{passive:true})
 window.addEventListener('pointerup',release)
 window.addEventListener('pointercancel',release)
 window.addEventListener('blur',release)
 canvas.addEventListener('webglcontextlost',lose)
 window.addEventListener('pointermove',move,{passive:true})
 document.addEventListener('visibilitychange',play)
 motion.addEventListener('change',play)
 return ()=>{
   cancelAnimationFrame(frame);eye.disconnect();observer.disconnect()
   motion.removeEventListener('change',play);document.removeEventListener('visibilitychange',play)
   window.removeEventListener('pointermove',move);canvas.removeEventListener('webglcontextlost',lose)
   window.removeEventListener('pointerdown',press)
   window.removeEventListener('pointerup',release)
   window.removeEventListener('pointercancel',release)
   window.removeEventListener('blur',release)
   reset();silver.dispose();copper.dispose();renderer.dispose()
   if(!canvas.isConnected)renderer.forceContextLoss()
 }
}
