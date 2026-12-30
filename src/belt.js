import {flightAssets} from './flightAssets'
import * as T from 'three'
import {buildSystem} from './system'
import {rng,clamp} from './worlds'
import {governor,softwareGL} from './quality'
import {motionAudio} from './audio'

// Planetary umbra in the ring plane. Transform the star and a grain to
// unit-sphere space to account for the oblate primary's shorter polar axis.
const shadow=`
  uniform vec3 ringSun,shadowRay;
  uniform mat3 oblate;
  float sunlight(vec3 centre){
    vec3 p=oblate*centre;
    float along=max(0.,dot(-p,shadowRay));
    vec3 nearest=p+along*shadowRay;
    return smoothstep(.936,1.071,dot(nearest,nearest));
  }`

function illumination(disc,flat,sun){
  const inverse=new T.Matrix4().copy(disc.matrixWorld).invert()
  const local=sun.clone().transformDirection(inverse)
  const oblate=new T.Matrix3().setFromMatrix4(disc.matrix)
  oblate.premultiply(new T.Matrix3().set(1,0,0,0,1/flat,0,0,0,1))
  return {ringSun:{value:local},oblate:{value:oblate},
    shadowRay:{value:local.clone().applyMatrix3(oblate).normalize()}}
}

// Angularly fixed stars and a reference sun. Remove the camera translation
// so the panorama has no parallax during radius changes or ring crossings.
function background(scene,sun,refresh){
  const texture=new T.TextureLoader().load('./cinema/cosmos.webp',()=>{
    dome.visible=true;refresh()
  })
  texture.wrapS=T.RepeatWrapping
  const dome=new T.Mesh(new T.SphereGeometry(1,48,28),new T.ShaderMaterial({
    uniforms:{sky:{value:texture},sun:{value:sun}},
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec2 st;varying vec3 direction;
      void main(){
        st=uv;direction=position;
        vec3 ray=mat3(viewMatrix)*position;
        gl_Position=projectionMatrix*vec4(ray,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:`uniform sampler2D sky;uniform vec3 sun;
      varying vec2 st;varying vec3 direction;
      void main(){
        vec3 field=texture2D(sky,st).rgb;
        vec3 p=normalize(direction)-sun;
        float d=dot(p,p);
        vec3 corona=vec3(1.,.58,.29)*(.00039/(.0001+d)+.004/(.017+d));
        vec3 light=vec3(1.,.92,.8)*(1.-smoothstep(.000038,.000068,d));
        gl_FragColor=vec4(field*vec3(.58,.69,.91)+corona+light,1.);
      }`
  }))
  dome.frustumCulled=false;dome.visible=false;dome.renderOrder=12
  scene.add(dome)
  return ()=>{dome.geometry.dispose();dome.material.dispose();texture.dispose()}
}

// Normalised coordinates in the primary disc. The shader advances individual
// ice grains with angular velocity proportional to inverse radius^(3/2).
function grains(seed,outer,profile,light,soft){
  const random=rng(seed),positions=[]
  for(let i=0;i<(soft?28000:innerWidth<700?36000:74000);i++){
    const u=random()
    if(Math.abs(u-.634)<.006||Math.abs(u-.845)<.004)continue
    if(profile[Math.floor(u*1024)*4+3]<random()*235)continue
    positions.push(1.08+u*(outer-1.08),random()*Math.PI*2,(random()-.5)*.036*random())
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:{value:0},...light},
    vertexShader:shadow+`uniform float time;varying float alpha;
    void main(){
      float r=position.x,a=position.y+time*.23*inversesqrt(r*r*r);
      vec3 centre=vec3(r*cos(a),r*sin(a),position.z);
      vec4 p=modelViewMatrix*vec4(centre,1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(.46/max(.001,-p.z),.65,5.);
      alpha=(.09+.91*sunlight(centre))*(1.-smoothstep(.31,1.09,-p.z))*smoothstep(.005,.045,-p.z)*(.35+.27*cos(position.y*873.));
    }`,
    fragmentShader:`varying float alpha;
      void main(){gl_FragColor=vec4(.96,.86,.69,alpha*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));}`
  })
  const particles=new T.Points(geometry,material)
  particles.frustumCulled=false
  return particles
}
// The larger chunks share the dust's density profile and angular law.
// Each tumbles about its own centre. The orbital gaps remain navigable.
function fragments(seed,outer,profile,time,light,soft){
  const rand=rng(seed^9381),offsets=[]
  for(let i=0;i<(soft?920:2100);i++){
    const u=rand()
    if(Math.abs(u-.634)<.008||Math.abs(u-.845)<.006||profile[4*Math.floor(u*1024)+3]<rand()*235)continue
    offsets.push(1.08+u*(outer-1.08),rand()*6.283,(rand()-.5)*.091,.0008+.0051*rand()**4)
  }
  const base=new T.IcosahedronGeometry(1,0)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',base.attributes.position)
  geometry.setAttribute('normal',base.attributes.normal)
  geometry.setAttribute('orbit',new T.InstancedBufferAttribute(new Float32Array(offsets),4))
  geometry.instanceCount=offsets.length/4
  const material=new T.ShaderMaterial({
    uniforms:{time,...light},
    vertexShader:shadow+`
      attribute vec4 orbit;
      uniform float time;
      varying vec3 lit;
      void main(){
        float r=orbit.x,a=orbit.y+time*.23*inversesqrt(r*r*r);
        vec3 centre=vec3(cos(a)*r,sin(a)*r,orbit.z);
        float theta=orbit.y*18.+(.38+orbit.w*110.)*time;
        mat2 spin=mat2(cos(theta),sin(theta),-sin(theta),cos(theta));
        vec3 p=position*vec3(1.,.56,.83);
        p*=.91+.19*sin(dot(position,vec3(21.,13.,7.))+orbit.y*43.);
        p.xz=spin*p.xz;
        vec3 n=normalize(normal/vec3(1.,.56,.83));
        n.xz=spin*n.xz;
        float light=sunlight(centre)*max(0.,dot(n,ringSun));
        float frost=pow(max(0.,dot(n,normalize(ringSun+vec3(.25,.93,.12)))),8.);
        vec4 eye=modelViewMatrix*vec4(centre+p*orbit.w,1.);
        gl_Position=projectionMatrix*eye;
        lit=(vec3(.11,.15,.21)+vec3(.86,.83,.76)*light*(1.+.6*frost))*(.72+.21*cos(orbit.y*37.));
      }`,
    fragmentShader:`varying vec3 lit;void main(){gl_FragColor=vec4(lit,1.);}`
  })
  const ice=new T.Mesh(geometry,material)
  ice.frustumCulled=false
  return ice
}

export function mountBelt(canvas,world,art,maps,input,mode){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true}),scene=new T.Scene()
  const soft=softwareGL(renderer.getContext())
  const system=buildSystem(world,maps,art,soft),body=system.parts[0],disc=body.disc
  if(!disc){system.dispose();renderer.dispose();throw Error('Missing ring profile')}
  scene.add(system.root)
  const cam=new T.PerspectiveCamera(68,1,.0012,30)
  const eye=new T.Vector3(),look=new T.Vector3(),sun=new T.Vector3(-.87,.47,.29).normalize()
  const worldSun=sun.clone(),normal=new T.Vector3(0,0,1)
  disc.updateWorldMatrix(true,false)
  normal.transformDirection(disc.matrixWorld)
  const light=illumination(disc,body.b.flat,worldSun)
  const ice=grains(world.seed,body.b.ring,maps.profile,light,soft)
  disc.add(ice,fragments(world.seed,body.b.ring,maps.profile,ice.material.uniforms.time,light,soft))
  const adapt=governor(.57,soft?.73:1),keys=new Set(),low=matchMedia('(prefers-reduced-motion: reduce)')
  let frame,lastRadius,lastLift,lastAngle,last,angle=1.82,time=0,height=input.lift,radius=input.radius,quality=adapt(0),drag
  const materials=flightAssets(art,{
    width:()=>system.width,
    blending:()=>system.blending,
    add(_,maps){
      system.sharpen(maps,performance.now(),low.matches||input.paused)
      lastRadius=null
    }
  },canvas.clientWidth<760)
  const releaseSky=background(scene,worldSun,()=>{lastRadius=null})
  const resize=()=>{
    lastRadius=null
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const ratio=quality*Math.min(1.6,devicePixelRatio,Math.sqrt(1700000/(w*h)))
    renderer.setSize(w*ratio,h*ratio,false)
    cam.aspect=w/h;cam.fov=w<h?84:66;cam.updateProjectionMatrix()
  }
  function down(e){
    if(e.target.closest('input,button')||!/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code))return
    e.preventDefault();keys.add(e.code)
  }
  const up=e=>keys.delete(e.code)
  const reset=()=>{keys.clear();drag=null}
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]}
  canvas.onpointermove=e=>{
    if(!drag)return
    input.angle+=(drag[0]-e.clientX)*.006
    input.lift=clamp(input.lift+(drag[1]-e.clientY)*.0018,-.4,.4)
    drag=[e.clientX,e.clientY]
  }
  canvas.onlostpointercapture=reset
  const key=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
  let lastView
  const draw=now=>{
    frame=requestAnimationFrame(draw)
    const elapsed=now-(last??now);last=now
    if(document.hidden||document.querySelector('dialog[open]'))return
    if(system.width<2048)materials.load(world.id,420)
    if(system.blending){system.advance(now);lastRadius=null}
    if(lastView!==mode?.current){lastView=mode?.current;lastRadius=null}
    if(input.paused&&lastRadius===input.radius&&lastLift===input.lift&&lastAngle===input.angle&&!keys.size&&Math.abs(input.lift-height)<.0002&&Math.abs(input.radius-radius)<.0002&&Math.abs(1.82+time*.122+input.angle-angle)<.0002)return
    const q=adapt(elapsed)
    if(q!==quality){quality=q;resize()}
    const dt=Math.min(.075,elapsed*.001),k=low.matches?1:1-Math.exp(-dt*5)
    if(!input.paused)time+=dt
    input.angle+=dt*(key('KeyD','KeyA')+key('ArrowRight','ArrowLeft'))
    input.lift=clamp(input.lift+dt*.31*key('ArrowUp','ArrowDown'),-.4,.4)
    input.radius=clamp(input.radius+dt*.32*key('KeyS','KeyW'),.04,.98)
    const range=canvas.parentElement.querySelector('input')
    if(range&&document.activeElement!==range)range.value=Math.round(input.radius*100)
    const target=1.82+time*.122+input.angle
    input.bank=clamp(target-angle,-1,1)
    input.thrust=input.paused?0:.54
    angle+=(target-angle)*k;height+=(input.lift-height)*k;radius+=(input.radius-radius)*k
    motionAudio(input.bank,input.thrust)
    const a=angle,r=1.08+(body.b.ring-1.08)*radius
    const offset=cam.aspect<1?.22:.53
    eye.set(r*Math.cos(a),r*Math.sin(a),height)
    look.set(eye.x-Math.cos(a-offset),eye.y-Math.sin(a-offset),height*(1-1/r)-.10)
    cam.position.copy(eye.applyMatrix4(disc.matrixWorld))
    cam.up.copy(normal);cam.lookAt(look.applyMatrix4(disc.matrixWorld))
    cam.rotateZ(-.095-input.bank*.11);cam.updateMatrixWorld()
    system.update(time*.004,.16,null,-.00087*time,lastView)
    body.uniforms.keyLight.value.copy(sun.copy(worldSun).transformDirection(cam.matrixWorldInverse))
    ice.material.uniforms.time.value=time
    renderer.render(scene,cam)
    lastRadius=input.radius;lastAngle=input.angle;lastLift=input.lift
  }
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',reset)
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize()
  frame=requestAnimationFrame(draw)
  return ()=>{
    window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',reset)
    canvas.onpointerdown=canvas.onpointermove=canvas.onlostpointercapture=null
    observer.disconnect();cancelAnimationFrame(frame);releaseSky();materials.dispose();system.dispose();renderer.dispose()
    if(!canvas.isConnected)renderer.forceContextLoss()
  }
}
