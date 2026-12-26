import {clearance} from './scout.js'
import * as T from 'three'
import {deepPasses} from './observation.js'
import {exposure} from './deepSky.js'
import {valley} from './valley.js'
import {framing} from './horizon.js'
import {rng} from './worlds.js'
import {recordFrame} from './instruments'
import {governor,softwareGL} from './quality.js'
import {corona,storm,curtain,rings,solarProbe,sphere} from './skyOptics.js'

// Only the current exposure owns GPU geometry. Map decoding is deferred
// until the visitor actually selects a pass that needs it.
const maps={
  ...Object.fromEntries(Object.keys(deepPasses).map(event=>[event,[]])),
  'Copper moon':['moon'],'Dark lens':['cosmos'],
  'Lunar relay':['moon'],
  'Ring passage':['saturn','rings','moon'],
  'Twin transit':['neptune','mars'],
  'Solar fleet':[],Eclipse:['moon'],Lightning:[],Aurora:[],Comet:['moon'],'Meteor shower':[]
}

function dustStream(rand,time,shower){
  const geometry=new T.BufferGeometry(),spawn=[]
  const count=shower?27:1750
  for(let i=0;i<count;i++)spawn.push(rand(),rand(),rand(),rand())
  geometry.setAttribute('seed',new T.Float32BufferAttribute(spawn,4))
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3))
  const mat=new T.ShaderMaterial({
    blending:T.AdditiveBlending,depthWrite:false,transparent:true,uniforms:{time,shower:{value:shower}},
    vertexShader:`
      attribute vec4 seed;
      uniform float time;
      uniform bool shower;
      varying float alpha;
      varying vec3 tint;
      void main(){
        float t=fract(seed.x+time*(shower?.32+.22*seed.y:.16+.085*seed.y));
        vec3 p=vec3(0.);
        float size=1.;
        if(shower){
          vec2 radiant=vec2(1.45,1.92)+vec2(seed.w-.5,seed.x-.5)*1.24;
          vec2 spread=vec2(-6.3+6.33*seed.z,-4.05+1.63*seed.w);
          float d=.09+t*(.99-.10*t);
          #ifdef TRAIL
            d-=position.x*(.067+.123*seed.y);
            radiant+=normalize(vec2(spread.y,-spread.x))*position.y*.0049*(1.-position.x);
          #endif
          p=vec3(radiant+spread*d,t*.89-.52-seed.y*1.2);
          p.y-=.21*d*d;
          alpha=pow(sin(3.14159*t),3.);
          #ifdef TRAIL
            alpha*=1.-position.x;
          #endif
          size=7.+seed.y*9.;
        }else{
          float fan=seed.y+seed.w-1.;
          p=vec3(.085+t*3.,.02+t*(.85+fan*.48)+t*t*(.22+fan*.53),t*(seed.z-.5)*1.2);
          alpha=(1.-t)*(.3+.61*seed.w);
          size=1.7+3.1*seed.y;
        }
        tint=mix(vec3(.46,.75,1.),vec3(1.,.85,.61),step(.8,seed.z));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=size*340./-eye.z;
      }`,
    fragmentShader:`
      varying float alpha;
      varying vec3 tint;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(tint,alpha*pow(max(0.,1.-d),2.));
      }`
  })
  const points=new T.Points(geometry,mat)
  points.frustumCulled=false
  if(!shower)return points
  // The same individual launch times and trajectories drive the tails.
  const tail=new T.InstancedBufferGeometry()
  tail.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(spawn),4))
  tail.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,0,1,0,1,1,0,1,-1,0],3))
  tail.setIndex([0,1,2,0,2,3]);tail.instanceCount=count
  const streak=mat.clone()
  streak.uniforms.time=time;streak.side=T.DoubleSide
  streak.defines={TRAIL:1}
  streak.fragmentShader='varying float alpha; varying vec3 tint; void main(){gl_FragColor=vec4(tint,alpha);}'
  const tails=new T.Mesh(tail,streak)
  tails.frustumCulled=false;points.add(tails)
  return points
}
function build(root,event,assets,seed){
  const spin={value:0},time={value:0},rand=rng(seed),phase=rand()*6.28
  if(event in deepPasses)return exposure(root,event,assets,rand,time)
  if(event==='Lightning'){
    root.add(storm(time,phase))
    return t=>{time.value=t}
  }
  if(event==='Eclipse'){
    const sun=corona(time),moon=sphere(assets.moon,spin)
    moon.material.uniforms.sun.value.set(.12,.06,-1).normalize()
    moon.scale.setScalar(.57);sun.position.z=-.43
    root.add(sun,moon)
    return t=>{
      time.value=t;moon.position.set(.11*(t-11),.006*(t-11),.61)
      spin.value=t*.005
    }
  }
  if(event==='Aurora'){
    root.add(curtain(time,0,phase),curtain(time,1,phase))
    return t=>{time.value=t}
  }
  if(event==='Meteor shower'){
    root.add(dustStream(rand,time,true))
    return t=>{time.value=t}
  }
  if(event==='Comet'){
    const comet=sphere(assets.moon,spin),rock=comet.geometry.attributes.position
    for(let i=0;i<rock.count;i++){
      const x=rock.getX(i),y=rock.getY(i),z=rock.getZ(i)
      const k=1+.11*Math.cos(6*x+3*z)*Math.sin(7*y)+.04*Math.sin(18*x-7*z)
      rock.setXYZ(i,x*k,y*k*.82,z*k*.75)
    }
    comet.geometry.computeVertexNormals()
    comet.scale.setScalar(.115)
    const stream=dustStream(rand,time,false)
    root.add(comet,stream)
    return t=>{
      time.value=t;comet.rotation.set(t*.44,t*.74,.28)
      comet.position.set(.55-.11*t,.19-t*.035,Math.sin(t*.12)*2.3)
      stream.position.copy(comet.position)
    }
  }
  if(event==='Solar fleet'){
    const main=solarProbe(),ships=[main,main.clone(),main.clone()]
    root.add(...ships)
    return t=>{
      ships.forEach((m,i)=>{
        const u=t*.24+i*2.094
        m.position.set(.75*Math.cos(u)+t*.063-.68,.67*Math.sin(u),2.6+Math.cos(u+.3)*2)
        m.rotation.set(-.27+.23*Math.sin(t*.5),Math.sin(u+.45)*.8,.39*Math.cos(u+.4))
        m.scale.setScalar(.39)
      })
    }
  }
  if(event==='Lunar relay'){
    const lunar=sphere(assets.moon,spin),craft=solarProbe()
    root.add(lunar,craft)
    return t=>{
      spin.value=.216+.0019*t
      lunar.position.set(-.53+t*.045,-.31+.59*Math.sin(.078*t),0)
      lunar.rotation.z=.21
      lunar.material.uniforms.sun.value.set(-.86,.54,.32).normalize()
      // Keep the relay below the upper chrome at first light. It crosses
      // the terminator, silhouettes against the disc and clears the limb.
      craft.position.set((t-11)*.108,.14-.024*t,1.49+.41*Math.sin(t*.145))
      craft.rotation.set(.23*Math.sin(t*.29)-.2,Math.cos(.33*t)*.59,.36*Math.cos(.22*t))
      craft.scale.setScalar(.171)
    }
  }
  if(event==='Twin transit'){
    const ice=sphere(assets.neptune,spin),rust=sphere(assets.mars,{value:.47})
    root.add(ice,rust);rust.scale.setScalar(.377)
    return t=>{
      spin.value=t*.007;ice.rotation.z=.29;rust.rotation.y=-t*.11
      ice.position.x=.17-t*.015
      rust.position.set((t-11)*.121,.36-.033*t,1.71+.7*Math.sin(t*.14))
    }
  }
  const gas=sphere(assets.saturn,spin,assets.rings)
  gas.add(rings(assets.rings));gas.scale.setScalar(.69);root.add(gas)
  const moons=[sphere(assets.moon,spin),sphere(assets.moon,spin)]
  moons[0].scale.setScalar(.133);moons[1].scale.setScalar(.084);gas.add(...moons)
  return t=>{
    spin.value=t*.014
    gas.position.y=-.57+.57*Math.sin(t*.114)
    gas.rotation.set(.34+.08*Math.sin(t*.23),0,.27,'ZXY')
    moons.forEach((m,i)=>{
      const u=.31+t*(i?.24:.39)+3.14*i,r=i?2.57:1.92
      m.position.set(Math.cos(u)*r,Math.sin(u)*(.74-i*1.1),Math.sin(u)*r)
    })
  }
}

function release(group){
  const resources=new Set()
  group.traverse(n=>{if(n.geometry)resources.add(n.geometry);if(n.material)resources.add(n.material)})
  resources.forEach(r=>r.dispose());group.clear()
}
export function observatory(canvas,world,site){
  const {seed}=world
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false})
  const camera=new T.PerspectiveCamera(48,1,.06,1030),scene=new T.Scene(),root=new T.Group()
  const random=rng(seed^0xc038),tilt=world.id===2?0:(random()-.5)*.32
  const longitude=world.id===2?0:(random()-.5)*.28
  const sun=new T.DirectionalLight(0xffc387,3.8),rim=new T.DirectionalLight(0x92c2ff,2.2)
  sun.position.set(-4,2,-2);rim.position.set(2,1,2)
  scene.add(sun,rim,new T.HemisphereLight(0xbddcff,0x3f4161,.81),root)
  const gl=renderer.getContext(),soft=softwareGL(gl)
  const cache={},loader=new T.TextureLoader(),adapt=governor(.5,soft?.64:1)
  let lastDraw=0
  let last,animate,disposed=false,actor,previousEye=''
  function texture(name){
    if(cache[name])return cache[name]
    const url=name==='basalt'?'./basalt.webp':name==='cosmos'?'./cinema/cosmos.webp':'./maps/'+name+(name==='rings'?'.png':'.webp')
    const map=loader.load(url,()=>{
      if(!disposed)stage.dirty=true
    },undefined,()=>{map.userData.failed=true;stage.dirty=true})
    map.name=name
    return cache[name]=map
  }
  const landscape=valley(scene,world,site,texture)
  const {platform,u,life}=landscape
  const point=e=>{
    if(!life||matchMedia('(prefers-reduced-motion: reduce)').matches)return
    life.pointer.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
  }
  const leave=()=>life?.pointer.set(9,9)
  if(life){
    window.addEventListener('pointermove',point)
    window.addEventListener('pointerleave',leave)
  }
  import('./lookout').then(async({lookout})=>{
    if(disposed)return
    actor=await lookout(platform,site)
    if(disposed)release(platform)
    else stage.dirty=true
  }).catch(()=>{})
  const stage={
    dirty:true,
    touchWater(x,y,t){
      const ray=new T.Raycaster()
      ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),camera)
      const hit=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3())
      if(landscape.dry||!hit||hit.z < -76||hit.z>0)return false
      u.impact.value.set(hit.x,hit.z,t)
      stage.dirty=true
      return true
    },
    draw(event,t,eye,w,h,dt,mode=0,menu=0,step=0){
      const changed=event!==last||stage.dirty
      stage.dirty=false
      const now=performance.now()
      if(event!==last){
        u.impact.value.z=-100
        release(root);last=event;animate=null
      }
      if(!maps[event])return false
      if(!animate){
        const loaded=maps[event].map(texture)
        if(loaded.every(m=>m.image)){
          animate=build(root,event,cache,seed)
          root.rotation.set(0,longitude,tilt)
        }
      }
      if(maps[event].some(name=>cache[name].userData.failed)){
        renderer.clear()
        return false
      }
      const quality=adapt(changed||dt>1500||!lastDraw?0:now-lastDraw)
      lastDraw=now
      const dpr=Math.min(1.55,devicePixelRatio,1780/Math.max(w,h))*quality
      const cw=Math.round(w*dpr),ph=Math.round(h*dpr)
      if(canvas.width!==cw||canvas.height!==ph)renderer.setSize(cw,ph,false)
      const {fov,aspect,yaw,pitch,altitude,z}=framing(w,h,eye,mode)
      camera.fov=T.MathUtils.radToDeg(fov)*(1-.068*menu)
      camera.aspect=aspect
      camera.updateProjectionMatrix()
      camera.projectionMatrix.elements[8]=-(aspect<.85?.442:.368)*menu
      camera.projectionMatrix.elements[9]=(aspect<.85?-.19:.012)*menu
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      camera.position.set(-eye.x*2.1+menu*.56,altitude+.076*menu,z+.084*menu)
      if(eye.scout){
        const p=camera.position
        p.x+=eye.east;p.z-=eye.forward;p.y+=eye.lift
        p.y=Math.max(p.y,clearance(p.x,p.z,p.y,landscape.height,world.id===20)*eye.scout)
      }
      camera.rotation.set(pitch-.153*(eye.scout||0),yaw,0,'YXZ')
      // Every celestial body is farther away than the intervening ridge.
      const scale=Math.min(.103,.18*aspect)*365*(event==='Lunar relay'?1.12:1)
      const wide=event==='Meteor shower'||event==='Aurora'||event==='Lightning'
      root.scale.setScalar(wide?68:scale)
      root.position.set(0,wide?112:105,-365)
      root.visible=!!animate
      animate?.(t)
      u.timelapse.value=event==='Star trails'?t*.061:0
      u.solar.value=event==='Eclipse'||event==='Solar flare'?0:1
      u.night.value=event in deepPasses?.94:event==='Meteor shower'||event==='Aurora'?.8:event==='Eclipse'?.95*Math.exp(-(((t-11)*.37)**2)):.08
      const flash=event==='Meteor shower'?Math.max(...[2.52,8.3,14.6,19.3].map(x=>Math.exp(-(((t-x)*4.8)**2)))):0
      u.flash.value=flash
      sun.color.set(site.terrain==='lava'?0xff763c:site.ice?0xffdfbc:0xffbd84)
      sun.intensity=3.48-1.25*u.night.value+.9*flash
      rim.intensity=2.12+4.86*flash+menu*1.03
      platform.visible=eye.travel<.155
      const base=Math.tan((aspect<.85?29:24)*Math.PI/180)
      platform.position.set((aspect<.85?.58:.46)*base*aspect*4.2-(aspect<.85?.041:.38)*menu,4.5-4.2*base*(.36+(aspect<.85?.27:.056)*menu),-4.2)
      actor?.(t,eye.x,menu,step,!canvas.closest('.no-traveller'),flash)
      const key=[eye.zoom,eye.x,eye.y,eye.travel,eye.rise,mode,eye.scout,eye.east,eye.forward,eye.lift].map(k=>k.toFixed(4)).join()
      landscape.draw(renderer,camera,t,cw,ph,dpr,changed||key!==previousEye,quality)
      recordFrame(canvas,renderer.info.render)
      previousEye=key
      return true
    },
    dispose(){
      window.removeEventListener('pointermove',point)
      window.removeEventListener('pointerleave',leave)
      disposed=true;release(scene);landscape.dispose();Object.values(cache).forEach(tex=>tex.dispose())
      renderer.dispose()
      if(!canvas.isConnected)renderer.forceContextLoss()
    }
  }
  return stage
}
