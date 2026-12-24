import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {companion} from './data'
import {clamp} from './worlds'

export async function puppet(canvas,action,ready){
  const scene=new T.Scene()
  const cam=new T.OrthographicCamera(-1.62,1.62,1.62,-1.62,.1,50)
  cam.position.set(.13,1.97,9)
  cam.lookAt(.13,1.36,0)
  const {scene:model}=await new GLTFLoader().loadAsync(companion.model)
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  const size=Math.min(760,Math.max(176,Math.ceil(canvas.clientWidth*devicePixelRatio*1.24)))
  renderer.setSize(size,size,false)
  const key=new T.DirectionalLight(0xfff1de,3.35)
  key.position.set(-4,6,4)
  const rim=new T.DirectionalLight(0x88cfff,6)
  rim.position.set(3,2,-5)
  scene.add(model,key,rim,new T.HemisphereLight(0xe2ebff,0x666a89,1.62))
  const node=n=>model.getObjectByName(n)
  const expression=['Mouth','BrowL','BrowR'].map(node).filter(o=>o?.morphTargetDictionary?.Wistful!==undefined)
  let sad=1
  const head=node('Head'),coat=node('Coat')
  const ribbons=[node('Ribbon'),node('Lining')].filter(Boolean)
  const originals=ribbons.map(m=>m.geometry.attributes.position.clone())
  let frame=0,prev=-100,tx=0,ty=0,angle=-.28
  const pointer=e=>{tx=(e.clientX/innerWidth-.7)*.44;ty=(e.clientY/innerHeight-.5)*.25}
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  window.addEventListener('pointermove',pointer,{passive:true})
  function render(ms){
    frame=requestAnimationFrame(render)
    const {mode,smile}=action.current,idle=mode==='idle'
    if(!canvas.offsetWidth||document.hidden||ms-prev<(idle?40:24))return
    prev=ms
    sad+=((smile?0:1)-sad)*(motion.matches?1:.21)
    for(const part of expression)part.morphTargetInfluences[part.morphTargetDictionary.Wistful]=sad
    const time=motion.matches?0:ms/1000
    const fly=mode==='fly',walking=mode==='walk'||mode==='jump'
    const target=fly?Math.PI:walking?-1.15:-.28
    angle+=(target-angle)*(motion.matches?1:.18)
    model.rotation.y=angle
    model.rotation.x=fly?-.4:0
    model.position.y=fly?.18:walking?.042*Math.abs(Math.sin(time*9)):0
    if(head){
      head.rotation.y+=((idle?tx:.04)-head.rotation.y)*.14
      head.rotation.x+=((idle?clamp(ty+.083*sad-.036,-.14,.14):-.07)-head.rotation.x)*.16
      head.rotation.z=-.05*sad+.036*Math.sin(time*1.2)
    }
    if(coat)coat.position.y=.68+.013*Math.sin(time*2.4)
    for(const side of ['L','R']){
      const sign=side==='L'?1:-1
      const eye=node('Eye'+side),boot=node('Boot'+side),arm=node('Arm'+side)
      if(eye)eye.scale.y=1-.94*Math.pow(Math.max(0,Math.cos(time*1.42+2)),160)
      if(boot)boot.rotation.x=walking?.61*sign*Math.sin(time*9):fly?.36+.14*sign*Math.sin(time*4):0
      if(arm){
        arm.rotation.x=walking?-.5*sign*Math.sin(time*9):.02
        arm.rotation.z=sign*(fly?-1.12:mode==='jump'?-.95:-.2-.04*Math.sin(time*2))
      }
    }
    ribbons.forEach((mesh,i)=>{
      const pos=mesh.geometry.attributes.position,src=originals[i]
      for(let j=0;j<pos.count;j++){
        const x=src.getX(j)
        pos.setY(j,src.getY(j)+x*.095*Math.sin(x*6-time*4+i*.2))
        pos.setZ(j,src.getZ(j)+x*.085*Math.cos(x*4-time*3))
      }
      pos.needsUpdate=true
    })
    renderer.render(scene,cam)
    if(ready){ready();ready=null}
  }
  frame=requestAnimationFrame(render)
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('pointermove',pointer)
    model.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer.dispose();if(!canvas.isConnected)renderer.forceContextLoss()}
}


