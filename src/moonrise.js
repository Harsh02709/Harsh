import * as T from 'three'
import {governor,softwareGL} from './quality.js'
import {grainTable,passage,shoreline} from './shore.js'
import {quad,firmament,peaks,rock,lake} from './moonlight.js'

// Keep one reflection buffer. When the camera stops, redraw just the
// rippling surface, reusing the last sky and mountain pass.
export async function landscape(canvas,context){
  const regolith=await new T.TextureLoader().loadAsync('./maps/moon.webp')
  regolith.wrapS=T.RepeatWrapping
  const renderer=new T.WebGLRenderer({canvas,context})
  const slow=softwareGL(context),budget=slow?480000:1638400
  const quality=governor(.6)
  const noise=new T.DataTexture(grainTable(),256,256,T.RedFormat)
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.generateMipmaps=true
  noise.minFilter=T.LinearMipmapLinearFilter
  noise.magFilter=T.LinearFilter
  noise.needsUpdate=true

  const camera=new T.Camera(),world=new T.Scene(),surface=new T.Scene()
  const reflection=new T.WebGLRenderTarget(1,1)
  const uniforms={
    regolith:{value:regolith},noiseMap:{value:noise},
    eye:{value:new T.Vector3()},disc:{value:new T.Vector3()},
    screen:{value:new T.Vector2()},horizon:{value:0},phase:{value:0},amber:{value:0},clock:{value:0}
  }
  const plane=new T.PlaneGeometry(2,2)
  const terrain=new T.BufferGeometry()
  const {points,index}=shoreline(slow?144:232)
  terrain.setAttribute('position',new T.BufferAttribute(points,3))
  terrain.setIndex(new T.BufferAttribute(index,1))
  terrain.computeVertexNormals()

  function layer(scene,geometry,vertexShader,fragmentShader,options={}){
    const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
      depthTest:false,depthWrite:false,blending:T.NoBlending,...options})
    const mesh=new T.Mesh(geometry,material)
    mesh.frustumCulled=false // The projection lives in the vertex shader.
    scene.add(mesh)
    return mesh
  }
  layer(world,plane,quad,firmament).renderOrder=-10
  layer(world,terrain,peaks,rock,{depthTest:true,depthWrite:true,side:T.DoubleSide})
  layer(surface,plane,quad,lake,{uniforms:{...uniforms,image:{value:reflection.texture}}})
  let previous=-1,lastMove=0,scale=1,failed=false
  renderer.debug.onShaderError=()=>{failed=true}
  function draw(progress,width,height,time,now){
    const moving=progress!==previous
    if(moving){
      if(lastMove&&now-lastMove<120)scale=quality(now-lastMove)
      lastMove=now
    }
    const ratio=Math.min(devicePixelRatio,1.55,Math.sqrt(budget/(width*height)))*scale
    const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio))
    const resized=canvas.width!==w||canvas.height!==h||previous<0
    if(resized){
      renderer.setSize(w,h,false)
      reflection.setSize(w,h)
      uniforms.screen.value.set(w,h)
    }
    uniforms.clock.value=time
    if(moving||resized){
      const view=passage(progress,width/height,width<=height||width<=760&&height>540)
      uniforms.eye.value.fromArray(view.eye)
      uniforms.disc.value.fromArray(view.disc)
      uniforms.horizon.value=view.horizon
      uniforms.phase.value=view.phase
      uniforms.amber.value=view.amber
      renderer.setRenderTarget(reflection)
      renderer.render(world,camera)
      previous=progress
    }
    renderer.setRenderTarget(null)
    renderer.render(surface,camera)
    if(failed||context.isContextLost())throw Error('Moonrise unavailable')
  }
  function dispose(){
    for(const scene of [world,surface])for(const mesh of scene.children)mesh.material.dispose()
    for(const obj of [plane,terrain,reflection,regolith,noise,renderer])obj.dispose()
  }
  return {draw,dispose,slow}
}
