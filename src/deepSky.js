import * as T from 'three'
import {contactTime,impactPath} from './observation.js'
import {sphere,corona} from './skyOptics.js'

const pi=Math.PI
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
const spark=`
  varying vec4 pigment;
  void main(){
    vec2 q=2.*gl_PointCoord-1.;
    float d=dot(q,q);
    if(d>1.)discard;
    float l=exp(-4.9*d)+.87*exp(-31.*d);
    gl_FragColor=vec4(pigment.rgb,pigment.a*l);
  }
`

// A single draw call per emitter. Age, position and expansion are functions
// of observation time, so the entire exposure works in reverse as well.
function emitter(root,rand,time,count,body){
  const geometry=new T.BufferGeometry()
  const initial=new Float32Array(count*4)
  for(let i=0;i<initial.length;i++)initial[i]=rand()
  geometry.setAttribute('seed',new T.BufferAttribute(initial,4))
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3))
  const material=new T.ShaderMaterial({
    ...additive,uniforms:{time},fragmentShader:spark,
    vertexShader:`
      uniform float time;
      attribute vec4 seed;
      varying vec4 pigment;
      const float tau=6.283185;
      void main(){
        vec3 p=vec3(0.);
        float size=2.;
        float r=seed.x;
        float a=seed.y*tau;
        float scatter=seed.w+seed.z-1.;
        vec3 blue=vec3(.39,.66,1.);
        vec3 gold=vec3(1.,.62,.31);
        ${body}
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(size*350./max(5.,-v.z),1.,32.);
      }`
  })
  const cloud=new T.Points(geometry,material)
  cloud.frustumCulled=false
  root.add(cloud)
  return cloud
}

function lens(root,time,galaxy){
  const plane=new T.PlaneGeometry(4.7,4.7)
  const optical=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time,galaxy:{value:galaxy}},
    vertexShader:`varying vec2 v;void main(){v=(uv-.5)*4.7;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 v;
      uniform sampler2D galaxy;
      uniform float time;
      void main(){
        float d=max(.001,length(v));
        float a=atan(v.y,v.x);
        float bend=.34/(d+.08);
        vec2 ray=v*(1.-bend/d);
        vec3 lens=texture2D(galaxy,vec2(.65,.35)+ray*.055).rgb*.76;
        float warp=max(0.,1.-abs(v.x)*1.53);
        float lane=abs(v.y-.39*warp*warp);
        float radius=length(vec2(v.x,lane*5.));
        float drift=sin(radius*66.-time*2.+a*5.)*.07+.93;
        float disk=exp(-lane*(11.+8.*abs(v.x)))*(1.-smoothstep(.4,1.85,abs(v.x)))*drift;
        float ring=exp(-abs(d-.506)*30.);
        float halo=exp(-abs(d-.52)*6.);
        float lum=ring+disk*1.51+.2*halo;
        float dark=1.-smoothstep(.47,.51,d);
        vec3 col=mix(lens,vec3(.003,.004,.012),dark);
        col+=vec3(1.,.48,.16)*lum*(1.-.86*dark);
        col+=vec3(.31,.62,.83)*pow(lum,3.)*(1.-dark);
        gl_FragColor=vec4(col,(1.-smoothstep(.5,2.27,d))*min(1.,.58+lum+dark));
      }`
  })
  const screen=new T.Mesh(plane,optical)
  screen.rotation.z=.21;root.add(screen)
  return t=>{time.value=t;screen.rotation.z=.12+.014*t;screen.position.y=-.58+.64*Math.sin(t*.14)}
}

// Curved exposures use linked line segments in a common equatorial frame.
function trails(root,rand,time){
  const pos=[],colors=[]
  const steps=28
  for(let i=0;i<740;i++){
    const radius=.17+4.15*Math.sqrt(rand()),start=rand()*2*pi,z=rand()*.44
    const glow=.27+rand()*.7,extent=.03+.21*rand()
    for(let j=0;j<steps;j++)for(const k of [j,j+1]){
      const u=k/steps,a=start+extent*u
      pos.push(radius*Math.cos(a),radius*Math.sin(a),z)
      colors.push(.62*glow*u,.78*glow*u,glow*u)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const lines=new T.LineSegments(geometry,new T.LineBasicMaterial({...additive,vertexColors:true,opacity:.65}))
  lines.position.y=.6;root.add(lines)
  return t=>{time.value=t;lines.rotation.z=t*.054}
}

function prominence(root,rand,time){
  const sun=corona(time)
  root.add(sun)
  // Nested coronal loops, rooted at two points just inside the photosphere.
  const loops=new T.Group()
  const curve=new T.CatmullRomCurve3([
    new T.Vector3(.04,.54,.14),new T.Vector3(.02,.89,.11),
    new T.Vector3(.31,1.23,-.15),new T.Vector3(.56,1.12,-.27),
    new T.Vector3(.64,.79,-.08),new T.Vector3(.44,.32,.21)
  ])
  const positions=[]
  for(let i=0;i<120;i++){
    const x=(rand()-.5)*.134,y=(rand()-.5)*.29,z=(rand()-.5)*.12
    for(let j=0;j<48;j++)for(const k of [j,j+1]){
      const u=k/48,b=curve.getPoint(u),weight=Math.sin(pi*u)
      positions.push(b.x+x*weight+.045*Math.sin(u*11+z*8),b.y+y*weight,b.z+z*weight)
    }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  loops.add(new T.LineSegments(geom,new T.LineBasicMaterial({...additive,color:0xff8b44,opacity:.087})))
  root.add(loops)
  return t=>{
    time.value=t
    loops.rotation.z=.39-.052*t
    loops.rotation.y=.46*Math.sin(t*.39)
    loops.scale.y=.84+.48*Math.sin(t*.14)
    sun.position.y=loops.position.y=-.98+.82*Math.sin(t*.141)
  }
}

export function exposure(root,event,assets,rand,time){
  if(event==='Dark lens')return lens(root,time,assets.cosmos)
  if(event==='Star trails')return trails(root,rand,time)
  if(event==='Solar flare')return prominence(root,rand,time)
  if(event==='Copper moon'){
    const moon=sphere(assets.moon,{value:.245})
    const shader=moon.material
    shader.uniforms.eclipseTime=time
    shader.fragmentShader='uniform float eclipseTime;\n'+shader.fragmentShader.replace(
      'gl_FragColor=vec4(col,1.);',
      `float umbra=1.-smoothstep(1.1,1.68,length(N.xy-vec2((eclipseTime-11.)*.27,.17)));
       vec3 red=rock*vec3(.95,.254,.084)*(.28+.72*mu)+vec3(.046,.043,.069);
       float total=1.-smoothstep(.45,3.6,abs(eclipseTime-11.));
       gl_FragColor=vec4(mix(col,red,umbra)*(1.-total),1.);`)
    shader.uniforms.sun.value.set(-.16,.12,1.).normalize()
    root.add(moon)
    return t=>{time.value=t;moon.position.set(.5-t*.052,-.66+.68*Math.sin(.112*t),0)}
  }
  if(event==='Kilonova'){
    // Sample earlier positions along both inspirals. At coalescence the
    // same particles leave the plane in two sheets of expanding ejecta.
    const spiral=emitter(root,rand,time,6600,`
      float side=step(.5,seed.y);
      float lag=r*r*3.4;
      float left=max(0.,12.-time+lag);
      float angle=side*3.14159-5.4*sqrt(left);
      float radius=.36*sqrt(left);
      float age=max(0.,time-12.);
      float eject=smoothstep(0.,1.8,age);
      vec3 head=vec3(cos(angle),sin(angle),.12*scatter)*radius;
      float spread=.02+.14*r;
      head+=vec3(scatter,seed.z-.5,seed.w-.5)*spread;
      float az=a+side*.8+1.8*r;
      vec3 shell=vec3(cos(az),sin(az),.48*scatter);
      shell.z+=.21*sin(az*3.+r*2.);
      p=mix(head,shell*(.24+.55*sqrt(age))*(.53+.83*seed.w),eject);
      vec3 plasma=mix(blue,vec3(1.,.81,.5),side);
      float hot=exp(-pow(abs(time-12.15)*1.9,2.));
      size=1.8+seed.w*2.1+hot*5.;
      pigment=vec4(mix(plasma,mix(gold,vec3(1.,.93,.73),seed.z),eject),
        mix(.28*(1.-r),(.09+.35*seed.z)*(1.-smoothstep(6.,11.,age)),eject));
    `)
    return t=>{time.value=t;spiral.rotation.set(.92+.19*Math.sin(.28*t),.09,-.39+.035*t,'ZXY')}
  }
  if(event==='Star flock'){
    // Travelling phase differences roll from the centre to the wingtips.
    // Depth separates the folds when the flock banks over the water.
    const wings=emitter(root,rand,time,5400,`
      float span=2.*r-1.;
      float edge=abs(span);
      float chord=seed.y;
      float phase=time*1.12-3.3*edge-.83*chord;
      float height=(.16+.71*edge)*sin(phase);
      p.x=span*(2.06-.23*cos(phase));
      p.y=height+.14*cos(time*.46)+.4*(.5-chord)*(1.-edge);
      p.z=.86-1.33*edge-.94*chord*(1.-edge)+.28*cos(phase);
      float scatterWidth=.038+.37*chord*chord;
      p+=scatterWidth*vec3(sin(17.*a+time),scatter,cos(a*19.+time));
      float shimmer=.5+.5*cos(time*2.3+seed.z*17.+edge*4.);
      size=1.65+2.1*shimmer+1.4*seed.w;
      vec3 ice=mix(vec3(.17,.82,.81),vec3(.58,.57,1.),edge);
      pigment=vec4(mix(ice,vec3(1.,.89,.62),step(.95,seed.w)),(.17+.42*shimmer)*(1.-.76*chord));
    `)
    return t=>{
      time.value=t
      wings.rotation.set(.36,.52*Math.sin(t*.32),.24*Math.sin(t*.46))
      wings.position.set(.42*Math.sin(.31*t),.26+.18*Math.sin(.73*t),.22*t-2.3)
    }
  }
  if(event==='Spiral galaxy'){
    const stars=emitter(root,rand,time,22000,`
      r=pow(r,1.48);
      float arm=floor(seed.y*3.)*2.0944;
      a=arm+r*5.+scatter*(.51+exp(-5.*r)*4.)+.017*time/(r+.3);
      float off=(fract(seed.y*3.)-.5);
      p=vec3(r*2.36*cos(a),r*2.36*sin(a),off*(.08+.47*exp(-r*9.)));
      vec3 dust=mix(gold,blue,smoothstep(.02,.45,r));
      size=1.65+3.3*pow(seed.z,8.)+2.1*(1.-r);
      pigment=vec4(dust,.095+.46*pow(seed.z,6.));
    `)
    return t=>{time.value=t;stars.rotation.set(1.06+.18*Math.sin(t*.2),.12,.386,'ZXY')}
  }
  if(event==='Light echo'){
    emitter(root,rand,time,11600,`
      float lat=acos(2.*seed.w-1.);
      vec3 dir=vec3(sin(lat)*cos(a),cos(lat),sin(lat)*sin(a));
      float age=max(0.,time-2.-seed.z*.8);
      float billow=1.+.14*sin(a*9.+3.*lat)+.12*sin(lat*11.-a*3.);
      float radius=(.06+1.78*sqrt(age/16.))*billow*(.98-.43*pow(r,4.));
      p=dir*radius;
      size=1.9+seed.z*4.7;
      vec3 flame=mix(vec3(.97,.29,.12),vec3(.25,.8,1.),r);
      pigment=vec4(flame,(.17+.36*seed.z)*(1.-smoothstep(13.,21.,age)));
    `)
    return t=>{time.value=t;root.rotation.y=t*.03}
  }
  if(event==='Pulsar'){
    const jet=emitter(root,rand,time,5300,`
      float d=fract(r+time*.36);
      float w=.04+.23*d;
      float side=step(.5,seed.y)*2.-1.;
      a+=d*7.-time*1.2;
      p=vec3(cos(a*2.)*w*seed.z,d*2.35*side,sin(a*2.)*w*seed.z);
      pigment=vec4(mix(blue,vec3(.81,.66,.98),seed.z),.26*(1.-d));
      size=1.3+seed.w*4.;
    `)
    const disc=emitter(root,rand,time,3200,`
      a+=time/(.24+r);float w=.63*r;
      p=vec3(cos(a)*w,.057*scatter,sin(a)*w);
      pigment=vec4(mix(vec3(.88,.86,.98),blue,r),.17);size=2.6;
    `)
    return t=>{time.value=t;disc.rotation.z=jet.rotation.z=.63+.21*Math.sin(t*.5);disc.rotation.x=jet.rotation.x=.47*Math.cos(t*.65)}
  }
  if(event==='Star nursery'){
    const cloud=emitter(root,rand,time,14500,`
      float arm=floor(seed.z*5.)*1.2566;
      float bend=arm+1.4*sin(3.*r+arm)+time*.018;
      float thickness=sin(3.14*r)*.3;
      float distanceToCore=r*2.12;
      p=vec3(cos(bend)*distanceToCore,sin(bend)*distanceToCore*.73,.74*sin(arm*2.+r*3.));
      p+=thickness*vec3(cos(a),sin(a),seed.z-.5)*seed.w*2.;
      float spark=step(.994,seed.y);
      vec3 gas=mix(vec3(.27,.65,.89),vec3(.95,.29,.22),smoothstep(.18,.65,r));
      size=mix(5.+seed.z*10.,5.,spark);
      pigment=vec4(mix(gas,vec3(.95,.99,1.),spark),.012+spark*.91);
    `)
    return t=>{time.value=t;cloud.rotation.y=t*.041-.41}
  }
  if(event==='Fireball'){
    emitter(root,rand,time,2950,`
      float trail=pow(r,2.);
      float burst=smoothstep(7.,13.,time);
      float age=time-trail*(3.1+seed.z*burst);
      float diverge=(.008+burst*.48)*trail;
      p=vec3(2.34-age*.229,1.62-.163*age+.046*trail,.26*age-2.);
      p.xy+=vec2(cos(a),sin(a))*diverge*seed.w;
      p.y-=burst*trail*.51;
      size=1.2+seed.z*4.;
      pigment=vec4(mix(vec3(1.,.41,.13),vec3(.4,.88,1.),smoothstep(.1,.64,r)),.51*(1.-r));
    `)
    return t=>{time.value=t}
  }
  throw Error('Unknown exposure')
}

// Shared world-space origin at the valley floor. The ice sheds a wake
// along its incoming vector, then showers the basin with ballistic debris.
export function impact(root,rand,time){
  const stone=new T.IcosahedronGeometry(1,3)
  const v=stone.attributes.position
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
    const k=1.38+.14*Math.cos(6*x+3*z)*Math.sin(7*y)+.09*Math.sin(18*x-7*z)
    v.setXYZ(i,x*k,y*k*.81,z*k)
  }
  stone.computeVertexNormals()
  const rock=new T.Mesh(stone,new T.MeshStandardMaterial({color:0x614138,roughness:.94,emissive:0x892406}))
  root.add(rock)
  const wake=emitter(root,rand,time,3000,`
    float lag=r*r;
    float width=(1.15+lag*5.8)*sqrt(seed.z);
    p=vec3(-16.,34.,-80.)*lag+vec3(cos(a),sin(a),scatter)*width;
    p.x+=sin(lag*9.-time*3.)*lag*2.;
    vec3 fire=mix(vec3(1.,.27,.041),vec3(.48,.78,1.),smoothstep(.02,.64,lag));
    size=(.82+seed.w*1.6)*(1.-lag*.66);
    pigment=vec4(fire,(.13+.25*seed.w)*(1.-lag));
  `)
  emitter(root,rand,time,2400,`
    float t=max(0.,time-${contactTime}.);
    float speed=6.+r*21.;
    float radius=t*speed;
    float height=t*(6.+seed.w*23.-15.*t);
    if(seed.z<.37){
      radius=23.*sqrt(t)*(1.+scatter*.058);
      height=.2+seed.z*1.7;
    }
    p=vec3(cos(a)*radius,height,sin(a)*radius);
    size=.38+.89*seed.z;
    pigment=vec4(mix(vec3(1.,.23,.05),vec3(1.,.94,.68),r),
      step(${contactTime}.,time)*(1.-smoothstep(.18,1.48,t))*.68);
  `)
  return t=>{
    time.value=t
    const p=impactPath(t)
    rock.position.set(p.x,p.y,p.z)
    rock.rotation.set(t*.51,t*.74,.26)
    wake.position.copy(rock.position)
    wake.visible=rock.visible=t<contactTime
  }
}
