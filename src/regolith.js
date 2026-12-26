import * as T from 'three'
import {rng} from './worlds.js'
import {station,reliefWidth} from './composition.js'

// Fractured material on the near shelf. Sample the exact triangles of the
// current grid, including the coarser mesh, so these stones never hover.
export function scree(scene,positions,step,u){
  const row=(reliefWidth-1)/step+1
  const random=rng(731),geo=new T.IcosahedronGeometry(1,0)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const r=1+.19*Math.sin(8*x+6*y)*Math.cos(11*z)
    pos.setXYZ(i,x*r,Math.min(y,.56)*r,z*r)
  }
  geo.computeVertexNormals()
  const rock=new T.ShaderMaterial({uniforms:u,vertexShader:`
    varying vec3 stone;
    uniform float flash;
    void main(){
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      vec3 n=normalize(mat3(instanceMatrix)*normal);
      float rim=max(0.,dot(n,normalize(vec3(-.56,.56,-1.))));
      float ao=smoothstep(-.4,.61,position.y);
      float ore=.47+.21*sin(p.x*11.+p.z*4.);
      stone=(vec3(.07,.075,.095)+vec3(.42,.34,.28)*rim*ore*(1.+flash))*(.48+.67*ao);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,fragmentShader:`varying vec3 stone;void main(){gl_FragColor=vec4(stone,1.);}`})
  const field=new T.InstancedMesh(geo,rock,step===2?290:740)
  const p=new T.Object3D(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  let n=0
  while(n<field.instanceMatrix.count){
    const k=Math.floor(random()*16/step+4/step)*row+Math.floor(row*(.22+.4*random()))
    a.fromArray(positions,3*k)
    b.fromArray(positions,3*(k+row+1))
    c.fromArray(positions,3*(k+(random()<.5?1:row)))
    const r=Math.sqrt(random())
    p.position.copy(a).lerp(b,random()).lerp(c,1-r)
    const {x,z}=p.position
    if(Math.hypot(x,z+6)<.31||Math.sin(x*8+z*2)+Math.cos(z*7)<-.76)continue
    const scale=.006+.062*random()**6
    p.scale.set(scale*(1+random()),scale*(.45+.54*random()),scale)
    p.rotation.set(random()*.52,random()*6.28,random()-.5)
    p.position.y-=.12*scale
    p.updateMatrix();field.setMatrixAt(n++,p.matrix)
  }
  scene.add(field)
}

// Project only the articulated traveller from the direction of the disc.
// Refresh at a lower cadence than the main camera and leave the rest of the
// scene on layer zero. No duplicate rig or full-size shadow passes.
export function silhouette(renderer,scene,u,soft){
  const light=new T.OrthographicCamera(-1.24,1.24,1.24,-1.24,.02,12)
  light.layers.set(2)
  light.position.set(-2,station+2.32,-10)
  light.lookAt(0,station+.56,-6)
  light.updateMatrixWorld()
  const side=soft?96:256
  const texture=new T.WebGLRenderTarget(side,side,{depthBuffer:false})
  const ink=new T.MeshBasicMaterial({depthTest:false,depthWrite:false,side:T.FrontSide})
  u.silhouette={value:texture.texture}
  u.castMatrix={value:new T.Matrix4().multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)}
  let next=-1
  function update(t,launch){
    if(t<next||launch>.27||!u.standing.value)return
    next=t+(soft?.72:.085)
    scene.overrideMaterial=ink
    renderer.setRenderTarget(texture)
    renderer.render(scene,light)
    renderer.setRenderTarget(null)
    scene.overrideMaterial=null
  }
  return {update,dispose(){texture.dispose();ink.dispose()}}
}
