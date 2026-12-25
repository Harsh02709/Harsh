import * as T from 'three'
import {loadRig,clothTail,finish} from './puppet.js'

// Feet, shadow and ledge share an origin in the valley's coordinate system.
export async function lookout(platform,site){
  const {scene:traveller}=await loadRig()
  const wind=site.wind||.16,flow=new T.Vector4(),blue=new T.Color('#acd3ff')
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
  return (t,x)=>{
    head.rotation.x=-.18+.046*Math.sin(t*.7)
    head.rotation.y=.135*Math.sin(t*.44)+.56*x
    flow.set(t,wind,0,0)
    const dt=Math.max(.001,Math.min(.04,t-last));last=t
    for(const tail of tails)tail(t,dt,false,0,0,0,wind)
  }
}
