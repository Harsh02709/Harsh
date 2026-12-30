// A shared renderer for close encounters in free flight and the orbital viewer.
import * as T from 'three'
import {arriving,blendMaps,closeMaps,mapBytes,trimMaps} from './stream.js'
import {bodies,silhouette} from './geometry.js'
import {governor,softwareGL} from './quality.js'
import {fertile,gasGiant} from './ecology.js'

const vertexShader=`
varying vec3 point,axis,toEye,pole;
uniform float pitch;
void main(){
  pole=normalMatrix*vec3(0.,cos(pitch),sin(pitch));
  point=position;
  axis=normalize(normalMatrix*normal);
  vec4 vertex=modelViewMatrix*vec4(position,1.);
  toEye=projectionMatrix[2].w==0.?vec3(0.,0.,1.):-vertex.xyz;
  gl_Position=projectionMatrix*vertex;
}`
import {layers,recordFrame} from './instruments.js'
import {surface,ringShader,cloudShader} from './lighting.js'

function surfaces(maps){
  const {day,companion,material,night}=maps
  let detached=false
  const tex=new T.CanvasTexture(day),lights=night?new T.CanvasTexture(night):tex
  const other=companion?new T.CanvasTexture(companion):tex
  const detail=material?new T.DataTexture(material,day.width,day.height):null
  if(detail){
    detail.flipY=true;detail.wrapS=T.RepeatWrapping
    detail.magFilter=T.LinearFilter;detail.minFilter=T.LinearMipmapLinearFilter
    detail.generateMipmaps=true;detail.needsUpdate=true
  }
  tex.wrapS=other.wrapS=lights.wrapS=T.RepeatWrapping
  return {tex,other,detail,lights,width:day.width,bytes:mapBytes(maps),
    detach(){detached=true;return maps},
    dispose(){
    for(const map of new Set([tex,other,detail,lights]))map?.dispose()
    if(!detached)closeMaps(maps)
  }}
}

export function buildSystem(world,maps,art,compact=false){
  const root=new T.Group(),{profile,night}=maps
  let current=surfaces(maps),previous,blend
  const {tex,other,detail,lights}=current
  const rings=profile?new T.DataTexture(new Uint8Array(profile.buffer,profile.byteOffset,profile.length),1024,1):null
  if(rings){rings.magFilter=T.LinearFilter;rings.minFilter=T.LinearMipmapLinearFilter;rings.generateMipmaps=true;rings.needsUpdate=true}
  const tint=new T.Color(art?'#ff8956':world.id===2?'#62acff':fertile(world)?'#6ce0ff':world.sky).convertLinearToSRGB()
  const styleLight={value:new T.Vector3(1,1,1)}
  const lunar={value:false},ink={value:art}
  const ringAngle=.275+.094*Math.sin(world.seed)
  const parts=[]
  const keyLight={value:new T.Vector3(-.87,.47,.29).normalize()}
  const zAxis=new T.Vector3(0,0,1)
  const layout=bodies(world)
  layout.forEach((b,i)=>{
    const sibling=layout[1-i]??b
    const group=new T.Group()
    group.rotation.z=b.ax
    group.position.set(b.x,b.y,0)
    group.scale.setScalar(b.size)
    root.add(group)
    const geo=new T.SphereGeometry(1,compact?64:108,compact?38:64)
    if(b.rough){
      const v=geo.attributes.position
      for(let n=0;n<v.count;n++){
        const x=v.getX(n),y=v.getY(n),z=v.getZ(n)
        const length=1+(silhouette(b,Math.atan2(y,x),world.seed)-1)*Math.min(1,(x*x+y*y)*1.42)
        v.setXYZ(n,x*length,y*length,z*length)
      }
      geo.computeVertexNormals()
    }
    const localSun=keyLight.value.clone().applyAxisAngle(zAxis,-b.ax)
    const uniforms={
      gas:{value:gasGiant(world)},
      cloudsOn:{value:true},lightsOn:{value:true},reliefOn:{value:true},
      detailed:{value:!!detail&&!i},materialMap:{value:detail??tex},weather:{value:0},
      density:{value:b.rough||world.kind==='lunar'?0:world.id===2||fertile(world)?1:.43},
      keyLight,localSun:{value:localSun},flatness:{value:b.flat},outer:{value:b.ring},bands:{value:rings??tex},
      previousDay:{value:i?other:tex},previousNight:{value:lights},previousDetail:{value:detail??tex},mixLevel:{value:1},
      dayMap:{value:i?other:tex},lightMap:{value:lights},night:{value:!!night},tint:{value:tint},
      ink,lunar,sea:{value:world.id===2||fertile(world)},ringed:{value:!!b.ring&&!!rings},
      moon:{value:i===1&&world.form==='moon'},twin:{value:world.form==='twins'},
      sibling:{value:new T.Vector3(sibling.x-b.x,sibling.y-b.y,sibling.size).divideScalar(b.size)},
      spin:{value:b.offset},pitch:{value:.16},ringAngle:{value:ringAngle}
    }
    const part={uniforms,b,group,density:uniforms.density.value,hasRing:uniforms.ringed.value}
    parts.push(part)
    const body=new T.Mesh(geo,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:surface}))
    body.scale.y=b.flat;group.add(body);part.body=body
    if(detail&&uniforms.sea.value&&!i){
      const veil=new T.Mesh(geo,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:cloudShader,
        transparent:true,depthWrite:false}))
      veil.scale.set(1.006,b.flat*1.006,1.006)
      veil.renderOrder=1;group.add(veil);part.clouds=veil
    }
    if(b.ring&&rings){
      const disc=new T.Mesh(new T.RingGeometry(1.08,b.ring,compact?128:256,1),new T.ShaderMaterial({
        vertexShader,fragmentShader:ringShader,side:T.DoubleSide,transparent:true,depthWrite:false,
        uniforms:{styleLight,bands:{value:rings},outer:uniforms.outer,ringAngle:uniforms.ringAngle,localSun:uniforms.localSun,flatness:uniforms.flatness,tint:{value:new T.Vector3(...(i?[.88,.96,1.08]:[1.09,1.035,.94]))}}
      }))
      // A single, flat annulus has no overlapping front/back surfaces.
      disc.material.forceSinglePass=true
      disc.rotation.x=-Math.acos(ringAngle)
      group.add(disc);part.disc=disc
    }
    if(!b.rough&&world.kind!=='lunar'){
      const atmosphere=new T.Mesh(new T.SphereGeometry(1.047,compact?64:108,compact?32:48),new T.ShaderMaterial({
        side:T.BackSide,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
        vertexShader,uniforms:{keyLight,styleLight,tint:{value:tint}},
        fragmentShader:`uniform vec3 tint,keyLight,styleLight;varying vec3 axis,toEye;
        void main(){
          vec3 n=normalize(axis);
          float mu=dot(n,keyLight);
          float column=abs(dot(n,normalize(toEye)));
          float height=max(0.,1.047*sqrt(max(0.,1.-column*column))-1.);
          float lit=.025+.9*smoothstep(-.15,.66,mu);
          vec3 color=mix(tint,vec3(1.,.47,.2),.77*exp(-abs(mu)*14.));
          float glow=.66*exp(-height*153.)+.28*exp(-height*54.);
          gl_FragColor=vec4(color*styleLight,lit*glow*smoothstep(0.,.12,column));
        }`
      }))
      atmosphere.scale.y=b.flat;group.add(atmosphere);part.air=atmosphere
    }
  })
  return {root,parts,
  get width(){return current.width},
  get bytes(){return current.bytes+(previous?.bytes||0)},
  detach(){
    const {uniforms:u,b}=parts[0]
    return {maps:current.detach(),yaw:u.spin.value-b.offset,tilt:u.pitch.value,
      weather:u.weather.value,sun:keyLight.value.toArray()}
  },
  get blending(){return !!blend},
  sharpen(maps,now,instant){
    if(maps.day.width<=current.width){closeMaps(maps);return}
    previous?.dispose()
    previous=current
    current=surfaces(maps)
    blend=blendMaps(parts,current,now,instant?0:420)
  },
  advance(now){
    if(blend?.(now)){
      previous.dispose()
      blend=previous=null
    }
  },
  update(yaw,tilt,sun,drift=0,style){
    ink.value=style?style==='eclipse':art
    lunar.value=style==='moon'
    if(ink.value)styleLight.value.set(1.56,.56,.29)
    else if(lunar.value)styleLight.value.set(.68,1.03,1.37)
    else styleLight.value.set(1,1,1)
    if(sun)keyLight.value.fromArray(sun).normalize()
    for(const {uniforms,b,density,air,disc,clouds,body,hasRing} of parts){
      body.material.wireframe=layers.wire
      if(air)air.visible=layers.air&&!layers.wire
      if(disc){disc.visible=layers.rings;disc.material.wireframe=layers.wire}
      if(clouds)clouds.visible=layers.weather&&!layers.wire
      uniforms.ringed.value=hasRing&&layers.rings
      uniforms.density.value=layers.air?density:0
      uniforms.cloudsOn.value=layers.weather
      uniforms.lightsOn.value=layers.lights
      uniforms.reliefOn.value=layers.relief
      if(sun)uniforms.localSun.value.copy(keyLight.value).applyAxisAngle(zAxis,-b.ax)
      uniforms.spin.value=yaw+b.offset;uniforms.pitch.value=tilt;uniforms.weather.value=drift
    }
  },dispose(){
    root.removeFromParent()
    root.traverse(node=>{node.geometry?.dispose();node.material?.dispose()})
    current.dispose();previous?.dispose();rings?.dispose()
  }}
}

export function orbitView(canvas,maps,world,art,sun,mode){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  const soft=softwareGL(renderer.getContext()),budget=governor(.68,soft?.8:1)
  let last=0,pixels=0
  function resolution(){
    const now=performance.now()
    const quality=budget(last?now-last:0)
    last=now
    const next=Math.round(Math.min(1480,Math.max(456,canvas.clientWidth*devicePixelRatio*1.1))*quality)
    if(next!==pixels){pixels=next;renderer.setSize(next,next,false)}
  }
  resolution()
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1.2,1.2,1.2,-1.2,.1,10)
  cam.position.z=4
  const system=buildSystem(world,maps,art,soft)
  scene.add(system.root)
  return {
    sharpen(maps,still){system.sharpen(maps,performance.now(),still)},
    get blending(){return system.blending},
    paint(yaw,tilt,drift){resolution();system.advance(last);system.update(yaw,tilt,sun,drift,mode?.current);renderer.render(scene,cam);recordFrame(canvas,renderer.info.render,performance.now(),system.width)},
    dispose(){system.dispose();renderer.dispose();if(!canvas.isConnected)renderer.forceContextLoss()}
  }
}

export function flightView(canvas,art,mode){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.2,30000)
  const models=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const soft=softwareGL(renderer.getContext())
  function clear(id){models.get(id).dispose();models.delete(id)}
  return {
    transfer(id){
      const model=models.get(id)
      if(model)arriving.store(id,art,model.detach())
    },
    has:id=>models.has(id),
    width:id=>models.get(id)?.width??0,
    blending:id=>models.get(id)?.blending,
    add(world,maps){
      const present=models.get(world.id)
      if(present){
        present.sharpen(maps,performance.now(),reduced.matches)
        return
      }
      if(models.size>=6)clear(models.keys().next().value)
      const system=buildSystem(world,maps,art,soft)
      scene.add(system.root);models.set(world.id,system)
    },
    resize(w,h,pixel,focus){
      renderer.setSize(w*pixel,h*pixel,false)
      cam.left=-w/2;cam.right=w/2;cam.top=h/2;cam.bottom=-h/2
      cam.updateProjectionMatrix()
    },
    draw(visible,w,h,focus,seconds,sun){
      const now=performance.now()
      let largest=0
      for(const model of models.values()){
        model.root.visible=false
        model.advance(now)
      }
      for(const p of visible){
        const model=models.get(p.id)
        if(!model||!p.gpu)continue
        models.delete(p.id);models.set(p.id,model)
        model.root.visible=true
        largest=Math.max(largest,model.width)
        // Flight already projects centre and angular radius. Use a local
        // orthographic camera per frame to avoid applying perspective twice.
        model.root.position.set(p.x-w*.5,h*.5-p.y,-10000-p.d)
        model.root.scale.setScalar(p.r)
        model.update((p.id===2?.13:.02)-p.phase-seconds*.007,.16-p.elevation,sun,-seconds*.00062,mode?.current)
      }
      trimMaps(models,(soft||w<760?112:192)*1024**2)
      renderer.render(scene,cam);recordFrame(canvas,renderer.info.render,performance.now(),largest)
    },
    dispose(){for(const model of models.values())model.dispose();models.clear();renderer.dispose();if(!canvas.isConnected)renderer.forceContextLoss()}
  }
}
