import * as T from 'three'
import {luna} from './luna.js'

// Anchor the hovering moth and its shadow to the same piece of terrain.
// skyShow owns the platform and disposes all its geometry and materials.
export function lookout(platform,site){
  const {body,advance}=luna(site.ice?'#abdfff':site.flora?'#8ae9d1':'#ffc384')
  const shade=new T.Mesh(new T.PlaneGeometry(.57,.27),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;void main(){gl_FragColor=vec4(.002,.004,.012,.68*max(0.,1.-length(q)));}`
  }))
  shade.rotation.x=-Math.PI*.5;shade.position.y=.026
  platform.add(body,shade)
  body.scale.setScalar(.216)
  return (t,x,menu,visible,flash)=>{
    body.visible=shade.visible=visible
    if(!visible)return
    const sway=.048*Math.sin(t*.91)
    body.position.set(sway,.324+.044*Math.sin(t*2.38)+menu*.058,.015)
    shade.position.x=sway
    body.rotation.set(-.13+.08*Math.cos(t),.32*Math.sin(t*1.22)+x*.36,-sway*2)
    advance(t,sway*2,flash)
  }
}
