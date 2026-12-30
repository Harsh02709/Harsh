import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {companion} from './showcase.js'
import {clamp} from './worlds.js'
import {equip} from './outfit.js'

const rigs=new Map()
export function loadRig(compact=false){
  const url=compact?'./expedition-low.glb':companion.model
  // Scenes can overlap briefly during a transition. Share the immutable file,
  // then give each renderer its own geometry, joints and expression weights.
  if(!rigs.has(url))rigs.set(url,fetch(url).then(r=>{
    if(!r.ok)throw new Error('Traveller model unavailable')
    return r.arrayBuffer()
  }).catch(error=>{rigs.delete(url);throw error}))
  return rigs.get(url).then(buffer=>new GLTFLoader().parseAsync(buffer,'')).catch(error=>{
    if(compact)return loadRig()
    throw error
  })
}

// Procedural yarn in object space. Fade the weave above the pixel frequency
// instead of aliasing whenever Moth is small or the camera moves away.
export function finish(material,air,flow=new T.Vector4(0,0,0,0),gaze=new T.Vector2()){
  const knit=material.name==='Knit',cloth=material.name==='Fieldcloth'
  const reflective=material.name==='Glass'||material.name==='Brass'
  const hair=material.name==='Locks'
  const iris=material.name==='Glass',glint=material.name==='Reflection'
  if(!knit&&!cloth&&!reflective&&!hair&&!glint&&material.name!=='Porcelain')return
  material.customProgramCacheKey=()=>material.name
  material.onBeforeCompile=shader=>{
    if(iris||glint){
      // The eye joint merges sclera, iris and pupil. The original linear red
      // pigments are .88, .18 and .002 respectively. Keep the sclera fixed.
      shader.uniforms.gazeOffset={value:gaze}
      shader.vertexShader='uniform vec2 gazeOffset;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`
          #include <begin_vertex>
          #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
            transformed.xy+=gazeOffset*${iris?'(1.-step(.5,color.r))':'.76'};
          #endif
        `)
      if(glint)return
    }
    if(knit||cloth){
      shader.vertexShader='varying vec3 stitch;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n stitch=position;')
      shader.uniforms.fabricSky={value:air}
      shader.fragmentShader='uniform vec3 fabricSky;\nvarying vec3 stitch;\n'+shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',`
          #include <roughnessmap_fragment>
          vec2 uvThread=vec2(stitch.x+.36*stitch.z,stitch.y-.42*stitch.z)*${knit?'175.':'239.'};
          float twill=sin(uvThread.x+sin(uvThread.y*.5))*cos(uvThread.y);
          float resolved=1.-smoothstep(1.5,5.,length(fwidth(uvThread)));
          diffuseColor.rgb*=1.+.17*resolved*twill;
          roughnessFactor+=.08*resolved*twill;
        `).replace('#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          float nap=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);
          float backLight=smoothstep(-.24,.75,dot(normal,vec3(-.76,.58,-.31)));
          totalEmissiveRadiance+=fabricSky*nap*backLight*${knit?'.48':'.265'};
          totalEmissiveRadiance+=sqrt(diffuseColor.rgb)*nap*nap*${knit?'.135':'.062'};
        `)
    }else if(hair){
      // Crown, fringe and side wisps shear together. Keep roots, brows and
      // lashes pinned even though they share a material with the long locks.
      shader.uniforms.hairFlow={value:flow}
      shader.vertexShader='uniform vec4 hairFlow;\nvarying vec3 comb;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`
          #include <begin_vertex>
          float crown=smoothstep(1.20,1.52,position.y);
          float ends=smoothstep(.53,.79,abs(position.x))*(1.-smoothstep(.78,1.15,position.y));
          float fringe=smoothstep(.61,.72,position.z)*smoothstep(.72,.91,position.y);
          float tip=max(crown,max(ends,.56*fringe));
          float curl=sin(hairFlow.x*4.1+position.x*5.+position.y*3.);
          float drag=hairFlow.y*(.76+.24*curl)-hairFlow.w;
          vec3 lift=vec3(.047*drag,.028*curl*abs(drag)-.048*hairFlow.z,-.057*hairFlow.z);
          transformed+=tip*lift;
          comb=normalMatrix*vec3(.16+tip*drag*.32,1.,.07-.2*hairFlow.z);
        `)
      // Two shifted longitudinal highlights over the individual fibres.
      shader.uniforms.planetLight={value:air}
      shader.fragmentShader='uniform vec3 planetLight;\nvarying vec3 comb;\n'+shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',`
          #include <emissivemap_fragment>
          vec3 Vhair=normalize(vViewPosition);
          vec3 tangentHair=comb-normal*dot(normal,comb);
          tangentHair*=inversesqrt(max(1e-6,dot(tangentHair,tangentHair)));
          vec3 halfHair=normalize(Vhair+normalize(vec3(-.73,.62,-.24)));
          float vHair=dot(halfHair,tangentHair);
          float shine=.086*exp(-90.*pow(abs(vHair+.1),2.))+.054*exp(-36.*pow(abs(vHair-.24),2.));
          float edgeHair=1.-clamp(dot(normal,Vhair),0.,1.);
          totalEmissiveRadiance+=planetLight*(.7*shine+.28*edgeHair*edgeHair)*(.29+.71*max(0.,-normal.x));
          totalEmissiveRadiance+=vec3(.17,.29,.45)*edgeHair*edgeHair*max(0.,normal.x);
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
          totalEmissiveRadiance+=diffuseColor.rgb*vec3(.205,.117,.081)*wrap;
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
  geo.attributes.normal.setUsage(T.DynamicDrawUsage)
  geo.computeBoundingSphere()
  geo.boundingSphere.radius+=.9
  const count=9,length=phase ? .864 : 1.12
  const stations=Array.from({length:count+1},(_,i)=>({
    x:i*length/count,y:0,z:0,vy:0,vz:0,twist:0,spin:0,sin:0,cos:1
  }))
  // The rest curve follows the two centre lines in art/expedition.py.
  // Store cross-section coordinates once so torsion rotates the hem around
  // its own centre, preserving the authored folds and swallowtail cut.
  const samples=Array.from({length:pos.count},(_,j)=>{
    const x=rest.getX(j),t=clamp(x/length,0,1),u=t*count
    const i=Math.min(count-1,Math.floor(u))
    const dy=rest.getY(j)-.141*Math.sin(7*t)-(phase?-.032:.273)*t
    const dz=rest.getZ(j)+.127*Math.sin(7*t)+(phase?.328:.257)*t
    return {a:stations[i],b:stations[i+1],f:u-i,dy,dz}
  })
  let travel=0,previousBank=0,previousPitch=0
  return (time,dt,flight,bank,thrust,pitch,airflow=wind)=>{
    if(dt<=0)return
    const steps=Math.ceil(dt*75),h=dt/steps
    const turn=clamp((bank-previousBank)/dt,-4,4)
    const dive=clamp((pitch-previousPitch)/dt,-4,4)
    previousBank=bank;previousPitch=pitch
    for(let k=0;k<steps;k++){
      // Integrate the wave phase to avoid a snap when boost changes speed.
      travel+=h*(flight?5.1+thrust*3.1:2.6+Math.abs(airflow)*.72)
      for(let i=1;i<=count;i++){
        const t=i/count,s=stations[i],before=stations[i-1],after=stations[i+1]??s
        const gust=airflow*(.75+.25*Math.cos(time*1.38-t))
        const wave=t*5.6-travel+phase
        const force=flight?.67+.45*thrust:Math.min(1.23,Math.abs(airflow))
        const torsion=t*(force*.45*Math.cos(wave)+(flight?.48*bank+.11*turn+.09*dive:.24*gust))
        s.spin+=h*(105*(torsion-s.twist)+125*(before.twist+after.twist-2*s.twist)-10*s.spin)
        const y=t*(force*(.124*Math.sin(wave)+.053*Math.cos(2*wave))+
          (flight?-.286+.17*bank-.16*thrust-.06*pitch-.024*dive:-.09*t+.064*gust))
        const z=t*(force*.093*Math.sin(wave*.83)+(flight?.265-.172*bank+.174*thrust-.032*turn:.082*gust))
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
        s.twist+=s.spin*h
      }
    }
    for(const s of stations){s.sin=Math.sin(s.twist);s.cos=Math.cos(s.twist)}
    for(let j=0;j<pos.count;j++){
      const {a,b,f,dy,dz}=samples[j]
      const y=a.y+(b.y-a.y)*f,z=a.z+(b.z-a.z)*f
      const sin=a.sin+(b.sin-a.sin)*f,cos=a.cos+(b.cos-a.cos)*f-1
      pos.setXYZ(j,a.x+(b.x-a.x)*f,rest.getY(j)+y+dy*cos-dz*sin,rest.getZ(j)+z+dy*sin+dz*cos)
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
  const {scene:model}=await loadRig(canvas.clientWidth<280)
  if(!canvas.isConnected)return ()=>{}
  const scene=new T.Scene(),flying=action.current.mode==='fly'
  const cam=new T.PerspectiveCamera(flying?22.4:24.2,1,.1,32)
  cam.position.set(flying?0:.127,flying?1.936:2.38,flying?8.55:8.65)
  cam.lookAt(flying?0:.119,flying?1.55:1.588,0)
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.08
  const node=n=>model.getObjectByName(n)
  const head=node('Head'),coat=node('Coat'),waist=coat.position.y
  const drive=equip(coat,flying),flow=new T.Vector4(0,0,0,0),gaze=new T.Vector2()
  const materials=new Set()
  model.traverse(o=>{if(o.material)materials.add(o.material)})
  const atmosphere=action.current.air||getComputedStyle(canvas).getPropertyValue('--air').trim()
  const air=new T.Color(atmosphere||'#8791bd')
  materials.forEach(material=>finish(material,air,flow,gaze))
  const key=new T.DirectionalLight(0xffdeb5,3.38)
  key.position.set(-3.5,4,3.6)
  const rim=new T.DirectionalLight(0xb9d9ff,5.26)
  rim.position.set(2,3,-3)
  const bounce=new T.DirectionalLight(0xff8c49,2.75)
  bounce.position.set(-3,.83,-1.83)
  const sky=new T.HemisphereLight(0xe0ebff,air,1.16)
  const cold=new T.Color(0xe6efff),sun=new T.Color(0xffdeb5),fire=new T.Color(0xff8c49)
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
  const mouth=node('Mouth'),brows=['BrowL','BrowR'].map(node)
  const limbs=['L','R'].map((side,i)=>({
    eye:node('Eye'+side),boot:node('Boot'+side),arm:node('Arm'+side),
    knee:node('Knee'+side),elbow:node('Elbow'+side),sign:i?-1:1
  }))
  let wind=action.current.wind??.85
  const tails=[clothTail(node('Ribbon'),0,wind),clothTail(node('Lining'),.29,wind)]
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const initial=action.current.mode
  const grounded=!!canvas.closest('.home-mode')
  let frame=0,prev=-100,time=0,tx=0,ty=0,sad=action.current.smile?0:.84
  let nextLook=1.13,lookX=0,lookY=0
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
    if((calm&&drawn&&mode===lastMode)||ms-prev<(idle||sit||walking?31:15)||document.querySelector('dialog[open]'))return
    lastMode=mode
    const dt=clamp((ms-prev)/1000,.001,.05)
    prev=ms
    const ease=calm?1:1-Math.exp(-dt*8)
    time+=calm?0:dt
    sad+=((smile?0:.84)-sad)*ease
    mouth.morphTargetInfluences[mouth.morphTargetDictionary.Wistful]=sad
    if(action.current.air){
      air.lerp(sky.groundColor.set(action.current.air),ease)
      rim.color.copy(air).lerp(cold,.33)
      sky.color.copy(cold).lerp(air,.56)
      key.color.copy(sun).lerp(air,.24)
      bounce.color.copy(fire).lerp(air,.58)
    }
    if(action.current.light){
      const intensity=action.current.light.current
      key.position.x=(action.current.source??-1)*3.9
      rim.position.x=-(action.current.source??-1)*2.6
      key.intensity=3.38*intensity
      rim.intensity=2.1+3.16*intensity
      sky.intensity=.37+.79*intensity
      bounce.intensity=2.75*intensity
    }
    const control=steering?.current,pitch=calm?0:(control?.pitch??0)
    bank+=((calm?0:control?.bank??0)-bank)*ease
    thrust+=((calm?0:control?.thrust??Number(control?.boost??false))-thrust)*ease
    wind+=((action.current.wind??.85)-wind)*ease
    flow.set(time,calm?0:fly?.36+.8*thrust:wind,thrust,bank)
    if(fly){
      drive?.(thrust)
      rim.position.set(-source*2.6+1.7*bank,3+pitch,-3)
      rim.intensity=6.18+.83*thrust
      bounce.intensity=4.07+.46*bank
    }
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
    head.rotation.y+=((idle&&!calm?tx+.096:fly?-.24*bank:.065)+lookX*.036-head.rotation.y)*ease
    head.rotation.x+=((idle&&!calm?ty+.054*sad:fly?.15-.11*pitch:sit?-.075:-.05)-lookY*.019-head.rotation.x)*ease
    head.rotation.z=-.049*sad+.032*Math.sin(time*1.2)+.13*bank
    coat.position.y=waist+.012*breath
    coat.rotation.x=.014*breath
    if(time>=nextBlink){
      blinkStart=time
      nextBlink=time+(Math.random()<.13?.33:2.53+Math.random()*3.64)
    }
    // A quick lid close with a slower reopening. Gaze leads the head turn,
    // with tiny independent refixations during otherwise still poses.
    const age=time-blinkStart
    const blink=T.MathUtils.smoothstep(age,0,.065)*(1-T.MathUtils.smoothstep(age,.079,.211))
    if(time>nextLook){
      lookX=Math.random()*2-1;lookY=Math.random()*2-1
      nextLook=time+.8+Math.random()*2.6
    }
    const focus=1-Math.exp(-dt*24)
    const aimX=calm?0:idle?tx*3:fly?-bank:0
    const aimY=calm?0:idle?-ty*4:fly?pitch*.6:0
    gaze.x+=(clamp(.014*aimX+.005*lookX,-.016,.016)-gaze.x)*focus
    gaze.y+=(clamp(.009*aimY+.003*lookY,-.01,.01)-gaze.y)*focus
    for(const brow of brows){
      const asymmetry=brow===brows[0]?lookX:-lookX
      brow.morphTargetInfluences[brow.morphTargetDictionary.Wistful]=clamp(sad+.088*asymmetry+.12*blink,0,1)
      brow.position.y=.009*lookY-.018*blink
    }
    const gait=Math.sin(time*8.6)
    // Contact, toe-off and swing are out of phase. During swing the knee
    // bends to clear the ground before the foot reaches the next step.
    const reach=idle&&!calm?Math.max(0,Math.cos(time*.743-3.14))**10:0
    for(const {eye,boot,arm,knee,elbow,sign} of limbs){
      eye.scale.y=(1-.976*blink)*(1-.054*(1-sad)+.012*Math.cos(time*2.2)-.09*thrust)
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
    for(const tail of tails)tail(time,dt,fly,bank,thrust,pitch,wind)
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
