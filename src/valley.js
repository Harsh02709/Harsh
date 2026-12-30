import * as T from 'three'
import {rng} from './worlds.js'
import {cloudDeck,weather} from './weather'
import {forest,inhabitants,skyIslands} from './grove.js'
import {relief} from './horizon.js'

const vertexShader=`
  varying vec3 p,n;
  void main(){
    vec4 v=vec4(position,1.);
    vec3 N=normal;
    #ifdef USE_INSTANCING
      v=instanceMatrix*v;
      mat3 M=mat3(instanceMatrix);
      N=M*(N/vec3(dot(M[0],M[0]),dot(M[1],M[1]),dot(M[2],M[2])));
    #endif
    p=(modelMatrix*v).xyz;
    n=mat3(modelMatrix)*N;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`

// Colours here and in the sky optics are display-referred. Render the mirror
// in the same space so the sunset and its reflection share one exposure.
function colours(world,site){
  if(site.weather==='Vacuum')return [[.085,.092,.135],[.16,.15,.18],[.31,.35,.42],[.36,.33,.32]]
  if(world.landing==='lava')return [[.62,.16,.067],[1,.53,.19],[.31,.14,.16],[.32,.19,.19]]
  if(site.flora)return [[.13,.45,.45],[.94,.63,.35],[.18,.33,.38],[.13,.29,.23]]
  if(site.terrain==='halo')return [[.29,.35,.62],[1,.69,.39],[.49,.36,.38],[.79,.65,.52]]
  if(site.terrain==='opal')return [[.44,.26,.61],[1,.62,.33],[.38,.28,.58],[.6,.76,.95]]
  if(site.ice||world.id===2)return [[.23,.46,.64],[1,.58,.33],[.21,.35,.53],[.63,.78,.88]]
  if(site.ocean)return [[.22,.34,.57],[.94,.48,.41],[.23,.33,.49],[.28,.28,.37]]
  return [[.29,.24,.43],[.96,.56,.32],[.35,.22,.32],[.62,.38,.26]]
}

function atmosphere(scene,u,random){
  const dome=new T.Mesh(new T.SphereGeometry(780,48,28),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:u,vertexShader,
    fragmentShader:`
      varying vec3 p;
      uniform sampler2D galaxy;
      uniform float clock,offset,night,timelapse,air,flash,solar;
      uniform vec3 high,sunset;
      void main(){
        vec3 d=normalize(p-cameraPosition);
        float a=atan(d.x,-d.z),e=asin(d.y);
        float y=max(0.,d.y);
        float arc=.54+.16*sin(a*1.14+offset+.5*timelapse);
        vec2 coords=vec2(.63+a*.241+timelapse*.16,.265+(e-arc)*.41);
        vec3 stars=texture2D(galaxy,coords).rgb;
        float dusk=air*exp(-8.*y);
        float band=exp(-4.7*abs(a+.27));
        vec3 haze=mix(high,sunset,band*.89+.11);
        vec3 sky=vec3(.004,.009,.021)+stars*vec3(.43,.51,.64)*(.67+.28*night);
        sky+=high*air*.14*exp(-3.45*y);
        sky=mix(sky,haze*(.87+.21*band),min(.98,dusk*(1.05+band*.33))*(1.-night*.65));
        sky+=sunset*exp(-length(vec2(a+.26,3.2*(e-.12)))*5.7)*.72*(1.-night);
        float radius=length(vec2(a+.29,e-.182));
        float sun=exp(-3.1*radius)+.46*exp(-11.*radius);
        sky+=vec3(1.,.46,.16)*sun*.48*(1.-night)*air;
        sky+=vec3(1.,.93,.62)*(1.-smoothstep(.013,.017,radius))*(1.-night)*air*solar;
        sky+=vec3(.53,.71,1.)*flash*(.21+.5*dusk);
        gl_FragColor=vec4(sky,1.);
      }`
  }))
  // Test the dome against the opaque depth first in both the lake and
  // main views. Most of the lower hemisphere never needs shading.
  dome.renderOrder=100;scene.add(dome)
  const pos=[],attr=[]
  for(let i=0;i<4500;i++){
    const a=(random()-.5)*3.9,e=random()*1.25
    const d=520+random()*150
    pos.push(d*Math.sin(a)*Math.cos(e),d*Math.sin(e),-d*Math.cos(a)*Math.cos(e))
    attr.push(random(),random(),random())
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('variation',new T.Float32BufferAttribute(attr,3))
  const stars=new T.Points(geometry,new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 variation;uniform float clock,px,timelapse;varying vec4 c;
      void main(){
        vec3 v=position;
        float a=timelapse*.91;
        v.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*v.xy;
        float visibility=smoothstep(.07,.39,normalize(v).y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
        float power=pow(variation.x,7.);
        gl_PointSize=(1.2+3.6*power)*px;
        c=vec4(mix(vec3(.6,.79,1.),vec3(1.,.83,.66),variation.y),visibility*(.28+power)*(.87+.13*sin(clock*2.+variation.z*64.)));
      }`,
    fragmentShader:`varying vec4 c;void main(){gl_FragColor=vec4(c.rgb,c.a*pow(max(0.,1.-2.*length(gl_PointCoord-.5)),2.));}`
  }))
  stars.frustumCulled=false;scene.add(stars)
}

function mist(scene,u,cirrus){
  cirrus.wrapS=cirrus.wrapT=T.RepeatWrapping
  for(let i=0;i<2;i++){
    const layer=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
      uniforms:{...u,cirrus:{value:cirrus},layer:{value:i}},depthWrite:false,transparent:true,
      vertexShader:`varying vec2 q;void main(){
        q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader:`
        varying vec2 q;
        uniform sampler2D cirrus;
        uniform vec3 high,sunset;
        uniform float clock,layer,night;
        void main(){
          float swirl=sin(q.x*32.+clock*.14);
          float reach=q.y-.075*swirl;
          float a=texture2D(cirrus,vec2(q.x*1.18+clock*.0014,.4+reach*.23)).r;
          float b=texture2D(cirrus,vec2(q.x*.8-clock*.0018,.57+reach*.17)).r;
          float feather=smoothstep(.0,.27,q.y)*(1.-smoothstep(.58,.99,q.y));
          float v=(.11+.54*a+.38*b)*feather*(.82-.24*layer);
          vec3 c=mix(high,sunset,exp(-abs(q.x-.417)*12.))*(.74-.32*night);
          gl_FragColor=vec4(c,v);
        }`
    }))
    layer.position.set(0,i===0?39:3,i===0?-157:-56)
    layer.scale.set(i===0?551:227,i===0?38:8,1)
    layer.renderOrder=4+i;scene.add(layer)
  }
}

function stone(u,foreground=false){
  return new T.ShaderMaterial({
    uniforms:u,side:T.DoubleSide,vertexShader,
    defines:foreground?{LEDGE:1}:{},
    fragmentShader:`
      varying vec3 p,n;
      uniform sampler2D regolith,stoneMap;
      uniform vec3 high,haze,snow,sunset;
      uniform float frost,night,flash,air,heat;
      void main(){
        if(p.y<-.004)discard;
        vec3 normal=normalize(n);
        vec3 w=abs(normal);
        w=w*w*w;w/=max(.01,w.x+w.y+w.z);
        #ifdef LEDGE
          vec3 q=p*.31;
        #else
          vec3 q=p*.021;
        #endif
        vec2 k=vec2(.86,.23);
        vec2 o=vec2(.1,.015);
        float grain=dot(w,vec3(
          texture2D(stoneMap,o+k*fract(q.zy)).g,
          texture2D(stoneMap,o+k*fract(q.xz)).g,
          texture2D(stoneMap,o+k*fract(q.xy)).g));
        float strata=texture2D(regolith,q.xz*.47+q.y*.39).g;
        float relief=clamp(.21+grain*2.5+strata*.78,.17,1.46);
        float fold=texture2D(regolith,vec2(.83*q.x+.37*q.z,q.y*5.2+strata*.32)).r;
        relief*=.72+fold*.82;
        float dist=length(p-cameraPosition);
        float face=clamp(dot(normal,normalize(vec3(-.87,.14,.19)))+.35*(relief-.68),0.,1.);
        float windward=clamp(-.46*normal.x+.21*normal.z,-.4,.4);
        float deposit=normal.y+min(.4,p.y*.023)+.35*relief-.45+.26*windward;
        float cap=smoothstep(.36,.62,deposit);
        float scree=smoothstep(.11,.35,deposit)*(1.-cap);
        vec3 rock=vec3(.042,.058,.076)+high*.074;
        rock*=.81+.27*smoothstep(.21,.62,fold+strata*.18);
        cap*=mix(.59,1.,frost);
        vec3 albedo=mix(rock*(1.+scree*.34),snow*.76,cap);
        float occlusion=.57+.43*smoothstep(.26,1.06,relief);
        albedo*=occlusion;
        vec3 color=albedo*vec3(.19,.29,.39)*(.48+.65*relief);
        float summit=smoothstep(5.,19.,p.y+2.*strata);
        color+=albedo*face*(.22+.86*summit)*mix(vec3(.52,.71,.95),vec3(1.78,1.09,.84),summit)*relief;
        color+=sunset*face*summit*(.16+cap*.31)*(1.-night);
        float crest=smoothstep(.2,.9,normal.y)*smoothstep(8.,17.,p.y);
        color+=vec3(1.,.62,.39)*crest*(.09+.14*face)*(1.-night);
        #ifdef LEDGE
          color=mix(rock,high*.2,cap)*relief;
          color+=vec3(.24,.36,.47)*face*relief*.29;
          float vein=texture2D(regolith,p.xz*vec2(.76,1.93)).r;
          color*=.64+vein*.97;
          color+=frost*vec3(.15,.2,.26)*cap*relief;
          color+=sunset*.19*smoothstep(.79,1.,vein+.31*face)*cap*(1.-night);
          color+=heat*vec3(.65,.16,.023)*max(0.,1.-abs(normal.y))*relief;
        #else
          float fog=1.-exp(-mix(.00084,.0048,air)*dist);
          color=mix(color,haze*(.72+face*.39),fog);
          color+=high*air*.24*exp(-abs(p.y)*.61)*smoothstep(14.,105.,dist);
        #endif
        color+=vec3(1.,.25,.035)*heat*exp(-p.y*.38)*(.26+.36*relief);
        color+=vec3(.41,.63,1.)*flash*cap*.72;
        gl_FragColor=vec4(color*(1.-night*.42),1.);
      }`
  })
}

function ranges(scene,world,site,u,random){
  const height=relief(world.seed,site)
  const geom=new T.PlaneGeometry(1,1,312,132)
  const v=geom.attributes.position
  for(let i=0;i<v.count;i++){
    const t=.5+v.getY(i),z=-4-207*Math.pow(t,1.41)
    const x=v.getX(i)*(58-z*2.9)
    v.setXYZ(i,x,height(x,z),z)
  }
  geom.computeVertexNormals()
  const mountain=new T.Mesh(geom,stone(u))
  scene.add(mountain)
  // Thin out the distant mesh and the reflected landscape on slow GPUs.
  // Sample the full-resolution normals so lighting survives a level change.
  const low=new T.PlaneGeometry(1,1,156,66)
  const small=low.attributes
  for(let i=0;i<small.position.count;i++){
    const source=Math.floor(i/157)*626+(i%157)*2
    small.position.copyAt(i,v,source)
    small.normal.copyAt(i,geom.attributes.normal,source)
  }
  const trees=site.flora||world.id===2?forest(scene,site,u,height,world.seed):null
  const columns=site.terrain==='opal'||world.landing==='lava'||site.terrain==='ice'
  const rocks=new T.InstancedMesh(columns?new T.CylinderGeometry(.46,1,1,6):new T.DodecahedronGeometry(1,0),stone(u),136)
  const rock=new T.Object3D()
  for(let i=0;i<136;i++){
    const z=-10-random()*55,s=.052+random()**3*.8
    rock.position.set((i%2?1:-1)*(.6+random()*.75)*(-z*.33+1),-.07*s,z)
    rock.rotation.set(random()*.23,random()*6.28,random()*.14)
    if(columns){
      const side=i%2?1:-1
      rock.position.x+=side*(2.7+random()*3)
      rock.rotation.z=-side*.32*random()
      rock.scale.set(s*1.68,s*(site.terrain==='opal'?17:6),s*1.11)
    }else rock.scale.set(s*(1+random()),s*(site.ice?.66:.36),s)
    rock.updateMatrix();rocks.setMatrixAt(i,rock.matrix)
  }
  scene.add(rocks)
  return {mountain,geom,low,rocks,trees,height}
}

function reservoir(scene,u){
  const plane=new T.PlaneGeometry(540,240)
  plane.rotateX(-Math.PI*.5)
  const lake=new T.Mesh(plane,new T.ShaderMaterial({
    uniforms:u,vertexShader,
    fragmentShader:`
      varying vec3 p;
      uniform sampler2D mirror,regolith;
      uniform mat4 reflection;
      uniform float clock,heat,biolume,ground,air,flash,night;
      uniform vec3 impact;
      uniform vec3 haze,high,sunset;
      void main(){
        if(p.y<-.1)discard;
        if(ground>.5){
          float grit=texture2D(regolith,p.xz*.028).g;
          float strata=texture2D(regolith,p.xz*.0051).g;
          float ripple=.5+.5*sin(p.x*2.3-13.*p.z+strata*23.);
          vec3 slab=mix(vec3(.08,.097,.128),sunset*.51,air);
          vec3 earth=slab*(.21+grit*1.4+strata*.47+.083*ripple);
          gl_FragColor=vec4(mix(earth,haze,.68*air*smoothstep(7.,160.,-p.z)),1.);
          return;
        }
        vec4 q=reflection*vec4(p,1.);
        vec2 uv=q.xy/q.w*.5+.5;
        vec3 eye=normalize(cameraPosition-p);
        float up=abs(eye.y);
        vec2 move=vec2(clock*.007,clock*.018);
        vec2 a=texture2D(regolith,p.xz*vec2(.008,.035)+move).rg-.45;
        vec2 b=texture2D(regolith,p.zx*vec2(.094,.021)-move).gb-.45;
        float swellA=sin(dot(p.xz,vec2(1.7,4.6))+clock*1.9);
        float swellB=sin(dot(p.xz,vec2(-2.4,8.2))-clock*2.7+swellA*.74);
        float wave=a.r+b.r*.51+.068*swellA+.055*swellB;
        wave+=.095*sin(26.*p.z-clock*2.8+13.*a.x)*(1.-smoothstep(12.,58.,-p.z));
        float age=clock-impact.z;
        float radius=length(p.xz-impact.xy);
        float ripple=radius-2.45*age-.42;
        float swell=exp(-4.2*ripple*ripple-.58*max(0.,age))*step(0.,age);
        wave+=.65*swell*cos(13.*ripple);
        vec3 reflected=texture2D(mirror,clamp(uv+vec2(b.x*.019,wave*.11)*min(1.,.25+up*5.),.002,.998)).rgb;
        vec3 deep=high*vec3(.052,.113,.162);
        vec3 color=mix(deep,reflected*vec3(.71,.84,.97),.44+.45*pow(1.-up,2.));
        color+=haze*(.04+.11*wave);
        color+=vec3(.26,.62,.92)*swell*(.28+.21*cos(13.*ripple));
        float glint=exp(-abs(eye.x-.285+wave*.08)*22.)*(1.-night);
        color+=sunset*glint*(.09+1.19*smoothstep(.02,.38,wave));
        color+=vec3(1.,.83,.51)*glint*pow(max(0.,swellB*.49+.5),14.)*.69;
        color+=vec3(.06,.8,.92)*biolume*smoothstep(.16,.42,wave)*(.48+.42*sin(p.x*.7+p.z*.58+clock*.53));
        float fissure=1.-smoothstep(.009,.048,abs(a.r+.82*b.g+.11));
        color=mix(color,vec3(.09,.036,.026)+color*.31+vec3(1.2,.25,.018)*(.11+fissure+.52*smoothstep(.06,.4,wave)),heat);
        color+=vec3(.32,.49,.78)*flash*(.47+wave*.37);
        gl_FragColor=vec4(color,1.);
      }`
  }))
  lake.position.z=-102;scene.add(lake)
  return lake
}

export function valley(scene,world,site,texture){
  const random=rng(world.seed^7192)
  const [high,sunset,haze,snow]=colours(world,site).map(c=>new T.Vector3(...c))
  const mirrored=new T.PerspectiveCamera()
  const target=new T.WebGLRenderTarget(320,180)
  const galaxy=texture('cosmos'),regolith=texture('moon')
  galaxy.wrapS=galaxy.wrapT=regolith.wrapS=regolith.wrapT=T.RepeatWrapping
  const dry=['mare','dunes','salt','tundra','basalt'].includes(site.terrain)
  const u={
    solar:{value:1},ground:{value:Number(dry)},air:{value:Number(site.weather!=='Vacuum')},flash:{value:0},
    stoneMap:{value:texture('basalt')},clock:{value:0},offset:{value:random()*1.3},timelapse:{value:0},night:{value:0},px:{value:1},
    high:{value:high},sunset:{value:sunset},haze:{value:haze},snow:{value:snow},
    frost:{value:Number(site.ice)},heat:{value:Number(world.landing==='lava')},
    biolume:{value:Number(site.ocean)},galaxy:{value:galaxy},regolith:{value:regolith},
    impact:{value:new T.Vector3(0,0,-100)},
    mirror:{value:target.texture},reflection:{value:new T.Matrix4()}
  }
  atmosphere(scene,u,random)
  const {mountain,geom,low,rocks,trees,height}=ranges(scene,world,site,u,random)
  if(site.weather!=='Vacuum')mist(scene,u,texture('cirrus'))
  const life=inhabitants(scene,world,u)
  const drift=world.id===20?skyIslands(scene,u,world.seed):null
  const lake=reservoir(scene,u)
  const sheets=site.weather!=='Vacuum'?cloudDeck(scene,u,texture('cirrus'),site):null
  const motes=weather(scene,u,site,random)
  // Keep the foreground on its own layer so the lake cannot reflect the
  // underside of the overhang, and the probe cannot reflect the lake itself.
  const platform=new T.Group()
  const shelf=new T.Mesh(new T.DodecahedronGeometry(1,6),stone(u,true))
  const position=shelf.geometry.attributes.position
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    position.setXYZ(i,x*2.05,Math.min(.46,y)*2+.014*Math.sin(39*x+22*z)+.011*Math.cos(63*x-23*z),z*1.04)
  }
  shelf.geometry.computeVertexNormals();shelf.position.set(1.16,-.93,.3)
  platform.add(shelf);scene.add(platform)
  let last=-Infinity,prevMirror=-Infinity
  return {platform,u,life,dry,height,dispose(){target.dispose();geom.dispose();low.dispose()},
    draw(renderer,camera,t,w,h,scale,refresh,quality){
      u.clock.value=t;u.px.value=scale;drift?.(t)
      // Reflections use a smaller buffer and a bounded refresh rate.
      const ratio=Math.min(.44,(quality<.83?328:498)/Math.max(w,h))
      const tw=Math.round(w*ratio),th=Math.round(h*ratio)
      const interval=quality<.7?.32:quality<.8?.214:.084
      const now=performance.now()/1000
      if(!dry&&(Math.abs(t-last)>interval||(refresh&&now-prevMirror>.065)||target.width!==tw||target.height!==th)){
        prevMirror=now
        target.setSize(tw,th)
        mirrored.copy(camera)
        mirrored.position.y*=-1
        const look=camera.getWorldDirection(new T.Vector3())
        look.y*=-1
        mirrored.lookAt(look.add(mirrored.position))
        mirrored.updateMatrixWorld()
        u.reflection.value.multiplyMatrices(mirrored.projectionMatrix,mirrored.matrixWorldInverse)
        const show=platform.visible
        platform.visible=lake.visible=false
        mountain.geometry=low
        if(trees)trees.visible=false
        if(sheets)sheets.visible=false
        if(motes)motes.visible=false
        rocks.visible=false
        renderer.setRenderTarget(target)
        renderer.render(scene,mirrored)
        renderer.setRenderTarget(null)
        platform.visible=show;lake.visible=true
        if(sheets)sheets.visible=true
        if(motes)motes.visible=true
        rocks.visible=true
        if(trees)trees.visible=true
        last=t
      }
      if(trees)trees.count=Math.min(trees.userData.full,quality<.71?380:1120)
      mountain.geometry=quality<.76?low:geom
      if(sheets)sheets.material.uniforms.samples.value=quality<.7?2:quality<.82?3:6
      renderer.render(scene,camera)
    }
  }
}
