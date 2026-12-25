import * as T from 'three'
import {address,system,spiral,ellipse} from './cartography.js'
import {rng,clamp,worlds} from './worlds.js'

// All stars and guides share a depth buffer. Only resize, selection and
// navigation invalidate the chart, so a reader can browse at zero idle draws.
export function chart(canvas,marker,select,lost){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(42,1,.1,110)
  const pointer=new Map(),point=new T.Vector3(),origin=new T.Vector3()
  const home=()=>({yaw:0,pitch:.68,zoom:1})
  let view=home(),frame=0,size,focus,items=[],sites=[],stage,down,drag,span
  const clear=()=>{
    stage?.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()})
    if(stage)scene.remove(stage)
  }
  function swarm(points,tint,distance){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('tint',new T.Float32BufferAttribute(tint,3))
    g.setAttribute('diameter',new T.Float32BufferAttribute(distance,1))
    const m=new T.ShaderMaterial({
      uniforms:{scale:{value:1}},
      vertexShader:`attribute vec3 tint; attribute float diameter;
        varying vec3 radiance; uniform float scale;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(diameter*scale/max(1.,-p.z),1.,240.);
          radiance=tint;
        }`,
      fragmentShader:`varying vec3 radiance;
        void main(){
          vec2 p=gl_PointCoord-.5;
          float d=dot(p,p)*4.;
          float halo=max(0.,1.-d);
          gl_FragColor=vec4(radiance,halo*halo/(1.+9.*d));
        }`,
      transparent:true,depthWrite:false,blending:T.AdditiveBlending
    })
    stage.add(new T.Points(g,m))
  }
  function populate(systems){
    clear()
    stage=new T.Group();scene.add(stage)
    const random=rng(582),haze=[],tint=[],diameter=[],lines=[]
    function star(loc,c,d){haze.push(...loc);tint.push(...c);diameter.push(d)}
    for(let i=0;i<7800;i++){
      const back=i<1700,r=.32+random()*8.3,a=spiral(i%4,r,(random()-.5)*.85)
      if(back||systems){
        star([(random()-.5)*45,(random()-.5)*18,(random()-.5)*45],[.35,.47,.66],.035+random()**6*.11)
      }else{
        const diffuse=i%5===0
        star([Math.cos(a)*r,(random()-.5)*1.17,Math.sin(a)*r],
          r<2.3?[.61,.34,.17]:i%3?[.19,.38,.65]:[.34,.3,.54],diffuse?.2+random()*.54:.03+random()*.065)
      }
    }
    function track(spec){
      for(let j=0;j<96;j++)lines.push(...ellipse(spec,j*Math.PI/48),...ellipse(spec,(j+1)*Math.PI/48))
    }
    if(systems){
      for(const {id} of items)track(system(id))
    }else{
      for(const radius of [2,4,6,8])track({centre:[0,0,0],tilt:0,radius})
    }
    const path=new T.BufferGeometry()
    path.setAttribute('position',new T.Float32BufferAttribute(lines,3))
    stage.add(new T.LineSegments(path,new T.LineBasicMaterial({color:0x94badc,transparent:true,opacity:systems?.31:.14})))
    const cores=systems?[0,8,9].map(id=>system(id).centre):[[0,0,0]]
    for(const [k,loc] of cores.entries()){
      star(loc,[1,.47,.21],k?2.9:5.8)
      star(loc,[1,.75,.47],k?1:2)
      star(loc,[1,1,1],k?.52:1)
    }
    const planets=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
      new T.MeshStandardMaterial({roughness:.85}),items.length)
    const dummy=new T.Object3D()
    sites=items.map(({id,sky,high},i)=>{
      const loc=address(id,systems)
      const c=new T.Color(sky).lerp(new T.Color(high),.28)
      star(loc,c.toArray(),systems?1.5:.72)
      dummy.position.fromArray(loc)
      dummy.scale.setScalar(systems?([4,5].includes(id)?.28:.162):.097)
      dummy.updateMatrix();planets.setMatrixAt(i,dummy.matrix)
      planets.setColorAt(i,c)
      return dummy.position.clone()
    })
    stage.add(planets)
    swarm(haze,tint,diameter)
  }
  const light=new T.DirectionalLight(0xfff1d9,3.6)
  light.position.set(-4,7,5)
  scene.add(light,new T.HemisphereLight(0xcddfff,0x48466d,1.54))
  function render(){
    frame=0
    const {width:w,height:h}=size=canvas.getBoundingClientRect()
    if(!w||!h)return
    const density=Math.min(devicePixelRatio,1.65)
    if(canvas.width!==Math.floor(w*density)||canvas.height!==Math.floor(h*density))
      renderer.setSize(w*density,h*density,false)
    eye.aspect=w/h
    const {zoom,yaw,pitch}=view
    const distance=25*Math.max(1,h/w)/zoom
    const selected=sites[items.findIndex(w=>w.id===focus)]
    origin.copy(selected).multiplyScalar(clamp((zoom-1)*1.14,0,1))
    eye.position.setFromSphericalCoords(distance,Math.PI/2-pitch,yaw).add(origin)
    eye.lookAt(origin)
    eye.updateProjectionMatrix()
    stage.children.at(-1).material.uniforms.scale.value=canvas.height*1.3
    renderer.render(scene,eye)
    point.copy(selected).project(eye)
    marker.style.left=(50+50*point.x)+'%'
    marker.style.top=(50-50*point.y)+'%'
    marker.hidden=Math.abs(point.x)>.98||Math.abs(point.y)>.98
  }
  const request=()=>{if(stage&&!frame)frame=requestAnimationFrame(render)}
  function control(action){
    if(action===0)view=home()
    else view.zoom=clamp(view.zoom*action,.83,3.6)
    request()
  }
  const onWheel=e=>{e.preventDefault();control(Math.exp(-.0017*clamp(e.deltaY,-300,300)))}
  const gap=()=>{const [a,b]=pointer.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  function start(e){
    canvas.setPointerCapture(e.pointerId)
    pointer.set(e.pointerId,e)
    down=e;drag=pointer.size>1
    if(drag)span=gap()
  }
  function move(e){
    const prev=pointer.get(e.pointerId)
    if(!prev)return
    pointer.set(e.pointerId,e)
    drag||=Math.hypot(e.x-down.x,e.y-down.y)>5
    if(pointer.size>1){
      const d=gap()
      if(span&&d)control(d/span)
      span=d
    }else if(drag){
      view.yaw-=(e.x-prev.x)*.009
      view.pitch=clamp(view.pitch+(e.y-prev.y)*.008,-1.49,1.49)
      request()
    }
  }
  function end(e){
    if(!pointer.delete(e.pointerId)||drag||e.type!=='pointerup'||!size)return
    let best=e.pointerType==='touch'?24:16,id
    const box=canvas.getBoundingClientRect()
    sites.forEach((v,i)=>{
      point.copy(v).project(eye)
      const d=Math.hypot((point.x+1)*box.width*.5+box.left-e.x,(1-point.y)*box.height*.5+box.top-e.y)
      if(point.z<1&&d<best){best=d;id=items[i].id}
    })
    if(id!==undefined)select(id)
  }
  const observer=new ResizeObserver(request)
  observer.observe(canvas)
  const events={pointerdown:start,pointermove:move,pointerup:end,pointercancel:end,lostpointercapture:end,wheel:onWheel,webglcontextlost:lost}
  for(const [key,fn] of Object.entries(events))canvas.addEventListener(key,fn,{passive:false})
  let mode
  return {
    control,
    update(ids,systems,active){
      focus=active
      if(mode!==systems||ids!==items.map(w=>w.id).join(',')){
        items=ids.split(',').map(id=>worlds[id])
        if(mode!==systems)view=home()
        mode=systems;populate(mode)
      }
      request()
    },
    release(){
      for(const [key,fn] of Object.entries(events))canvas.removeEventListener(key,fn)
      observer.disconnect();cancelAnimationFrame(frame);clear();renderer.dispose()
    }
  }
}
