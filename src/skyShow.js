import * as T from 'three'
import {rng} from './worlds.js'
import {governor} from './quality.js'
import {corona,storm,curtain,rings,solarProbe,sphere} from './skyOptics.js'

// Only the current exposure owns GPU geometry. Map decoding is deferred
// until the visitor actually selects a pass that needs it.
const maps={
  'Lunar relay':['moon'],
  'Ring passage':['saturn','rings','moon'],
  'Twin transit':['neptune','mars'],
  'Solar fleet':[],Eclipse:['moon'],Lightning:[],Aurora:[],Comet:['moon'],'Meteor shower':[]
}

function dustStream(rand,time,shower){
  const geometry=new T.BufferGeometry(),spawn=[]
  const count=shower?32:3200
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
        float t=fract(seed.x+time*(.16+.085*seed.y));
        vec3 p=vec3(0.);
        float size=1.;
        if(shower){
          vec2 radiant=vec2(1.1,.96);
          vec2 spread=vec2(-6.+10.*seed.z,-2.6+1.76*seed.w);
          float d=.18+t*.87;
          #ifdef TRAIL
            d-=position.x*(.038+.13*seed.y);
            radiant+=normalize(vec2(spread.y,-spread.x))*position.y*.006*(1.-position.x);
          #endif
          p=vec3(radiant+spread*d,t*4.-1.-seed.y*4.);
          alpha=pow(sin(3.14159*t),3.);
          #ifdef TRAIL
            alpha*=1.-position.x;
          #endif
          size=5.+seed.y*6.;
        }else{
          float fan=seed.y+seed.w-1.;
          p=vec3(.085+t*3.,.02+t*(.85+fan*.48)+t*t*(.22+fan*.53),t*(seed.z-.5)*1.2);
          alpha=(1.-t)*(.3+.61*seed.w);
          size=1.7+3.1*seed.y;
        }
        tint=mix(vec3(.46,.75,1.),vec3(1.,.85,.61),step(.8,seed.z));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=size*10./-eye.z;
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
      lunar.position.set(.11-t*.015,.08*Math.sin(.13*t),0)
      lunar.rotation.z=.21
      craft.position.set((t-10)*.093,.46-.038*t,2.7+1.62*Math.sin(t*.145))
      craft.rotation.set(.23*Math.sin(t*.29)-.2,Math.cos(.33*t)*.59,.36*Math.cos(.22*t))
      craft.scale.setScalar(.324)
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
    gas.rotation.set(.32+.12*Math.sin(t*.23),0,.34,'ZXY')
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
export function observatory(canvas,seed,home=false){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  const camera=new T.PerspectiveCamera(40,1,.1,80),scene=new T.Scene(),root=new T.Group()
  // A seeded orbital inclination and phase give each station a repeatable
  // viewpoint. Leave the Earth shot aligned with the Himalayan ridge.
  const random=rng(seed^0xc038),tilt=home?0:(random()-.5)*.43
  const longitude=home?0:(random()-.5)*.32
  const sun=new T.DirectionalLight(0xffecd0,3.8),rim=new T.DirectionalLight(0x8abfff,3)
  sun.position.set(-4,3,2);rim.position.set(2,1,-2)
  scene.add(sun,rim,new T.HemisphereLight(0xbddcff,0x3f4161,1.42),root)
  const cache={},loader=new T.TextureLoader(),adapt=governor(.62)
  let last,animate,disposed=false
  function texture(name){
    if(cache[name])return cache[name]
    const map=loader.load('./maps/'+name+(name==='rings'?'.png':'.webp'),()=>{
      if(!disposed)stage.dirty=true
    })
    map.name=name
    return cache[name]=map
  }
  const stage={
    dirty:true,
    draw(event,t,eye,w,h,dt){
      stage.dirty=false
      if(event!==last){
        release(root);last=event;animate=null
        renderer.clear()
      }
      if(!maps[event])return false
      if(!animate){
        const loaded=maps[event].map(texture)
        if(loaded.some(m=>!m.image))return false
        animate=build(root,event,cache,seed)
        root.rotation.set(0,longitude,tilt)
      }
      const dpr=Math.min(1.8,devicePixelRatio,2048/Math.max(w,h))*adapt(dt)
      const ch=Math.round(.66*h),cw=Math.round(w*dpr),ph=Math.round(ch*dpr)
      if(canvas.width!==cw||canvas.height!==ph){
        renderer.setSize(cw,ph,false)
        canvas.style.height=ch+'px'
      }
      const r=Math.min(h*.154,w*.274)
      const x=w*(.5+eye.x),y=h*((w<h&&h<725?.351:.316)+eye.y)
      // A view offset puts the optical axis above the landscape horizon.
      camera.setViewOffset(w,h,w/2-x,h/2-y,w,ch)
      const distance=h*.5/(r*Math.tan(20*Math.PI/180))
      camera.position.set(-eye.x*2,eye.y*2,distance/eye.zoom)
      camera.lookAt(0,0,0)
      animate(t)
      renderer.render(scene,camera)
      return true
    },
    dispose(){
      disposed=true;release(root);Object.values(cache).forEach(tex=>tex.dispose())
      renderer.dispose()
      if(!canvas.isConnected)renderer.forceContextLoss()
    }
  }
  return stage
}
