// Project studies. The drawer owns navigation, captions and motion controls.
// Only the chosen installation exists, even when all four studies are listed.
import * as T from 'three'
import {clamp, rng, initEngine, fiction} from './worlds.js'
import {heights} from './field.js'

const tau = Math.PI * 2
const vector = (x,y,z) => new T.Vector3(x,y,z)
const ink = (color, options) => new T.MeshBasicMaterial({color,...options})
const enamel = (color, metalness=.3) => new T.MeshStandardMaterial({color,metalness,roughness:.35})

function place(parent, object, x=0, y=0, z=0) {
  parent.add(object)
  object.position.set(x,y,z)
  return object
}
function solid(parent, geometry, material, ...xyz) {
  return place(parent, new T.Mesh(geometry,material), ...xyz)
}
function tube(parent, points, color, radius=.016) {
  const curve = new T.CatmullRomCurve3(points.map(p=>vector(...p)))
  solid(parent, new T.TubeGeometry(curve,48,radius,6), ink(color))
  return curve
}

// Instance repetitive details without losing their individual silhouettes.
function batch(parent, geometry, material) {
  const transforms=[], helper=new T.Object3D()
  function add(color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    helper.position.set(x,y,z)
    helper.scale.set(w,h,d)
    helper.rotation.set(rx,ry,rz)
    helper.updateMatrix()
    transforms.push([helper.matrix.clone(), new T.Color(color)])
  }
  add.flush=()=>{
    const mesh = new T.InstancedMesh(geometry,material,transforms.length)
    transforms.forEach(([matrix,color],i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,color)
    })
    mesh.computeBoundingSphere()
    parent.add(mesh)
    transforms.length=0
    return mesh
  }
  return add
}

function lights(scene, cool, warm) {
  scene.add(new T.HemisphereLight(cool,0x59443f,1.25))
  place(scene,new T.DirectionalLight(warm,2.9),-3,6,4)
  place(scene,new T.DirectionalLight(cool,3.5),4,2,-4)
}

function atmosphere(scene, dark, light) {
  const backdrop=solid(scene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{dark:{value:new T.Color(dark)}, light:{value:new T.Color(light)}},
    depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 xy;
      void main(){xy=position.xy; gl_Position=vec4(xy,1.,1.);}
    `,
    fragmentShader:`
      uniform vec3 light, dark;
      varying vec2 xy;
      void main(){
        float haze=exp(-dot(xy*vec2(1.4,1.75),xy*vec2(1.4,1.75)));
        gl_FragColor=vec4(mix(dark,light,haze),1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5)/255.;
      }`
  }))
  backdrop.frustumCulled=false
  backdrop.renderOrder=-100
}

function makeHalo() {
  const pixels=new Uint8Array(128*128*4)
  for(let i=0;i<128*128;i++) {
    const d=Math.min(1,Math.hypot(i%128-63.5,Math.floor(i/128)-63.5)/64)
    pixels.set([255,255,255,Math.round(255*(1-d)**3)],4*i)
  }
  const map=new T.DataTexture(pixels,128,128)
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return (parent,color,x,y,z,w,h=w,opacity=.65,shadow=false)=>{
    const material=new T.SpriteMaterial({
      color,map,transparent:true,opacity,depthWrite:false,fog:false,
      blending:shadow?T.NormalBlending:T.AdditiveBlending
    })
    const sprite=place(parent,new T.Sprite(material),x,y,z)
    sprite.scale.set(w,h,1)
    return sprite
  }
}

function motes(scene, count, point, size, color) {
  const vertices=new T.BufferGeometry().setFromPoints(Array.from({length:count},(_,i)=>point(i)))
  return place(scene,new T.Points(vertices,new T.PointsMaterial({
    size,color,transparent:true,opacity:.74,depthWrite:false,blending:T.AdditiveBlending
  })))
}

// Texture failure leaves the original lit material in place. A late load must
// not resurrect a scene whose project drawer has already been closed.
function photo(material,file,changed,gain=1) {
  new T.TextureLoader().load('./maps/'+file,map=>{
    if(!changed()){map.dispose();return}
    map.colorSpace=T.SRGBColorSpace
    material.map=map
    material.color.setRGB(gain,gain,gain)
    material.needsUpdate=true
  },undefined,()=>{})
}

// Alternating fork tips and shorter interior branches break the silhouette
// of each whorl. The entire forest shares one indexed mesh and one draw.
function whorl() {
  const random=rng(272)
  const positions=[0,.59,0],indices=[]
  for(let i=0;i<24;i++) {
    const angle=i*tau/24
    const reach=i%2?.17+random()*.09:.42+random()*.18
    const height=i%2?-.24+random()*.15:-.69+random()*.31
    positions.push(reach*Math.sin(angle),height,reach*Math.cos(angle))
    indices.push(0,i+1,(i+1)%24+1)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  return geometry
}

function mysticTown({scene,halo,changed}) {
  const rand=rng(7134)
  atmosphere(scene,0x07111d,0x7394a3)
  scene.fog=new T.FogExp2(0x4f7082,.048)
  const timber=batch(scene,new T.BoxGeometry(),ink(0xffffff))
  const spikes=batch(scene,new T.ConeGeometry(.5,1,6),ink(0xffffff))
  const boughs=batch(scene,whorl(),ink(0xffffff,{side:T.DoubleSide}))
  const night=0x060e17,blue=0x101d27,gold=0xffcd81
  timber(night,0,-.13,-11,70,.22,68)
  timber(0x102030,0,0,-11,3.85,.04,68)

  const moon=ink(0xe8f5f6,{fog:false})
  solid(scene,new T.SphereGeometry(1.6,48,32),moon,-.8,8.45,-27)
  photo(moon,'moon.webp',changed,2.23)
  halo(scene,0xa3dfff,-.8,8.45,-25,21,21,.72)
  for(let row=0;row<3;row++) {
    for(let i=0;i<95;i++) {
      const x=(rand()-.5)*64,z=-14-7*row-rand()*4
      pine(x,z,3+rand()*(5+row*1.1))
    }
  }
  function pine(x,z,h) {
    timber(night,x,h/2,z,.026*h,h,.026*h)
    for(let n=0;n<10;n++) {
      const w=(1-n*.081)*h*(.23+.11*rand())
      boughs(n%2?0x060e14:0x0a161f,x,h*(.27+n*.072),z,w,h*.25,w,rand()*.12,rand()*3,(rand()-.5)*.27)
    }
  }

  const flames=[]
  function lantern(x,z) {
    const y=2.22
    timber(night,x,1,z,.07,2,.07)
    for(const s of [-1,1]) {
      timber(blue,x,y+s*.23,z,.34,.05,.34)
      timber(night,x+s*.115,y,z+.12,.022,.45,.022)
    }
    spikes(night,x,y+.35,z,.48,.23,.48)
    timber(0xffefbf,x,y,z,.235,.42,.21)
    flames.push(halo(scene,0xff8938,x,y,z+.18,3.5))
    halo(scene,0xff9141,x,y,z+.2,1.2,1.5)
    halo(scene,0xe47733,x*.86,.09,z+.06,3.3,.5,.28)
    for(let k=0;k<80;k++) {
      const v=rand()
      timber(new T.Color(0xc57b44).multiplyScalar((1-v)*rand()),x*(1-v*.24)+(rand()-.5)*.46,.027,z+.2+v*5,.02+rand()*.16,.004,.04)
    }
  }
  for(const sign of [-1,1]) {
    for(let i=0;i<11;i++) pine(sign*(2.9+rand()*2),9-i*2.75,5+rand()*8)
    for(let i=0;i<5;i++) {
      const x=sign*(6.3+rand()*1.5),z=4-i*5.7+sign,h=3+rand()*2
      timber(blue,x,h*.5,z,5,h,4.65)
      timber(night,x+.9,h+.65,z-.6,.54,2.7,.5)
      timber(night,x+.9,h+2,z-.6,.68,.14,.64)
      for(let k=0;k<5;k++) {
        const width=(5-k)*.86
        timber(blue,x,h+k*.25,z,width,.27,4.65)
      }
      for(const level of [0,.49,.97]) timber(night,x,h*level,z,5.08,.13,4.7)
      const front=x-sign*.75
      timber(0x040b13,front,1,z+2.35,1.15,2,.09)
      timber(night,front,2.13,z+2.53,1.41,.09,.63,.14)
      timber(gold,front+sign*.37,1,z+2.42,.065,.08,.062)
      for(const side of [-1,1]) {
        timber(night,x+side*1.45,h+.6,z,3.7,.21,5,0,0,-side*.65)
        for(let level=0;level<2;level++) {
          const y=h*(.27+level*.46),face=x-sign*2.52,wz=z+side*1.14
          const warm=rand()>.38
          timber(warm?0xe68f4c:night,face,y,wz,.028,.94,.6)
          timber(night,face-sign*.025,y,wz,.05,.95,.05)
          timber(night,face-sign*.025,y+.16,wz,.06,.05,.63)
          if(warm) halo(scene,0xdd6432,face-sign*.22,y,wz,3.8,3.8,.43)
        }
      }
      lantern(sign*1.91,5.8-i*5.5)
      const post=sign*2.69,station=3.1-i*5.55
      timber(night,post,2.3,station,.105,4.6,.105)
      timber(night,post,4.18,station,.82,.09,.09)
      if(i<4) tube(scene,[[post,4.26,station],[post,3.75,station-2.77],[post,4.26,station-5.55]],night,.014)
    }
    timber(0x192937,sign*1.89,.08,-11,.18,.14,65)
    timber(blue,sign*1.52,1.45,0,.46,2.9,.5)
    timber(night,sign*1.52,2.94,0,.63,.13,.64)
    spikes(night,sign*1.52,3.24,0,.76,.5,.76)
  }

  // Broken reflections between the kerbs, with a narrow ribbon of moonlight.
  for(let i=0;i<1300;i++) {
    const x=(rand()-.5)*3.6
    const light=new T.Color(0x7296a6).multiplyScalar(.01+rand()**4*Math.exp(-3*x*x))
    timber(light,x,.024,rand()*30-21,.08+rand()*.28,.003,.02+rand()*.08)
  }
  timber.flush()
  spikes.flush()
  boughs.flush()

  const doors=[-1,1].map(sign=>{
    const hinge=place(scene,new T.Group(),sign*1.31,0,0)
    const iron=batch(hinge,new T.BoxGeometry(),ink(0xffffff))
    const tips=batch(hinge,new T.ConeGeometry(.043,.16,5),ink(blue))
    for(let k=0;k<9;k++) {
      const h=1.85+.006*k*k
      iron(night,-sign*k*.16,h*.5+.13,0,.036,h,.05)
      tips(0xffffff,-sign*k*.16,h+.18,0,1,1,1)
    }
    for(const y of [.31,1.66,1.8]) iron(night,-sign*.64,y,0,1.31,.046,.065)
    iron(0xcca053,-sign*1.21,1.24,0,.17,.25,.075)
    iron.flush()
    tips.flush()
    return hinge
  })
  const key=place(scene,new T.Group(),-1,1.56,4.25)
  const brass=enamel(0xffbb62,.58)
  lights(scene,0xc6eafa,0xffe2a1)
  solid(key,new T.TorusGeometry(.13,.029,12,36),brass,0,.21,0)
  solid(key,new T.TorusGeometry(.09,.009,8,36),brass,0,.21,0)
  solid(key,new T.CylinderGeometry(.025,.025,.43,16),brass,0,-.115,0)
  for(const y of [-.19,-.295]) solid(key,new T.BoxGeometry(.14,.057,.047),brass,.06,y,0)
  for(const y of [.04,.075,-.31]) solid(key,new T.CylinderGeometry(.04,.04,.024,16),brass,0,y,0)
  halo(key,gold,0,0,-.08,1.1,1.3,.29)
  const mist=Array.from({length:9},(_,i)=>halo(scene,0x85c1d1,0,.8+rand(),-3-i*2,18,2.4+rand()*2,.2))
  const dust=motes(scene,205,()=>vector(rand()*9-4.5,rand()*4,rand()*20-13),.019,0xffdb8b)
  return {
    shots:[[.35,1.74,9.4,0,1.98,-1],[-.88,1.63,5.84,-1,1.56,4.25],[.06,1.56,3.7,0,1.49,-1],[.36,1.44,-4.8,0,1.75,-12]],
    move(t,s) {
      key.rotation.set(.1,.42*Math.sin(t),-.54)
      key.position.y=1.56+.05*Math.sin(t*1.5)-clamp(s-1,0,1)*2.2
      doors[0].rotation.y=clamp(s-1,0,1)*1.56
      doors[1].rotation.y=-doors[0].rotation.y
      mist.forEach((m,i)=>{m.position.x=4*Math.sin(t*.13+i*4)})
      flames.forEach((f,i)=>{f.material.opacity=.78+.063*Math.sin(t*8+i)+.044*Math.sin(t*13+i)})
      dust.rotation.y=t*.026
      dust.position.y=.18*Math.sin(t*.56)
    }
  }
}

function ledger({scene,halo}) {
  atmosphere(scene,0x030711,0x193446)
  lights(scene,0x90ceff,0xffe5c1)
  scene.fog=new T.FogExp2(0x0d1c2c,.05)
  const gold=enamel(0xffab52,.65), steel=enamel(0x405977,.7), shell=enamel(0x122037,.5)
  const light=ink(0xffc985)
  const rand=rng(528)
  const grid=place(scene,new T.GridHelper(60,96,0x204759,0x143042),0,-2.3,0)
  grid.material.transparent=true
  grid.material.opacity=.5
  const dust=motes(scene,800,()=>vector(rand()*36-18,rand()*12-6,rand()*12-9),.017,0xb8d6fc)
  for(const x of [-7.5,-2.5,2.5,7.5]) {
    halo(scene,0x2d80be,x,.1,-2.5,8,8,.28)
    halo(scene,0x000000,x,-2.15,0,7,1.6,.88,true)
  }

  // A folio, a three-part uniqueness key, one inserted record and a page
  // boundary. Each station is physically joined to the next along a rail.
  const folio=place(scene,new T.Group(),-7.5)
  folio.rotation.set(-.12,.36,-.08)
  const sheet=new T.Shape()
  sheet.moveTo(-1,-1.42)
  sheet.lineTo(1,-1.42)
  sheet.lineTo(1,.86)
  sheet.lineTo(.44,1.42)
  sheet.lineTo(-1,1.42)
  sheet.closePath()
  const paper=new T.ExtrudeGeometry(sheet,{depth:.045,bevelSegments:3,bevelSize:.022,bevelThickness:.02})
  for(let i=0;i<3;i++) {
    const copy=solid(folio,paper,i===0?enamel(0xbfdbe1,.15):steel,-i*.19,i*.1,-i*.24)
    copy.rotation.z=i*.058
  }
  const paragraph=batch(folio,new T.BoxGeometry(),ink(0xffffff))
  for(let i=0;i<9;i++) {
    const width=i===0?.58:i===8?.71:1.21+rand()*.32
    paragraph(i===0?0x986534:0x426074,width*.5-.75,.89-i*.188-(i?.16:0),.079,width,i?.045:.11,.019)
  }
  paragraph.flush()
  const seal=place(folio,new T.Group(),.63,-.82,.19)
  solid(seal,new T.CylinderGeometry(.46,.46,.1,56),gold).rotation.x=Math.PI/2
  solid(seal,new T.TorusGeometry(.37,.02,12,48),light,0,0,.062)
  tube(seal,[[-.19,.01,.08],[-.058,-.12,.08],[.207,.16,.08]],0xffedc0,.038)
  halo(folio,0xe97636,.63,-.82,.33,1.78,1.78,.28)

  const key=place(scene,new T.Group(),-2.5)
  key.rotation.set(-.35,.45,.42)
  const bands=[-1,0,1].map(n=>{
    const ring=place(key,new T.Group(),0,n*.68,0)
    solid(ring,new T.CylinderGeometry(1,1,.49,72,1,true),n?steel:gold)
    for(const k of [-1,1]) solid(ring,new T.TorusGeometry(1,.035,8,64),n?steel:light,0,k*.25,0).rotation.x=Math.PI/2
    const cuts=batch(ring,new T.BoxGeometry(),ink(0xffffff))
    for(let i=0;i<64;i++) {
      const a=i/64*tau
      cuts(i%8===0?0xffdaad:0x172437,Math.sin(a)*1.005,0,Math.cos(a)*1.005,.034,i%4===0?.31:.15,.02,0,a)
    }
    cuts.flush()
    return ring
  })
  solid(key,new T.CylinderGeometry(.66,.66,2.06,64),shell)
  const disks=place(scene,new T.Group(),2.5)
  const disk=new T.CylinderGeometry(1.22,1.22,.47,72)
  for(const n of [-1,0,1]) {
    const y=n*.69
    solid(disks,disk,shell,0,y,0)
    solid(disks,new T.TorusGeometry(1.2,.045,12,72),steel,0,y+.22,0).rotation.x=Math.PI/2
    for(let j=0;j<3;j++) solid(disks,new T.SphereGeometry(.038,12,8),j===0?light:steel,-.25+.16*j,y,1.215)
  }
  const insert=solid(disks,new T.CylinderGeometry(1.23,1.23,.125,72),gold,0,.346,0)
  const flare=halo(disks,0xff8240,0,.353,1.29,4,.66)
  const history=place(scene,new T.Group(),7.5)
  history.rotation.set(-.08,-.41,0)
  const planes=[]
  for(let i=0;i<6;i++) {
    const row=place(history,new T.Group(),0,1.25-i*.5,0)
    solid(row,new T.BoxGeometry(3,.39,.22),i===2?gold:shell)
    const ticks=batch(row,new T.BoxGeometry(),ink(i===2?0x492819:0x91bdd2))
    ticks(0xffffff,-1.27,0,.12,.125,.125,.021)
    for(let k=0;k<3;k++) ticks(0xffffff,-.65+k*.72,0,.12,.29+rand()*.29,.052,.02)
    ticks.flush()
    planes.push(row)
  }
  halo(history,0xff8047,0,.26,.61,5,1.05,.34)
  const rails=[-7.5,-2.5,2.5].map(x=>{
    const curve=tube(scene,[[x,-.22,-.55],[x+1.65,-.22,-.55],[x+3.35,.39,-.55],[x+5,.39,-.55]],0xa16d4a,.021)
    const packet=solid(scene,new T.SphereGeometry(.075,16,12),light)
    halo(packet,0xff8228,0,0,.085,1.2)
    return {curve,packet}
  })
  return {
    shots:[[-6.45,1.52,7.55,-7.45,0,0],[-2.28,2.56,6.22,-2.5,0,0],[3.52,2.88,6.71,2.5,0,0],[6.98,1.43,7.12,7.5,0,0]],
    move(t,s) {
      folio.position.y=.062*Math.sin(t*1.26)
      bands.forEach((ring,i)=>{ring.rotation.y=(i===1?-.24:.18)*t+i*1.57})
      insert.position.x=-1.18*(1-clamp(s-1,0,1))
      flare.material.opacity=.44+.26*Math.cos(t*2.4)
      planes[2].position.z=.5*clamp(s-2,0,1)
      rails.forEach(({curve,packet},i)=>curve.getPointAt((t*.28+.46+i*.3)%1,packet.position))
      dust.position.y=.2*Math.sin(t*.38)
    }
  }
}

// A sampled slice from the same terrain arena that powers landing surveys.
function landTable({scene,halo,changed}) {
  atmosphere(scene,0x060a12,0x254557)
  lights(scene,0x7cd4f7,0xffebcc)
  const rand=rng(416)
  motes(scene,900,()=>vector(rand()*30-15,rand()*16-8,-5-rand()*12),.032,0xdbedfc)
  const geo=new T.PlaneGeometry(7.5,5.25,112,82)
  geo.rotateX(-Math.PI/2)
  const coords=geo.attributes.position
  const colors=new T.BufferAttribute(new Float32Array(coords.count*3),3)
  geo.setAttribute('color',colors)
  function populate() {
    const raw=heights(fiction[2])
    const low=new T.Color(0x0f304a),mid=new T.Color(0x387680),high=new T.Color(0xd6e8e2)
    for(let i=0;i<coords.count;i++) {
      const x=i%113,z=Math.floor(i/113)
      const elevation=raw[(z+22)*256+x+72]/255
      const height=elevation*2.46-1.34
      coords.setY(i,height)
      const color=low.clone().lerp(mid,clamp(elevation*1.85,0,1)).lerp(high,clamp((elevation-.52)*3.2,0,1))
      colors.setXYZ(i,color.r,color.g,color.b)
    }
    coords.needsUpdate=colors.needsUpdate=true
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
  }
  populate()
  initEngine().then(engine=>{ if(engine && changed()) populate() })
  const terrain=solid(scene,geo,new T.MeshStandardMaterial({
    vertexColors:true,flatShading:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,side:T.DoubleSide
  }))
  const net=solid(scene,geo,ink(0x91f1fa,{wireframe:true,transparent:true,depthWrite:false}))
  const seed=solid(scene,new T.SphereGeometry(.18,32,24),ink(0xffe8bf),0,1.23,0)
  halo(seed,0xff842f,0,0,.19,3.4,3.4,.93)
  const paths=[1,2,3].map(i=>{
    const path=solid(scene,new T.TorusGeometry(.36+i*.12,.007,6,84),ink(0xffbf88))
    path.rotation.set(1.17,i*1.6,.6)
    return path
  })
  const blade=solid(scene,new T.PlaneGeometry(.041,5.25),ink(0xffbe82,{transparent:true,side:T.DoubleSide}))
  blade.rotation.x=-Math.PI/2
  const slab=solid(scene,new T.BoxGeometry(7.5,.14,5.25),enamel(0x14273e),0,-1.3,0)
  const water=solid(scene,new T.PlaneGeometry(7.52,5.26),ink(0x35a4b7,{transparent:true,opacity:.42}),0,-.22,0)
  water.rotation.x=-Math.PI/2
  return {
    shots:[[3.1,3.4,8.4,0,.4,0],[4.3,5.1,6,0,-.14,0],[-.1,6.6,4.35,0,-.17,0],[-2.17,1.37,3.87,.41,.14,-1]],
    move(t,s) {
      seed.position.y=1.24+.09*Math.sin(t)
      seed.scale.setScalar(1+clamp(s-2,0,1)*1.1)
      paths.forEach((path,i)=>{
        path.position.copy(seed.position)
        path.rotation.y=t*.34+i*1.66
        path.scale.setScalar(.001+clamp(1-s,0,1))
      })
      terrain.scale.y=net.scale.y=.18+.82*clamp(s,0,1)
      net.material.opacity=.66*(1-clamp(s-1,0,1))
      net.visible=s<2
      blade.position.set(Math.sin(t*.88)*3.69,.16,0)
      blade.material.opacity=.62*clamp(2-s,0,1)
      slab.position.y=-.48-.82*clamp(s,0,1)
      water.material.opacity=.51*clamp(s-1,0,1)
    }
  }
}

function twins({scene,halo,changed}) {
  atmosphere(scene,0x03040a,0x242945)
  const rand=rng(fiction[0].seed)
  motes(scene,1700,()=>vector(rand()*70-35,rand()*36-18,-7-rand()*20),.036,0xfff5df)
  const sector=motes(scene,fiction.length,i=>{
    const a=i*.18, r=4+rand()*7
    return vector(r*Math.sin(a),rand()*.52-1.12,r*Math.cos(a))
  },.067,0xffcb87)
  sector.rotation.x=.23
  place(scene,new T.DirectionalLight(0xffebcc,3.1),-6,3,1.6)
  scene.add(new T.HemisphereLight(0x8eb6df,0x434369,.42))
  const ringMat=ink(0xc9946a,{side:T.DoubleSide,transparent:true,opacity:.81,depthWrite:false})
  photo(ringMat,'rings.png',changed)
  const ring=new T.RingGeometry(1.25,2.06,160)
  const p=ring.attributes.position
  for(let i=0;i<p.count;i++) ring.attributes.uv.setXY(i,(Math.hypot(p.getX(i),p.getY(i))-1.25)/.81,.5)
  const planets=[0,1].map(i=>{
    const body=place(scene,new T.Group(),i?2.13:-.82,i?.62:-.16,i?-1.3:0)
    body.scale.setScalar(i?.69:1.22)
    body.rotation.z=i?-.35:.24
    const material=new T.MeshLambertMaterial({color:i?0xdaa172:0xeac190})
    photo(material,i?'jupiter.webp':'saturn.webp',changed)
    const globe=solid(body,new T.SphereGeometry(1,80,48),material)
    solid(body,ring,ringMat).rotation.x=1.31
    halo(body,0xff9c4a,-.84,.21,-.36,2.3,2.35,.46)
    return globe
  })
  const wire=solid(planets[0],new T.SphereGeometry(1.004,36,24),ink(0x86eeff,{transparent:true,wireframe:true,depthWrite:false}))
  const site=place(planets[0].parent,new T.Group(),-.23,.37,.913)
  site.quaternion.setFromUnitVectors(vector(0,0,1),site.position.clone().normalize())
  solid(site,new T.SphereGeometry(.026,12,12),ink(0xffedbd))
  const beacon=solid(site,new T.TorusGeometry(.095,.005,6,48),ink(0xffb477))
  halo(site,0xff863e,0,0,.02,.52)
  return {
    shots:[[1,3.9,12.4,.25,0,0],[1.3,1.8,7.3,-.32,0,0],[-2,.82,4.49,-.77,-.1,0],[-1.31,1.04,2.46,-1.175,.21,1.1]],
    move(t,s) {
      sector.rotation.y=.038*t
      planets.forEach((mesh,i)=>{mesh.rotation.y=t*(.032+i*.02)})
      wire.material.opacity=.36*Math.max(0,1-Math.abs(s-2))
      wire.visible=wire.material.opacity>0
      beacon.scale.setScalar(1+.21*Math.sin(t*3))
      site.visible=s>.55
    }
  }
}

const exhibits={game:mysticTown,orvyn:ledger,hollow:landTable,memory:twins}

function release(scene) {
  const resources=new Set()
  scene.traverse(object=>{
    if(object.isInstancedMesh) resources.add(object)
    if(object.geometry) resources.add(object.geometry)
    if(object.material) {
      if(object.material.map) resources.add(object.material.map)
      resources.add(object.material)
    }
  })
  for(const resource of resources) resource.dispose()
}

export function mountExhibit(canvas, art, controls) {
  const build=exhibits[art]
  if(!build) throw new Error('Unknown project environment')
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'})
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(42,1,.045,100)
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
  let live=true,dirty=true,inView=true,lost=false
  let step=controls.stage,previous=-1,elapsed=0,frame,last=0
  let width=0,height=0,quality=1,samples=0,total=0
  const pointer=new T.Vector2(),drag=new T.Vector2()
  const changed=()=>{dirty=true;return live}
  let exhibit
  try {
    exhibit=build({scene,halo:makeHalo(),changed})
  } catch(error) {
    release(scene)
    renderer.dispose()
    throw error
  }
  function resize() {
    width=canvas.clientWidth
    height=canvas.clientHeight
    if(!width||!height) return
    const ratio=Math.min(window.devicePixelRatio||1,2,Math.sqrt(1300000/(width*height)))*quality
    renderer.setSize(Math.round(width*ratio),Math.round(height*ratio),false)
    camera.aspect=width/height
    camera.fov=42+clamp((1.32-camera.aspect)*28,0,19)
    camera.updateProjectionMatrix()
    changed()
  }
  function follow(event) {
    if(motion.matches||controls.paused) return
    const bounds=canvas.getBoundingClientRect()
    pointer.set((event.clientX-bounds.left)/bounds.width-.5,.5-(event.clientY-bounds.top)/bounds.height)
  }
  function center(){pointer.set(0,0)}
  function render(now) {
    frame=requestAnimationFrame(render)
    const dt=last?Math.min(.1,(now-last)/1000):0
    last=now
    const stop=motion.matches||controls.paused
    const next=clamp(controls.stage,0,3)
    if(!width||!height||(!dirty&&stop&&previous===next))return
    dirty=false
    previous=next
    if(!stop) {
      elapsed+=dt
      drag.lerp(pointer,1-Math.exp(-dt*5))
      if(dt>0) {samples++; total+=dt}
      if(samples>=48) {
        const average=total/samples
        const budget=clamp(quality+(average>.03?-.12:average<.019?.05:0),.6,1)
        if(budget!==quality) {quality=budget; resize()}
        samples=total=0
      }
    }
    step=T.MathUtils.lerp(step,next,stop?1:1-Math.exp(-dt*4.4))
    if(Math.abs(step-next)<.001)step=next
    const base=Math.floor(step),a=exhibit.shots[base],b=exhibit.shots[Math.ceil(step)]
    const [x,y,z,u,v,w]=a.map((value,i)=>T.MathUtils.lerp(value,b[i],step-base))
    const travel=.125*(z-w)
    camera.position.set(x+travel*(drag.x+.082*Math.sin(.34*elapsed)),y+travel*.57*drag.y,z)
    camera.lookAt(u,v,w)
    exhibit.move(elapsed,step)
    renderer.render(scene,camera)
  }
  function visibility() {
    cancelAnimationFrame(frame)
    last=0
    if(live&&inView&&!document.hidden&&!lost) {
      changed()
      frame=requestAnimationFrame(render)
    }
  }
  function suspend(event){event.preventDefault();lost=true;visibility()}
  function resume(){lost=false;resize();visibility()}
  const observer=window.IntersectionObserver&&new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting
    visibility()
  })
  const sizeObserver=new ResizeObserver(resize)
  sizeObserver.observe(canvas)
  observer?.observe(canvas)
  canvas.addEventListener('pointermove',follow,{passive:true})
  canvas.addEventListener('pointerleave',center)
  canvas.addEventListener('webglcontextlost',suspend)
  canvas.addEventListener('webglcontextrestored',resume)
  document.addEventListener('visibilitychange',visibility)
  resize()
  visibility()
  return ()=>{
    live=false
    cancelAnimationFrame(frame)
    observer?.disconnect()
    sizeObserver.disconnect()
    document.removeEventListener('visibilitychange',visibility)
    canvas.removeEventListener('pointermove',follow)
    canvas.removeEventListener('pointerleave',center)
    canvas.removeEventListener('webglcontextlost',suspend)
    canvas.removeEventListener('webglcontextrestored',resume)
    release(scene)
    renderer.dispose()
  }
}
