import * as T from 'three'
import {rng} from './worlds.js'
import {fieldNote} from './ecology.js'

// One tree mesh per biome. Each skirt has its own opening angle, serrated
// lower edge and crown. Trunks extend below the sampled ground level.
export function treeShape(broad){
  const pos=[],pigment=[]
  const ring=(j,n,r,y,phase)=>{
    const a=j*Math.PI*2/n+phase
    const span=r*(1+.18*Math.cos(7*a)+.11*Math.sin(4*a))
    return [Math.cos(a)*span,y+.12*r*Math.sin(5*a),Math.sin(a)*span]
  }
  function fan(n,r,y,peak,phase,color){
    for(let j=0;j<n;j++){
      const a=ring(j,n,r,y,phase),b=ring(j+1,n,r,y,phase)
      pos.push(...b,...a,0,peak,0)
      pigment.push(.31*color,.4*color,color)
    }
  }
  fan(5,.043,-.54,1,0,.17)
  for(let k=0;k<5;k++){
    const y=broad?.5+.083*k:.12+.16*k
    fan(broad?9:7,(broad?.34:.18)*(1-.16*k),y,y+(broad?.18:.41)-.046*k,k*2.4,.61+.096*k)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('pigment',new T.Float32BufferAttribute(pigment,1))
  return geo
}

export function forest(scene,site,u,height,seed){
  const random=rng(seed^9421),broad=site.flora
  const geo=treeShape(broad),material=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:u,defines:broad?{TROPICAL:1}:{},
    vertexShader:`attribute float pigment;varying vec3 leaf;
      uniform float clock,night,flash;uniform vec3 haze;
      void main(){
        vec3 anchor=instanceMatrix[3].xyz;
        float wind=sin(clock*1.4+anchor.x*.72+anchor.z*.3);
        vec3 local=position;
        local.x+=.018*wind*max(0.,position.y);
        vec3 p=(instanceMatrix*vec4(local,1.)).xyz;
        float dusk=.67+.29*cos(.74*p.x+p.z*.36);
        float fog=smoothstep(6.,105.,-p.z);
        #ifdef TROPICAL
          vec3 green=mix(vec3(.013,.055,.085),vec3(.19,.56,.36),pigment*pigment);
          green+=vec3(.79,.48,.13)*pow(pigment,6.)*dusk;
        #else
          vec3 green=mix(vec3(.016,.034,.058),vec3(.23,.34,.45),pow(pigment,4.));
        #endif
        leaf=mix(green*(.57+.63*dusk),haze,fog*.74)*(1.-.42*night)+flash*.23;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec3 leaf;void main(){gl_FragColor=vec4(leaf,1.);}`
  })
  const trees=new T.InstancedMesh(geo,material,1120),p=new T.Object3D()
  let n=0
  for(let i=0;i<5200&&n<1120;i++){
    const z=-random()*76-11,x=(random()-.5)*(14-1.73*z)
    const y=height(x,z)
    if(y<.07||y>(broad?16:6.4)||Math.abs(height(x+.48,z)-y)>1.03)continue
    const s=(.33+.87*random()**2)*(broad?1.7:1)
    const span=s*(.63+.52*random())
    p.position.set(x,y-.063,z)
    p.rotation.y=random()*6.28
    p.scale.set(span,s,span);p.updateMatrix()
    trees.setMatrixAt(n++,p.matrix)
  }
  trees.count=trees.userData.full=n
  scene.add(trees)
  return trees
}

// Each habitat lives in the valley's world coordinates. Pointer deflection
// uses the actual projected position, so it also follows zoom and camera cuts.
export function inhabitants(scene,world,u){
  if(!fieldNote(world.id))return
  const water=world.landing==='sea',seed=world.id===83
  const wings=!water&&!seed
  let geo
  if(wings){
    geo=new T.BufferGeometry()
    const v=[]
    for(const s of [-1,1]){
      v.push(0,0,.3, .53*s,.16,-.11, 0,0,-.63,
        .53*s,.16,-.11, 1.14*s,.29,-.57, .32*s,.09,-.49,
        0,.04,-.35, .38*s,.09,-.69, 0,0,-.83)
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
  }else geo=new T.IcosahedronGeometry(1,0)
  const pointer=new T.Vector2(9,9)
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,
    uniforms:{clock:u.clock,pointer:{value:pointer}},
    defines:wings?{WING:1}:water?{SHOAL:1}:{},
    vertexShader:`uniform float clock;uniform vec2 pointer;
      varying vec4 glow;
      void main(){
        vec3 anchor=instanceMatrix[3].xyz;
        float beat=sin(clock*4.2+anchor.z*3.);
        vec3 local=position;
        #ifdef WING
          local.y+=.55*beat*abs(local.x);
          local.x*=1.-.22*beat*beat;
          anchor.x+=sin(clock*.32+anchor.z*.05)*6.;
          anchor.y+=.25*beat+cos(clock*.9+anchor.x*.19);
          glow=mix(vec4(.007,.026,.055,.94),vec4(.39,.93,1.,.74),max(0.,beat*local.x));
        #elif defined(SHOAL)
          anchor.x+=sin(clock*.67+anchor.z*.35)*1.7;
          anchor.y+=.05*beat;
          glow=vec4(.25,.96,1.,.61+.36*beat);
        #else
          anchor.y+=1.6*sin(clock*.45+anchor.z);
          anchor.x+=cos(clock*.58+anchor.y);
          glow=vec4(1.,.65,.21,.77+.22*beat);
        #endif
        vec4 clip=projectionMatrix*viewMatrix*vec4(anchor,1.);
        vec2 delta=clip.xy/max(.1,clip.w)-pointer;
        float d=length(delta);
        anchor.xy+=delta/max(.03,d)*1.14*(1.-smoothstep(.02,.41,d));
        vec3 p=anchor+mat3(instanceMatrix)*local;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec4 glow;void main(){gl_FragColor=glow;}`
  })
  material.forceSinglePass=true
  const flock=new T.InstancedMesh(geo,material,water?96:seed?39:16)
  const rand=rng(world.seed),m=new T.Object3D()
  for(let i=0;i<flock.count;i++){
    const z=-9-rand()*21,x=(rand()-.5)*(water?13:15)
    const y=water?.12:seed?1.9+rand()*6:6.15-z*.1+rand()*2.6
    const k=(.46+rand()*.69)*(water?.035:seed?.061:.204)
    m.position.set(x,y,z);m.scale.set(water?k*3:k,k,k)
    m.rotation.set(0,rand()*.76,water?0:rand()*.56-.28)
    m.updateMatrix();flock.setMatrixAt(i,m.matrix)
  }
  flock.renderOrder=5;flock.frustumCulled=false;scene.add(flock)
  return {flock,pointer}
}

// Suspended shelves over Serein's basin. The same seed controls the taper,
// radial faults, overhanging roots and silhouettes of the trees on top.
export function skyIslands(scene,u,seed){
  const random=rng(seed^715),islands=[]
  const bark=new T.ShaderMaterial({
    side:T.DoubleSide,uniforms:u,
    vertexShader:`varying vec3 pos,N;varying float h;
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;
        N=normal;h=position.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`uniform sampler2D regolith;uniform float night;
      varying vec3 pos,N;varying float h;
      void main(){
        float grain=texture2D(regolith,vec2(pos.x+pos.z*.39,pos.y*.36)*.09).g;
        float side=max(0.,dot(normalize(N),normalize(vec3(-.85,.47,.12))));
        float grass=smoothstep(-.38,.1,h+.16*grain);
        vec3 rock=mix(vec3(.035,.064,.091),vec3(.04,.23,.15),grass);
        rock+=vec3(.35,.22,.116)*side*(.39+.64*grass);
        rock*=.37+grain*1.58;
        float fog=smoothstep(24.,98.,-pos.z);
        gl_FragColor=vec4(mix(rock,vec3(.19,.34,.38),fog*.88)*(1.-night*.44),1.);
      }`
  })
  const foliage=treeShape(true)
  const green=new T.ShaderMaterial({
    uniforms:u,side:T.DoubleSide,
    vertexShader:`attribute float pigment;varying float lit;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        lit=pigment*(.56+.44*sin(instanceMatrix[3].z*33.));
      }`,
    fragmentShader:`varying float lit;uniform float night;
      void main(){gl_FragColor=vec4((vec3(.023,.081,.087)+vec3(.32,.44,.11)*lit*lit)*(1.-.42*night),1.);}`
  })
  for(const [x,y,z,size] of [[-17,9,-44,4.6],[12.7,8,-36,3.7],[-5,8,-32,1.37],[2,15,-57,2],[25,15,-59,3.8],[-26,17,-62,3.4]]){
    const group=new T.Group(),v=[],idx=[]
    const steps=32,rows=[[.0,.18],[.46,.14],[.87,.035],[1,-.16],[.86,-.4],[.51,-.72],[.18,-.86],[.01,-1.16]]
    const split=Array.from({length:steps},()=>.72+.34*random())
    for(const [j,[r,h]] of rows.entries()){
      for(let i=0;i<steps;i++){
        const a=Math.PI*2*i/steps,k=r*split[i]*(.95+random()*.1)
        v.push(k*Math.cos(a),h-(.035+.28*Math.max(0,-h))*random(),k*Math.sin(a))
        const b=j*steps+i,c=j*steps+(i+1)%steps
        if(j)idx.push(b-steps,c-steps,b,b,c-steps,c)
      }
    }
    for(let i=0;i<28;i++){
      const a=random()*6.283,r=.53+random()*.27,dx=Math.cos(a)*r,dz=Math.sin(a)*r
      const b=v.length/3
      v.push(dx,-.21,dz,dx+.027,-.21,dz+.028,dx+.041,-.59-random()*.81,dz)
      idx.push(b,b+1,b+2)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
    geo.setIndex(idx);geo.computeVertexNormals()
    const canopy=new T.InstancedMesh(foliage,green,51),p=new T.Object3D()
    for(let k=0;k<canopy.count;k++){
      const a=random()*6.283,r=.68*Math.sqrt(random()),s=.075+.33*random()**2
      p.position.set(r*Math.cos(a),.157-.25*r*r,r*Math.sin(a))
      p.scale.set(.9*s,s,.9*s);p.rotation.y=a;p.updateMatrix();canopy.setMatrixAt(k,p.matrix)
    }
    group.add(new T.Mesh(geo,bark),canopy);group.scale.setScalar(size)
    group.position.set(x,y,z);scene.add(group);islands.push({group,y})
  }
  return t=>{for(const {group,y} of islands)group.position.y=y+.31*Math.sin(t*.37+group.position.x)}
}
