import * as T from 'three'
import {rng} from './worlds.js'
import {softwareGL} from './quality.js'
import {phaseAt,terrainData} from './basin.js'
import {fullVertex,airFragment,stoneVertex,stoneFragment,lakeFragment} from './umbra.js'

function basalt(seed,eclipse,compact,uniforms){
  const {positions,baked,indices,height}=terrainData(seed,eclipse,compact)
  const ground=new T.BufferGeometry()
  ground.setAttribute('position',new T.BufferAttribute(positions,3))
  ground.setAttribute('sunlight',new T.BufferAttribute(baked,1))
  ground.setIndex(new T.BufferAttribute(indices,1))
  ground.computeVertexNormals()
  const material=new T.ShaderMaterial({uniforms,vertexShader:stoneVertex,fragmentShader:stoneFragment,side:T.DoubleSide})
  const rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1),material,compact?182:380)
  const random=rng(seed^0xf130),pose=new T.Object3D()
  for(let i=0;i<rocks.count;i++){
    const d=3+random()**2*18,side=random()>.5?1:-1
    const x=d*(eclipse?.14+side*(.35+random()*.52):(random()-.5)*1.6)
    const size=.022+random()**4*(eclipse?.69:.31)
    pose.position.set(x,height(x,d),-d)
    pose.scale.set(size*1.27,size*(eclipse?1.61:.54),size*.91)
    pose.rotation.set(.44*random(),6.28*random(),side*random()*.35)
    pose.updateMatrix()
    rocks.setMatrixAt(i,pose.matrix)
  }
  return [new T.Mesh(ground,material),rocks]
}

export function overlook(canvas,world,eclipse,light){
  if(navigator.connection?.saveData)return
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false})
  if(!gl)return
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const soft=softwareGL(gl),compact=soft||innerWidth<780
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.08,135)
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false})
  const loader=new T.TextureLoader(),textures=[]
  let live=true,pending=0,failed=false,frame,last,seconds=0,dirty=true
  function fail(){
    if(!live)return
    failed=true
    canvas.style.opacity='0'
    light.current=1
    cancelAnimationFrame(frame)
  }
  renderer.debug.onShaderError=fail
  function map(path,tile=false){
    pending++
    const image=loader.load('./'+path+'.webp',()=>{pending--;dirty=true},undefined,fail)
    image.wrapS=T.RepeatWrapping
    if(tile)image.wrapT=T.RepeatWrapping
    textures.push(image)
    return {value:image}
  }
  const sea=eclipse?new T.WebGLRenderTarget(2,2):null
  const mirror=camera.clone()
  const uniforms={
    seconds:{value:0},size:{value:new T.Vector2()},centre:{value:new T.Vector2()},
    exposure:{value:1},phase:{value:0},longitude:{value:.097+.086*rng(world.seed)()},
    eclipse:{value:eclipse},spaceMap:map('cinema/cosmos'),regolith:map('maps/moon',true),
    reflected:{value:sea?.texture}
  }
  if(!eclipse)Object.assign(uniforms,{oceans:map('maps/earth'),cities:map('maps/nightmap'),cirrus:map('maps/clouds')})
  else Object.assign(uniforms,{oceans:uniforms.spaceMap,cities:uniforms.spaceMap,cirrus:uniforms.spaceMap})
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    vertexShader:fullVertex,fragmentShader:airFragment,uniforms,depthTest:false,depthWrite:false
  }))
  sky.frustumCulled=false;sky.renderOrder=-2
  // The lake uses the same field of view and a camera mirrored about y=0.
  // Its colour pass samples the vertically inverted image at rippled UVs.
  let lake
  if(eclipse){
    lake=new T.Mesh(new T.PlaneGeometry(190,90).rotateX(-Math.PI/2).translate(0,0,-45),new T.ShaderMaterial({
      vertexShader:stoneVertex,fragmentShader:lakeFragment,uniforms,depthWrite:false
    }))
    lake.renderOrder=-1
    scene.add(lake)
  }
  const aim=new T.Vector2(),cursor=new T.Vector2()
  const track=e=>{
    if(motion.matches||e.target.closest?.('header,button,dialog'))return
    aim.set(e.clientX/innerWidth-.5,.5-e.clientY/innerHeight)
  }
  let rocks,reflectionTime=-1
  function paint(now){
    if(!live||failed||document.hidden||pending)return
    if(document.querySelector('dialog[open]'))return
    if(!dirty&&(motion.matches||now-last<(soft?81:32)))return
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(!width||!height)return
    if(!rocks){
      rocks=basalt(world.seed,eclipse,compact,uniforms)
      scene.add(...rocks)
    }
    const dt=Math.min(.09,(now-(last??now))*.001)
    last=now
    const still=motion.matches
    if(!still)seconds+=dt
    if(dirty){
      const dpr=Math.min(devicePixelRatio,compact?1.38:1.6,(soft?800:1900)/Math.max(width,height))
      renderer.setSize(width*dpr,height*dpr,false)
      uniforms.size.value.set(canvas.width,canvas.height)
      camera.aspect=width/height;camera.updateProjectionMatrix()
      mirror.projectionMatrix.copy(camera.projectionMatrix)
      sea?.setSize(Math.ceil(canvas.width*.5),Math.ceil(canvas.height*.5))
      reflectionTime=-1
      dirty=false
    }
    cursor.lerp(aim,1-Math.exp(-dt*4.6))
    const t=still?8:seconds
    const {offset,sun,rise}=phaseAt(still&&eclipse?2.3:t,eclipse)
    const x=still?0:cursor.x*.48+Math.sin(t*.28)*.067
    camera.position.set(x,1.85+(still?0:cursor.y*.23+Math.sin(t*.36)*.031),0)
    uniforms.centre.value.set((camera.aspect<1?.672:.699)-x*.074,.556+rise*(camera.aspect<1?.143:.177))
    uniforms.phase.value=offset;uniforms.seconds.value=t;uniforms.exposure.value=sun
    light.current=eclipse?.29+.71*sun:.82+.18*rise
    if(lake&&t-reflectionTime>.064){
      reflectionTime=t
      lake.visible=false
      mirror.position.set(x,-camera.position.y,0)
      renderer.setRenderTarget(sea)
      renderer.render(scene,mirror)
      renderer.setRenderTarget(null)
      lake.visible=true
    }
    renderer.render(scene,camera)
    if(!failed&&canvas.style.opacity!=='1')canvas.style.opacity='1'
  }
  function draw(now){
    if(!live||failed||document.hidden)return
    try{paint(now)}catch{fail()}
    if(!failed&&(!motion.matches||dirty||pending))frame=requestAnimationFrame(draw)
  }
  function restart(){cancelAnimationFrame(frame);dirty=true;last=null;frame=requestAnimationFrame(draw)}
  const resize=new ResizeObserver(restart)
  resize.observe(canvas)
  canvas.addEventListener('webglcontextlost',fail)
  document.addEventListener('visibilitychange',restart)
  window.addEventListener('pointermove',track,{passive:true})
  motion.addEventListener('change',restart)
  restart()
  return ()=>{
    live=false;light.current=1
    cancelAnimationFrame(frame)
    resize.disconnect()
    canvas.removeEventListener('webglcontextlost',fail)
    document.removeEventListener('visibilitychange',restart)
    window.removeEventListener('pointermove',track)
    motion.removeEventListener('change',restart)
    for(const child of scene.children){child.geometry.dispose();if(child.isInstancedMesh)child.dispose()}
    for(const material of new Set(scene.children.map(o=>o.material)))material.dispose()
    textures.forEach(map=>map.dispose())
    sea?.dispose();renderer.dispose()
    if(!canvas.isConnected)renderer.forceContextLoss()
  }
}
