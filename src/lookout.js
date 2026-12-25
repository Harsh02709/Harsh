import {equip} from './outfit.js'
import * as T from 'three'
import {loadRig,clothTail,finish} from './puppet.js'

// Feet, shadow and ledge share an origin in the valley's coordinate system.
export async function lookout(platform,site){
  const {scene:traveller}=await loadRig(true)
  const wind=site.wind||.16,flow=new T.Vector4(),blue=new T.Color('#acd3ff')
  equip(traveller.getObjectByName('Coat'),false)
  const materials=new Set()
  traveller.traverse(n=>{if(n.material)materials.add(n.material)})
  materials.forEach(m=>finish(m,blue,flow))
  const head=traveller.getObjectByName('Head')
  const tails=['Ribbon','Lining'].map((name,i)=>clothTail(traveller.getObjectByName(name),i*.29,wind))
  traveller.rotation.y=-2.62
  traveller.scale.setScalar(.222)
  traveller.position.y=-.007
  const shade=new T.Mesh(new T.PlaneGeometry(.69,.39),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;void main(){gl_FragColor=vec4(.002,.004,.012,.83*pow(max(0.,1.-length(q)),.61));}`
  }))
  shade.rotation.x=-Math.PI*.5;shade.position.y=.026
  platform.add(traveller,shade)
  let last=0
  const joint=name=>traveller.getObjectByName(name)
  const legs=['L','R'].map(s=>({boot:joint('Boot'+s),knee:joint('Knee'+s),arm:joint('Arm'+s),eye:joint('Eye'+s)}))
  const face=['Mouth','BrowL','BrowR'].map(joint)
  const tint=site.terrain==='lava'?0xff7630:site.flora?0x75ebba:site.ice?0xb3dfff:0xffc480
  const gleam=new T.Color('#f4faff')
  return (t,x,menu,step,visible,flash)=>{
    shade.visible=traveller.visible=visible
    if(!visible)return
    const blink=Math.min(1,Math.abs(t%4.73-2.83)*10.)
    blue.set(tint).lerp(gleam,flash)
    for(const part of face)part.morphTargetInfluences[part.morphTargetDictionary.Wistful]=menu*(.41+.27*Math.sin(t*.82))
    for(const [i,limb] of legs.entries()){
      const sign=i?1:-1,gait=step?Math.sin(step*9.43)*sign:0
      limb.boot.rotation.x=gait*.54
      limb.knee.rotation.x=.03+Math.max(0,gait)*.44
      limb.arm.rotation.x=-.49*gait+.046*Math.sin(t*2.2)*sign
      limb.arm.rotation.z=.18*sign
      limb.eye.scale.y=.026+.974*blink
    }
    traveller.rotation.y=-2.62+menu*2.21-step*.83
    traveller.position.x=shade.position.x=-step*.51
    traveller.scale.setScalar(.222+menu*.034)
    head.rotation.x=-.18+.046*Math.sin(t*.7)+.15*menu-.096*flash
    head.rotation.y=.135*Math.sin(t*.44)+.56*x
    const air=site.weather==='Vacuum'?0:wind*(.94+.25*Math.sin(t*1.78))
    flow.set(t,air,0,0)
    const dt=Math.max(.001,Math.min(.04,t-last));last=t
    if(air)for(const tail of tails)tail(t,dt,false,0,0,0,air)
  }
}
