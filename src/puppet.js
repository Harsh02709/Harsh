import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {companion} from './showcase.js'
import {clamp} from './worlds.js'

let binary
function loadRig(){
  // Scenes can overlap briefly during a transition. Share the immutable file,
  // then give each renderer its own geometry, joints and expression weights.
  binary??=fetch(companion.model).then(r=>{
    if(!r.ok)throw new Error('Traveller model unavailable')
    return r.arrayBuffer()
  }).catch(error=>{binary=null;throw error})
  return binary.then(buffer=>new GLTFLoader().parseAsync(buffer,''))
}

// Procedural yarn in object space. Fade the weave above the pixel frequency
// instead of aliasing whenever Moth is small or the camera moves away.
export function finish(material,air){
  const knit=material.name==='Knit',cloth=material.name==='Fieldcloth'
  const reflective=material.name==='Glass'||material.name==='Brass'
  const hair=material.name==='Locks'
  if(!knit&&!cloth&&!reflective&&!hair&&material.name!=='Porcelain')return
  material.customProgramCacheKey=()=>material.name
  material.onBeforeCompile=shader=>{
    if(knit||cloth){
      shader.vertexShader='varying vec3 stitch;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n stitch=position;')
      shader.fragmentShader='varying vec3 stitch;\n'+shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          vec2 uvThread=vec2(stitch.x+.36*stitch.z,stitch.y-.42*stitch.z)*${knit?'175.':'239.'};
          float twill=sin(uvThread.x+sin(uvThread.y*.5))*cos(uvThread.y);
          float resolved=1.-smoothstep(1.5,5.,length(fwidth(uvThread)));
          diffuseColor.rgb*=1.+.17*resolved*twill;
          roughnessFactor+=.08*resolved*twill;
        `)
    }else if(hair){
      // Two shifted longitudinal highlights over the individual fibre geometry.
      shader.uniforms.planetLight={value:air}
      shader.fragmentShader='uniform vec3 planetLight;\n'+shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          vec3 Vhair=normalize(vViewPosition);
          vec3 tangentHair=normalize(vec3(.16,1.,.07)-normal*dot(normal,vec3(.16,1.,.07)));
          vec3 halfHair=normalize(Vhair+normalize(vec3(-.73,.62,-.24)));
          float vHair=dot(halfHair,tangentHair);
          float shine=.086*exp(-90.*pow(abs(vHair+.1),2.))+.054*exp(-36.*pow(abs(vHair-.24),2.));
          float edgeHair=1.-clamp(dot(normal,Vhair),0.,1.);
          totalEmissiveRadiance+=planetLight*(shine+.085*edgeHair*edgeHair)*(.38+.62*max(0.,-normal.x));
        `)
    }else if(reflective){
      // A broad reflected sky and a narrow atmospheric edge in the eyes
      // and polished fittings. The horizon shifts with the head and pack.
      shader.uniforms.planetLight={value:air}
      shader.fragmentShader='uniform vec3 planetLight;\n'+shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          vec3 skyRay=reflect(-normalize(vViewPosition), normal);
          float horizon=1.-smoothstep(.02,.15,abs(skyRay.y+.28));
          vec3 skyTint=mix(planetLight,vec3(.56,.77,1.),smoothstep(-.34,.31,skyRay.y));
          totalEmissiveRadiance+=skyTint*(.018+.104*horizon+max(0.,skyRay.y)*.058);
        `)
    }else{
      // Subtle warm grazing translucency complements the baked cheek tint.
      shader.fragmentShader=shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          float wrap=max(0.,(dot(normal,normalize(vec3(-.62,.58,.54)))+.52)/1.52);
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(.137,.066,.048)*wrap;
          float graze=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(.29,.095,.06)*graze*graze;
        `)
    }
  }
}

// Two damped ribbons. The neck is pinned, adjacent stations pull on one
// another and the outer stations lag behind steering and changes in speed.
// Substeps no longer than 1/75 s keep the response stable during slow frames.
export function clothTail(mesh,phase,wind){
  const geo=mesh.geometry,pos=geo.attributes.position,rest=pos.clone()
  pos.setUsage(T.DynamicDrawUsage)
  const count=9,length=phase ? .864 : 1.12
  const stations=Array.from({length:count+1},(_,i)=>({x:i*length/count,y:0,z:0,vy:0,vz:0}))
  return (time,dt,flight,bank,thrust,pitch)=>{
    const steps=Math.ceil(dt*75),h=dt/steps
    for(let k=0;k<steps;k++){
      for(let i=1;i<=count;i++){
        const t=i/count,s=stations[i],before=stations[i-1],after=stations[i+1]??s
        const gust=wind*(.75+.25*Math.cos(time*1.38-t))
        const wave=t*5.6-time*(flight?6.1+thrust*2:2.6+Math.abs(wind)*.72)+phase
        const force=flight?1:Math.min(1.23,Math.abs(wind))
        const y=t*(force*(.124*Math.sin(wave)+.053*Math.cos(2*wave))+
          (flight?-.286+.17*bank-.16*thrust-.06*pitch:-.09*t+.064*gust))
        const z=t*(force*.093*Math.sin(wave*.83)+(flight?.265-.172*bank+.174*thrust:.082*gust))
        s.vy+=h*((y-s.y)*178+(before.y+after.y-2*s.y)*246-s.vy*13)
        s.vz+=h*((z-s.z)*157+(before.z+after.z-2*s.z)*232-s.vz*12)
      }
      // Inextensible strip. Limit the transverse displacement of each link,
      // then recover its longitudinal component from its rest length.
      const ds=length/count
      for(let i=1;i<=count;i++){
        const s=stations[i],a=stations[i-1]
        const dy=s.y+s.vy*h-a.y,dz=s.z+s.vz*h-a.z
        const m=Math.min(1,.94*ds/Math.max(1e-6,Math.hypot(dy,dz)))
        const y=a.y+m*dy,z=a.z+m*dz
        s.vy=(y-s.y)/h;s.vz=(z-s.z)/h
        s.x=a.x+Math.sqrt(ds*ds-m*m*(dy*dy+dz*dz))
        s.y=y;s.z=z
      }
    }
    for(let j=0;j<pos.count;j++){
      const x=rest.getX(j),u=clamp(x/length*count,0,count)
      const i=Math.min(count-1,Math.floor(u)),f=u-i
      const a=stations[i],b=stations[i+1]
      const y=a.y+(b.y-a.y)*f,z=a.z+(b.z-a.z)*f
      pos.setXYZ(j,x+(a.x+(b.x-a.x)*f)-u*length/count,rest.getY(j)+y,rest.getZ(j)+z)
    }
    pos.needsUpdate=true
    geo.computeVertexNormals()
  }
}

function grounding(){
  // Transparent elliptical occlusion directly under the boots or seated coat.
  const shade=new T.Mesh(new T.PlaneGeometry(1.35,.19),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.003,.005,.012,.57*pow(1.-min(1.,dot(v,v)),2.));}`
  }))
  shade.renderOrder=-1
  return shade
}

export async function puppet(canvas,action,ready){
  const {scene:model}=await loadRig()
  if(!canvas.isConnected)return ()=>{}
  const scene=new T.Scene(),flying=action.current.mode==='fly'
  const cam=new T.PerspectiveCamera(flying?22.4:24.2,1,.1,32)
  cam.position.set(flying?0:.127,flying?1.936:2.38,flying?8.55:8.65)
  cam.lookAt(flying?0:.119,flying?1.55:1.588,0)
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.08
  const materials=new Set()
  model.traverse(o=>{if(o.material)materials.add(o.material)})
  const atmosphere=action.current.air||getComputedStyle(canvas).getPropertyValue('--air').trim()
  const air=new T.Color(atmosphere||'#8791bd')
  materials.forEach(material=>finish(material,air))
  const key=new T.DirectionalLight(0xffdeb5,3.38)
  key.position.set(-3.5,4,3.6)
  const rim=new T.DirectionalLight(0xb9d9ff,5.26)
  rim.position.set(2,3,-3)
  const bounce=new T.DirectionalLight(0xff8c49,2.75)
  bounce.position.set(-3,.83,-1.83)
  const sky=new T.HemisphereLight(0xe0ebff,air,1.16)
  const cold=new T.Color(0xe6efff)
  const source=action.current.source??-1
  key.position.x=source*3.9
  rim.position.x=-source*2.6
  rim.color.lerp(air,.64)
  sky.color.lerp(air,.56)
  bounce.color.lerp(air,.58)
  key.color.lerp(air,.24)
  if(flying){
    key.intensity=1.89
    rim.intensity=6.18
    bounce.intensity=4.07
  }
  const centre=new T.Group(),shade=grounding()
  centre.add(model)
  centre.position.y=flying?1.55:0
  scene.add(centre,key,rim,bounce,sky,shade)
  const node=n=>model.getObjectByName(n)
  const expression=['Mouth','BrowL','BrowR'].map(node)
  const head=node('Head'),coat=node('Coat'),waist=coat.position.y
  const limbs=['L','R'].map((side,i)=>({
    eye:node('Eye'+side),boot:node('Boot'+side),arm:node('Arm'+side),
    knee:node('Knee'+side),elbow:node('Elbow'+side),sign:i?-1:1
  }))
  const wind=action.current.wind??.85
  const tails=[clothTail(node('Ribbon'),0,wind),clothTail(node('Lining'),.29,wind)]
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const initial=action.current.mode
  const grounded=!!canvas.closest('.home-mode')
  let frame=0,prev=-100,time=0,tx=0,ty=0,sad=action.current.smile?0:.84
  let angle=flying?Math.PI+.073:initial==='seated'?-.48:initial==='idle'?-.325:-1.02
  let bank=0,thrust=0,nextBlink=2.38,blinkStart=-1,visible=true,drawn=false,lastMode
  const pointer=e=>{
    tx=clamp((e.clientX/innerWidth-.62)*.53,-.33,.242)
    ty=(e.clientY/innerHeight-.5)*.29
  }
  function resize(){
    const size=clamp(Math.ceil(canvas.clientWidth*Math.min(devicePixelRatio,2)*1.16),144,864)
    renderer.setSize(size,size,false)
    drawn=false
  }
  function render(ms){
    if(!visible||document.hidden)return
    frame=requestAnimationFrame(render)
    const {mode,smile,steering}=action.current
    const idle=mode==='idle',sit=mode==='seated',fly=mode==='fly'
    const walking=mode==='walk'||mode==='jump',calm=motion.matches
    if((calm&&drawn&&mode===lastMode)||ms-prev<(idle||sit?31:15)||document.querySelector('dialog[open]'))return
    lastMode=mode
    const dt=clamp((ms-prev)/1000,.001,.05)
    prev=ms
    const ease=calm?1:1-Math.exp(-dt*8)
    time+=calm?0:dt
    sad+=((smile?0:.84)-sad)*ease
    for(const part of expression)part.morphTargetInfluences[part.morphTargetDictionary.Wistful]=sad
    if(action.current.air){
      air.lerp(sky.groundColor.set(action.current.air),ease)
      rim.color.copy(air).lerp(cold,.33)
      sky.color.copy(cold).lerp(air,.56)
    }
    const control=steering?.current,pitch=calm?0:(control?.pitch??0)
    bank+=((calm?0:control?.bank??0)-bank)*ease
    thrust+=((calm?0:Number(control?.boost??false))-thrust)*ease
    const target=fly?Math.PI+.073-bank*.23:walking?-1.02:sit?-.48:-.325
    angle+=(target-angle)*ease
    centre.rotation.order='ZXY'
    centre.rotation.y=angle
    centre.rotation.z=fly?-bank*.53+.053*Math.sin(time*2.93):0
    centre.rotation.x=fly?-1.006-.05*Math.sin(time*3.1)+pitch*.134-thrust*.089:0
    model.position.y=fly?-1.55:walking?.042*Math.abs(Math.sin(time*9)):0
    shade.visible=sit||mode==='walk'||(idle&&grounded)
    shade.position.y=sit?.832:0
    const breath=Math.sin(time*2.12)+.28*Math.sin(time*3.36)
    head.rotation.y+=((idle&&!calm?tx+.096:.065)-head.rotation.y)*ease
    head.rotation.x+=((idle&&!calm?ty+.054*sad:fly?.15:sit?-.075:-.05)-head.rotation.x)*ease
    head.rotation.z=-.049*sad+.032*Math.sin(time*1.2)
    coat.position.y=waist+.012*breath
    coat.rotation.x=.014*breath
    if(time>=nextBlink){
      blinkStart=time
      nextBlink=time+(Math.random()<.13?.33:2.53+Math.random()*3.64)
    }
    const blink=Math.sin(Math.PI*clamp((time-blinkStart)/.179,0,1))**2
    const gait=Math.sin(time*8.6)
    // Contact, toe-off and swing are out of phase. During swing the knee
    // bends to clear the ground before the foot reaches the next step.
    const reach=idle&&!calm?Math.max(0,Math.cos(time*.743-3.14))**10:0
    for(const {eye,boot,arm,knee,elbow,sign} of limbs){
      eye.scale.y=(1-.976*blink)*(1-.054*(1-sad)+.012*Math.cos(time*2.2))
      boot.rotation.order=arm.rotation.order='ZXY'
      const swing=Math.max(0,sign*Math.cos(time*8.6))
      const lift=sign<0?reach:0
      if(fly){
        boot.rotation.x=.026+sign*.245*Math.sin(time*3+.54)
        boot.rotation.z=-sign*.166
        arm.rotation.x=-.302+sign*.132*Math.sin(time*3)
        arm.rotation.z=sign*(-1.204-.108*Math.sin(time*3)+bank*sign*.23)
        if(knee)knee.rotation.x=.21+.16*sign*Math.sin(time*3)
        if(elbow)elbow.rotation.x=-.13-.039*sign*Math.sin(time*3)
      }else{
        boot.rotation.x=walking?.46*sign*gait-.16*swing:sit?-1.425+.035*sign:-.05*sign
        arm.rotation.x=walking?-.43*sign*gait:sit?-.287-.035*sign:.068*sign+.015*breath-.32*lift
        arm.rotation.z=sign*(mode==='jump'?-.94:-.142-.025*Math.sin(time*2)-.1*lift)
        if(knee)knee.rotation.x=walking?.052+.538*swing:sit?1.203-.143*sign+.056*Math.sin(time*2.84):.041
        if(elbow)elbow.rotation.x=walking?-.29+.126*sign*gait:sit?-.998:-.167-.76*lift
      }
    }
    for(const tail of tails)tail(time,dt,fly,bank,thrust,pitch)
    renderer.render(scene,cam)
    drawn=true
    if(ready){ready();ready=null}
  }
  function start(){
    cancelAnimationFrame(frame)
    drawn=false
    frame=requestAnimationFrame(render)
  }
  const resizeWatch=new ResizeObserver(resize)
  const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start()})
  resizeWatch.observe(canvas)
  visibility.observe(canvas)
  resize()
  window.addEventListener('pointermove',pointer,{passive:true})
  document.addEventListener('visibilitychange',start)
  motion.addEventListener('change',start)
  start()
  return ()=>{
    cancelAnimationFrame(frame)
    resizeWatch.disconnect()
    visibility.disconnect()
    window.removeEventListener('pointermove',pointer)
    document.removeEventListener('visibilitychange',start)
    motion.removeEventListener('change',start)
    shade.geometry.dispose()
    shade.material.dispose()
    model.traverse(o=>o.geometry?.dispose())
    materials.forEach(m=>m.dispose())
    renderer.dispose()
    if(!canvas.isConnected)renderer.forceContextLoss()
  }
}
