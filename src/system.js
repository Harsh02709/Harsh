// A shared renderer for close encounters in free flight and the orbital viewer.
import * as T from 'three'
import {bodies,silhouette} from './geometry.js'
import {fertile} from './ecology.js'

const vertexShader=`
varying vec3 point,axis;
void main(){
  point=position;
  axis=normalize(normalMatrix*normal);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const surface=`
uniform sampler2D dayMap,lightMap;
uniform bool night,ink,sea,ringed,moon,twin;
uniform vec3 tint,sibling;
uniform float spin,pitch,ringAngle;
varying vec3 point,axis;
const float pi=3.14159265;
void main(){
  vec3 n=normalize(axis), p=normalize(point);
  vec3 sun=normalize(vec3(-.87,.47,.29));
  float incidence=dot(n,sun);
  float falloff=smoothstep(-.078,.966,incidence);
  float edge=1.-clamp(n.z,0.,1.);
  float c=cos(pitch),s=sin(pitch);
  vec2 st=vec2(.5+spin+atan(p.x,p.z*c-p.y*s)/(2.*pi),.5+asin(clamp(p.y*c+p.z*s,-1.,1.))/pi);
  vec3 base=texture2D(dayMap,st).rgb;
  if(moon)base=vec3(dot(base,vec3(.31,.49,.2)));
  if(twin){
    vec3 relative=vec3(n.xy-sibling.xy,n.z);
    float along=dot(relative,sun);
    float distanceToShadow=length(relative-sun*along);
    float penumbra=smoothstep(.81,1.04,distanceToShadow/sibling.z);
    if(along<0.)falloff*=mix(.09,1.,penumbra);
  }
  if(ringed){
    float band=p.y+p.z*ringAngle;
    float shadow=smoothstep(-.28,-.17,band)*(1.-smoothstep(-.045,.01,band));
    falloff*=1.-.5*shadow;
  }
  if(ink)falloff=floor(falloff*5.)/5.;
  vec3 col=base*(.029+1.033*sqrt(falloff))+vec3(.003,.009,.023);
  if(night&&!moon)col+=texture2D(lightMap,st).rgb*max(.86-1.66*falloff,0.);
  if(sea&&!moon){
    float ocean=smoothstep(.025,.27,base.b-base.r);
    float glint=pow(max(dot(n,normalize(sun+vec3(0.,0.,1.))),0.),50.);
    col+=vec3(1.,.88,.68)*ocean*glint*.61;
  }
  float air=pow(edge,3.)*(.082+1.01*sqrt(falloff));
  col+=air*tint*(moon?.25:1.);
  if(ink)col+=tint*pow(edge,7.);
  gl_FragColor=vec4(col,1.);
}`
const ringShader=`
uniform sampler2D bands;
uniform vec3 tint;
uniform float end;
varying vec3 point,axis;
void main(){
  float d=length(point.xy);
  float u=(d-1.08)/(end-1.08);
  vec4 ring=texture2D(bands,vec2(u,.5));
  float shade=1.-.81*smoothstep(0.,.36,point.x)*(1.-smoothstep(.74,1.,abs(point.y+.32*point.x)));
  gl_FragColor=vec4(ring.rgb*tint*shade*(1.39-.48*u),ring.a);
}`

export function buildSystem(world,{day,night,profile,companion},art){
  const root=new T.Group()
  const tex=new T.CanvasTexture(day),lights=night?new T.CanvasTexture(night):tex
  const other=companion?new T.CanvasTexture(companion):tex
  const rings=profile?new T.DataTexture(new Uint8Array(profile.buffer,profile.byteOffset,profile.length),1024,1):null
  if(rings){rings.magFilter=T.LinearFilter;rings.minFilter=T.LinearFilter;rings.needsUpdate=true}
  tex.wrapS=other.wrapS=lights.wrapS=T.RepeatWrapping
  const tint=new T.Color(art?'#ff8956':world.id===2?'#62acff':fertile(world)?'#6ce0ff':world.sky).convertLinearToSRGB()
  const ringAngle=.275+.094*Math.sin(world.seed)
  const parts=[]
  const layout=bodies(world)
  layout.forEach((b,i)=>{
    const sibling=layout[1-i]??b
    const group=new T.Group()
    group.rotation.z=b.ax
    group.position.set(b.x,b.y,0)
    group.scale.setScalar(b.size)
    root.add(group)
    const geo=new T.SphereGeometry(1,112,76)
    if(b.rough){
      const v=geo.attributes.position
      for(let n=0;n<v.count;n++){
        const x=v.getX(n),y=v.getY(n),z=v.getZ(n)
        const length=1+(silhouette(b,Math.atan2(y,x),world.seed)-1)*Math.min(1,(x*x+y*y)*1.42)
        v.setXYZ(n,x*length,y*length,z*length)
      }
      geo.computeVertexNormals()
    }
    const uniforms={
      dayMap:{value:i?other:tex},lightMap:{value:lights},night:{value:!!night},tint:{value:tint},
      ink:{value:art},sea:{value:world.id===2||fertile(world)},ringed:{value:!!b.ring},
      moon:{value:i===1&&world.form==='moon'},twin:{value:world.form==='twins'},
      sibling:{value:new T.Vector3(sibling.x-b.x,sibling.y-b.y,sibling.size).divideScalar(b.size)},
      spin:{value:b.offset},pitch:{value:.16},ringAngle:{value:ringAngle}
    }
    parts.push({uniforms,b})
    const body=new T.Mesh(geo,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:surface}))
    body.scale.y=b.flat;group.add(body)
    if(b.ring&&rings){
      const disc=new T.Mesh(new T.RingGeometry(1.08,b.ring,208),new T.ShaderMaterial({
        vertexShader,fragmentShader:ringShader,side:T.DoubleSide,transparent:true,depthWrite:false,
        uniforms:{bands:{value:rings},end:{value:b.ring},tint:{value:new T.Vector3(...(i?[.88,.96,1.08]:[1.09,1.035,.94]))}}
      }))
      disc.rotation.x=-Math.acos(ringAngle)
      group.add(disc)
    }
    if(!b.rough&&world.kind!=='lunar'){
      const atmosphere=new T.Mesh(new T.SphereGeometry(1.024,88,54),new T.ShaderMaterial({
        side:T.BackSide,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
        vertexShader,uniforms:{tint:{value:tint}},
        fragmentShader:`uniform vec3 tint;varying vec3 axis;
        void main(){
          vec3 n=normalize(axis);
          float lit=.028+.48*max(0.,dot(n.xy,vec2(-.87,.47)));
          gl_FragColor=vec4(tint,lit*pow(clamp(abs(n.z)*4.62,0.,1.),5.));
        }`
      }))
      atmosphere.scale.y=b.flat;group.add(atmosphere)
    }
  })
  return {root,update(yaw,tilt){
    for(const {uniforms,b} of parts){
      uniforms.spin.value=yaw+b.offset;uniforms.pitch.value=tilt
    }
  },dispose(){
    root.removeFromParent()
    root.traverse(node=>{node.geometry?.dispose();node.material?.dispose()})
    tex.dispose();if(other!==tex)other.dispose();companion?.close?.();if(lights!==tex)lights.dispose();rings?.dispose();day.close?.();night?.close?.()
  }}
}

export function orbitView(canvas,maps,world,art){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  const px=Math.min(1440,Math.max(750,canvas.clientWidth*devicePixelRatio*1.28))
  renderer.setSize(px,px,false)
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1.2,1.2,1.2,-1.2,.1,10)
  cam.position.z=4
  const system=buildSystem(world,maps,art)
  scene.add(system.root)
  return {
    paint(yaw,tilt){system.update(yaw,tilt);renderer.render(scene,cam)},
    dispose(){system.dispose();renderer.dispose();if(!canvas.isConnected)renderer.forceContextLoss()}
  }
}

export function flightView(canvas,art){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.2,4000)
  const models=new Map()
  function clear(id){models.get(id).dispose();models.delete(id)}
  return {
    has:id=>models.has(id),
    add(world,maps){
      if(models.size>=6)clear(models.keys().next().value)
      const system=buildSystem(world,maps,art)
      scene.add(system.root);models.set(world.id,system)
    },
    resize(w,h,pixel,focus){
      renderer.setSize(w*pixel,h*pixel,false)
      cam.aspect=w/h;cam.fov=Math.atan(h/(2*focus))*360/Math.PI
      cam.updateProjectionMatrix()
    },
    draw(visible,w,h,focus,seconds){
      for(const model of models.values())model.root.visible=false
      for(const p of visible){
        const model=models.get(p.id)
        if(!model||!p.gpu)continue
        models.delete(p.id);models.set(p.id,model)
        model.root.visible=true
        const unit=p.d/focus
        model.root.position.set((p.x-w*.5)*unit,(h*.5-p.y)*unit,-p.d)
        model.root.scale.setScalar(p.r*unit)
        model.update((p.id===2?.13:.02)-seconds*.007,.16)
      }
      renderer.render(scene,cam)
    },
    dispose(){for(const model of models.values())model.dispose();models.clear();renderer.dispose();if(!canvas.isConnected)renderer.forceContextLoss()}
  }
}
