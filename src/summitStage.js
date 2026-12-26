import {tide} from './tide'
import {equip} from './outfit'
import {scree,silhouette} from './regolith'
import * as T from 'three'
import {aperture,blocking,tidalView,divePose,elevations,station} from './composition'
import {singularity,satellite} from './singularity'
import {finish,loadRig,clothTail} from './puppet'
import {governor,softwareGL} from './quality'
import {recordFrame} from './instruments'
import {rng,clamp} from './worlds'

const tau=2*Math.PI
function traveller(scene,u,tidal){
  const flow=new T.Vector4(),gaze=new T.Vector2(),air=new T.Color(tidal?0x9bdcff:0xffab66)
  const actor=new T.Group()
  scene.add(actor)
  function assign(root){
    const joint=n=>root.getObjectByName(n)
    const head=joint('Head'),coat=joint('Coat'),rest=coat.position.y
    equip(coat,false)
    root.traverse(n=>{if(n.isMesh)n.layers.enable(2)})
    const tail=['Ribbon','Lining'].map((name,i)=>clothTail(joint(name),i*.29,.39))
    const materials=new Set()
    root.traverse(n=>{if(n.material)materials.add(n.material)})
    materials.forEach(m=>finish(m,air,flow,gaze))
    const arms=['L','R'].map(side=>({eye:joint('Eye'+side),arm:joint('Arm'+side),
      elbow:joint('Elbow'+side),knee:joint('Knee'+side),boot:joint('Boot'+side)}))
    const brows=[joint('BrowL'),joint('BrowR'),joint('Mouth')]
    actor.add(root)
    let expression=.71,look=0
    return (t,dt,state,f,h,pose)=>{
      const {launch}=pose,twist=state.x,tilt=state.y
      const respond=1-Math.exp(-6*dt),a=u.pulse.value
      const gust=a<1?Math.exp(-(((a-.52)*7)**2)):0
      expression+=((state.look||a<1?.035:.61+.18*Math.sin(t*.52))-expression)*respond
      look+=(Number(!!state.look)-look)*respond
      const breathing=Math.sin(t*2.28)
      const wind=.62+.21*Math.sin(t*1.43)+gust*1.46+launch*1.22-twist*.16
      flow.set(t,wind,launch,twist*.18)
      gaze.set(.013*twist,.007*tilt)
      actor.visible=state.visible
      actor.scale.setScalar(f.size/h*6*aperture/3.22)
      const crouch=Math.sin(Math.min(1,launch*7)*Math.PI)
      actor.position.set(-.76*launch,station-.013-.073*crouch+1.47*launch,-6-10.5*launch**2)
      actor.rotation.set(-launch*1.16,-.66+.19*look-2.26*launch,.15*launch,'ZXY')
      head.rotation.set(-.098+tilt*.17+.053*Math.sin(.89*t)+.09*expression,
        .13+.24*twist+.21*look+.08*Math.sin(.61*t),-.055*expression+.033*breathing)
      coat.position.y=rest+.017*breathing
      coat.rotation.x=.023*breathing+.19*crouch
      for(const b of brows)b.morphTargetInfluences[b.morphTargetDictionary.Wistful]=expression
      const blink=Math.min(1,Math.abs((t+.65)%4.4-2)*10)
      for(const [i,limb] of arms.entries()){
        const sign=i?-1:1,wave=i?look:0
        limb.eye.scale.y=.024+.97*blink*(.952+.048*expression)
        limb.arm.rotation.z=sign*(-.12-.03*breathing-1.14*launch-.72*wave)
        limb.arm.rotation.x=.047*sign-.89*wave+.18*crouch
        limb.elbow.rotation.x=-.155-.94*wave+.15*wave*Math.cos(8*t)
        limb.knee.rotation.x=.04+.47*crouch+launch*(.19+.16*sign)
        limb.boot.rotation.x=-.027-.27*crouch+launch*sign*.25
      }
      for(const update of tail)update(t,dt,launch>.38,twist*.18,launch,0,wind)
    }
  }
  return assign
}

function highlands(scene,bytes,map,u,step){
  const {positions,uv,index}=elevations(bytes,step)
  scree(scene,positions,step,u)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index)
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    uniforms:{...u,albedo:{value:map}},side:T.DoubleSide,
    vertexShader:`varying vec2 st;varying vec3 p;
      void main(){p=position;st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 st;varying vec3 p;
      uniform sampler2D albedo,silhouette;
      uniform mat4 castMatrix;
      uniform float flash,standing;
      void main(){
        vec3 color=texture2D(albedo,st).rgb;
        vec2 foot=p.xz-vec2(0.,-6.);
        vec2 shadow=(castMatrix*vec4(p,1.)).xy*.5+.5;
        if(max(abs(shadow.x-.5),abs(shadow.y-.5))<.5&&foot.y>-.2){
          // Increase penumbra with distance along the ground.
          float r=.002+.005*max(0.,foot.y);
          vec2 d=vec2(r,.41*r),e=vec2(-d.y,d.x);
          float shade=texture2D(silhouette,shadow+d).r+texture2D(silhouette,shadow-d).r
                     +texture2D(silhouette,shadow+e).r+texture2D(silhouette,shadow-e).r;
          float contact=exp(-dot(foot,foot)*48.);
          color*=1.-standing*clamp(.75*contact+.178*shade,0.,.94);
        }
        // Cool shadow fill and warm facets facing the photon ring.
        vec3 slope=normalize(cross(dFdx(p),dFdy(p)));
        float lit=max(0.,dot(slope,vec3(-.4,.5,-.77)));
        color+=vec3(.12,.071,.032)*lit*sqrt(color.r)+vec3(.008,.015,.03)*(1.-lit);
        float rim=exp(-abs(p.x/p.z)*2.6);
        float air=smoothstep(12.,178.,-p.z);
        color+=vec3(.069,.087,.133)*air+vec3(.26,.117,.051)*air*rim;
        color+=flash*vec3(.48,.25,.108)*(color+.053);
        gl_FragColor=vec4(color,1.);
      }`
  }))
  scene.add(mesh)
}

// Instanced ejecta pass close to the camera during launch. No transparent planes.
function fragments(scene){
  const rand=rng(28354),count=92
  const geo=new T.DodecahedronGeometry(1,0),v=geo.attributes.position
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
    const w=1+.15*Math.cos(7*x+8*y-z)+.08*Math.sin(5*z+4*y)
    v.setXYZ(i,x*w,.71*y*w,z*w)
  }
  geo.computeVertexNormals()
  const field=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:0x413b39,roughness:.94,flatShading:true}),count)
  const temp=new T.Object3D(),orbits=[]
  for(let i=0;i<count;i++){
    const z=6+rand()**2*37,s=.00053+.004*rand()**6
    orbits.push({x:(rand()-.5)*1.53,y:(rand()-.53)*.79,z,s,angle:rand()*tau})
  }
  scene.add(field);field.frustumCulled=false
  return (t,launch)=>{
    for(const [i,{x,y,z,s,angle}] of orbits.entries()){
      temp.position.set(z*(x+.021*Math.cos(angle+t*.037)),z*(y+.025*Math.sin(angle+t*.06)),-z)
      temp.rotation.set(i+.071*t,angle+.1*t,i*.23)
      temp.scale.setScalar(s*z*(1+.7*launch))
      temp.updateMatrix();field.setMatrixAt(i,temp.matrix)
    }
    field.instanceMatrix.needsUpdate=true
  }
}

export async function summit(canvas,state,reveal,poster,motion){
  const gl=canvas.getContext('webgl2'),soft=softwareGL(gl)
  const small=canvas.clientWidth<=760,loader=new T.TextureLoader()
  const read=name=>loader.loadAsync('./cinema/'+name)
  const [map,bytes,disk,galaxy,moon]=await Promise.all([
    read('regolith.webp'),
    fetch('./cinema/relief.bin').then(r=>r.arrayBuffer()),
    state.tidal?Promise.all(['earth.webp','clouds.webp','nightmap.webp','rings.png'].map(file=>loader.loadAsync('./maps/'+file))):read(small?'horizon-medium.avif':'horizon.avif').catch(()=>read('horizon.webp')),
    read('cosmos.webp'),loader.loadAsync('./maps/moon.webp')
  ])
  if(!canvas.isConnected||motion.matches)return ()=>{}
  const renderer=new T.WebGLRenderer({canvas,context:canvas.getContext('webgl2'),alpha:false})
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1
  galaxy.wrapS=galaxy.wrapT=T.MirroredRepeatWrapping
  map.flipY=false;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1,.018,500)
  const u={clock:{value:0},pulse:{value:1},extent:{value:new T.Vector2()},pole:{value:new T.Vector2()},
    sway:{value:new T.Vector2()},radius:{value:1},approach:{value:0},flash:{value:0},standing:{value:1}}
  if(state.tidal)tide(scene,disk,galaxy,u)
  else singularity(scene,disk,galaxy,u)
  const cast=silhouette(renderer,scene,u,soft)
  highlands(scene,bytes,map,u,small||soft?2:1)
  const body=satellite(scene,moon,u),scatter=fragments(scene)
  const key=new T.DirectionalLight(0xffe8ce,2.23),rim=new T.DirectionalLight(0xffad61,7.85)
  key.position.set(-3,4,2);rim.position.set(-2,1.66,-4)
  scene.add(key,rim,new T.HemisphereLight(0xcde0ff,0x99765b,1.79))
  if(state.tidal){
    key.color.setHex(0xffead5)
    rim.color.setHex(0x89dbff)
    rim.position.set(2,2,-4)
  }
  const assign=traveller(scene,u,state.tidal)
  let dead=false,actor,lost=false,frame=0,last=0,active=true,quality=1,f,w,h,first=false
  loadRig(small||soft).then(({scene:model})=>{if(!dead)actor=assign(model)}).catch(()=>{})
  const adjust=governor(.58,soft?.73:1)
  quality=adjust(0)
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w||!h)return
    f=state.tidal?tidalView(w,h):blocking(w,h)
    const ratio=Math.min(2,devicePixelRatio,Math.sqrt((small?1080000:2420000)/(w*h)))*quality
    renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false)
    u.extent.value.set(w,h)
  }
  function draw(ms){
    if(dead||lost||!active||document.hidden||!f||motion.matches)return
    frame=requestAnimationFrame(draw)
    if(document.querySelector('dialog[open]')){last=0;return}
    const gap=last?ms-last:16,dt=clamp(gap*.001,.001,.064);last=ms
    const q=adjust(gap)
    if(q!==quality){quality=q;resize()}
    const t=u.clock.value+=dt
    const drift=u.sway.value,fall=state.start?Math.max(0,(ms-state.start)*.001):0
    const pose=divePose(fall),{zoom,pan,travel,launch}=pose
    const shift=1-Math.exp(-4.5*dt)
    drift.x+=(state.x-drift.x)*shift;drift.y+=(state.y-drift.y)*shift
    if(state.fire){u.pulse.value=0;state.fire=false}
    u.pulse.value=Math.min(1,u.pulse.value+dt*.624)
    const flash=Math.exp(-(((u.pulse.value-.49)*8)**2))
    u.flash.value=flash;u.approach.value=pan;u.standing.value=Number(!!actor&&state.visible)*(1-launch)
    const px=drift.x*.104+.034*Math.sin(t*.33),py=drift.y*.047+.013*Math.sin(t*.51)
    const scroll=clamp(scrollY/h,0,1)
    camera.position.set(px-.67*pan,py+.158*scroll+.78*launch,-travel)
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(.5*aperture/zoom))
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[8]=(1-2*f.anchor)*(1-pan)
    camera.projectionMatrix.elements[9]=2*(f.foot-.218/aperture-.5)*(1-pan)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    const centre=u.pole.value
    centre.set((f.axis*(1-pan)+.5*pan)*w+px*49,(f.focus*(1-pan)+.5*pan-.064*scroll)*h+py*68)
    u.radius.value=f.disc*.190625*zoom
    const d=69
    const screenX=f.axis+(state.tidal?(f.portrait?-.374:-.237):(f.portrait?-.342:.177))+Math.sin(t*.037)*.021
    const screenY=f.focus+(state.tidal?(f.portrait?.042:.062):(f.portrait?.094:.161))+.019*Math.cos(t*.061)
    body.position.set((screenX-f.anchor)*aperture*d*w/h,(f.foot-.218/aperture-screenY)*aperture*d,-d)
    body.rotation.set(.31,t*.026,-.29);body.scale.setScalar(.052*aperture*d*(f.portrait?.59:.86))
    body.material.uniforms.star.value.set(-.94,.54,-.63)
    key.intensity=3.36+.41*flash;rim.intensity=6.8+5.3*flash+.23*Math.sin(.59*t)
    actor?.(t,dt,state,f,h,pose);scatter(t,launch)
    cast.update(t,launch)
    renderer.render(scene,camera)
    recordFrame(canvas,renderer.info.render,ms)
    if(first!==!!actor||!canvas.dataset.live){
      first=!!actor;canvas.dataset.live='true';reveal(first)
    }
  }
  function run(){cancelAnimationFrame(frame);last=0;frame=requestAnimationFrame(draw)}
  const off=()=>{lost=true;delete canvas.dataset.live;poster();cancelAnimationFrame(frame)}
  const on=()=>{lost=false;run()}
  const ro=new ResizeObserver(()=>{resize();run()}),io=new IntersectionObserver(([e])=>{active=e.isIntersecting;run()})
  ro.observe(canvas);io.observe(canvas);resize();run()
  document.addEventListener('visibilitychange',run)
  canvas.addEventListener('webglcontextlost',off);canvas.addEventListener('webglcontextrestored',on)
  return ()=>{
    dead=true;ro.disconnect();io.disconnect();cancelAnimationFrame(frame)
    document.removeEventListener('visibilitychange',run)
    canvas.removeEventListener('webglcontextlost',off);canvas.removeEventListener('webglcontextrestored',on)
    scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()})
    for(const tex of [disk,map,galaxy,moon].flat())tex.dispose()
    cast.dispose();renderer.dispose();delete canvas.dataset.live
    if(!canvas.isConnected)renderer.forceContextLoss()
  }
}
