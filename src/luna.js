import * as T from 'three'
import {waitForPrograms} from './quality.js'

// One pair of segmented forewings, two scalloped hindwings and long, flexible tails.
// Source geometry for the butterfly in the Moonrise film. The compositor grades it blue.
const vertex=`
  varying vec2 st;
  varying float shine;
  uniform float beat, side, lobe;
  void main(){
    st=uv;
    vec3 p=position;
    float span=uv.x;
    float twist=(.46+.54*cos(beat-span*.86-uv.y*.6-lobe*.54));
    float fold=1.08*twist-.22-.13*lobe;
    p.z+=.078*span*sin(7.*span-3.*uv.y+beat)+.09*sin(uv.y*3.14)*span;
    p.x*=cos(fold)*side;
    p.z+=position.x*sin(fold);
    shine=.5+.5*sin(fold*3.+side*.9-uv.y*1.9);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`
const fragment=`
  varying vec2 st;
  varying float shine;
  uniform float lobe;
  uniform vec3 tint;
  uniform bool blue;
  float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
  float line(float x,float r){return 1.-smoothstep(r,r+max(.001,fwidth(x)),abs(x));}
  void main(){
    float s=st.x,v=st.y;
    float cell=v*9.+s*.45*sin(v*9.);
    float f=fract(cell);
    float edge=s+.014*cos(cell*6.283);
    float fleck=hash(floor(st*vec2(600.,380.)));
    vec3 ink=vec3(.004,.008,.018);
    vec3 brass=vec3(1.,.49,.125);
    vec3 lacquer=mix(vec3(.32,.025,.003),vec3(1.,.29,.02),smoothstep(.1,.82,s+.22*sin(v*6.)));
    vec3 c=mix(ink, lacquer,.95*smoothstep(.015,.16,s));
    c*=.67+.36*sin(f*3.1415)+.23*sin(s*57.+v*12.)*s;
    c=mix(c,ink,.93*smoothstep(.72,.89,edge+.04*sin(v*10.)));
    c=mix(c,ink,.79*line(f-.5,.03)*smoothstep(.12,.35,s));
    c+=brass*(.6*line(f-.437,.006)*s+.48*line(edge-.85,.004)+.95*line(edge-.967,.005));
    c+=vec3(1.,.85,.39)*line(edge-.91,.015)*smoothstep(.24,.43,abs(.5-f));
    c=mix(c,ink,.92*line(v-.1*sin(s*3.14),.018));
    c+=brass*line(v-.11*sin(s*3.14),.006);
    vec2 z=(st-vec2(.568,.37+lobe*.12))*vec2(1.,.71);
    float d=length(z);
    c=mix(c,ink,1.-smoothstep(.112,.119,d));
    c+=brass*(line(d-.114,.005)*1.6+line(d-.078,.002)+line(length(z+vec2(.028,.0))-.048,.009)*smoothstep(-.04,.04,z.y));
    c+=vec3(1.,.8,.41)*(line(z.x,.003)*line(z.y,.035)+line(z.y,.003)*line(z.x,.022));
    c+=.14*tint*shine*smoothstep(.72,.95,s);
    c*=.84+fleck*.32;
    c*=.6+.8*shine;
    c+=brass*(line(v-.995,.006)+line(v,.009)+line(s-.996,.005))*1.28;
    if(blue)c=vec3(.015*c.r+.19*c.b,.135*c.r+.58*c.g,1.46*c.r+.36*c.g);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`

function panel(lobe){
  const mesh=new T.PlaneGeometry(1,1,36,46)
  const {position,uv}=mesh.attributes
  for(let i=0;i<position.count;i++){
    const s=uv.getX(i),v=uv.getY(i)
    const t=v*(lobe?1.33:1.13)+(lobe?.1:-.8)
    const reach=lobe?.77-.31*v+.16*Math.sin(3.3*v):1.1-.41*v+.047*Math.sin(5*v)
    const r=(reach+.014*Math.sin(v*56)*v)*s
    position.setXYZ(i,.034+r*Math.cos(t),.13-lobe*.12-r*Math.sin(t)-.16*Math.sin(s*3.14)*(1-v),-.09*lobe)
  }
  mesh.computeBoundingSphere()
  return mesh
}
export function luna(air='#addfff',blue=false){
  const body=new T.Group(),beat={value:0},tint={value:new T.Color(air)}
  const gold=new T.MeshBasicMaterial({color:blue?0x9edfff:0xffce77}),dark=new T.MeshBasicMaterial({color:0x161422})
  const shell=new T.SphereGeometry(1,14,10)
  function bead(parent,material,x,y,z,w,h){
    const node=new T.Mesh(shell,material)
    node.position.set(x,y,z);node.scale.set(w,h,w)
    parent.add(node)
  }
  for(let lobe=0;lobe<2;lobe++){
    const surface=panel(lobe)
    for(const side of [-1,1]){
      const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,
        uniforms:{beat,tint,blue:{value:blue},side:{value:side},lobe:{value:lobe}}})
      body.add(new T.Mesh(surface,material))
    }
  }
  const tails=[]
  for(const side of [-1,1]){
    const points=[[.01,.18,0],[.09,.31,0],[.198,.38,.04],[.23,.49,.025]]
    const arc=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x*side,y,z)))
    body.add(new T.Mesh(new T.TubeGeometry(arc,16,.007,5,false),gold))
    bead(body,gold,.23*side,.49,.025,.012,.023)
    const ribbon=new T.PlaneGeometry(1,1,1,32)
    const pennant=new T.Mesh(ribbon,new T.MeshBasicMaterial({color:blue?0x449aff:0xff651c,side:T.DoubleSide}))
    pennant.frustumCulled=false
    tails.push([ribbon.attributes.position,side])
    body.add(pennant)
  }
  bead(body,dark,0,.03,.073,.067,.215)
  for(let i=-2;i<=3;i++)bead(body,gold,0,.035+i*.05,.066,.07-i*i*.003,.009)
  bead(body,gold,0,.219,.085,.046,.048)
  function advance(t,bank=0,boost=0,phase=t*5.5){
    beat.value=phase
    for(const [p,side] of tails){
      for(let i=0;i<p.count;i++){
        const a=Math.floor(i/2)/32
        const width=(i%2-.5)*(.11-.075*a)*(.82+.18*Math.cos(a*7))
        const flow=Math.sin(10*a-t*Math.PI*1.25+side*.34)*a
        p.setXYZ(i,side*(.1+.28*Math.sin(2.24*a))+.137*flow+width-bank*.51*a*a,
          -.055-a*(.75+boost*.16)+width*.5*side,.083*flow-.1)
      }
      p.needsUpdate=true
    }
  }
  advance(0)
  function dispose(){
    const resources=new Set()
    body.traverse(n=>{if(n.isMesh){resources.add(n.geometry);resources.add(n.material)}})
    resources.forEach(r=>r.dispose())
  }
  return {body,advance,dispose}
}

export function portrait(canvas,air,recording=false,blue=false){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:recording})
  const camera=new T.PerspectiveCamera(40,1,.1,20),scene=new T.Scene()
  const moth=luna(air,blue)
  camera.position.z=3.51
  scene.add(moth.body)
  // Reading clientWidth after every guide transform forces synchronous
  // style updates. Only remeasure when its CSS box actually changes.
  let size,width
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{width=undefined}):null
  observer?.observe(canvas)
  function frame(t,bank=0,pitch=0,thrust=0,film=false){
    if(!film&&(!observer||width===undefined))width=canvas.clientWidth
    const pixels=film?512:Math.min(440,Math.ceil(width*Math.min(devicePixelRatio,2)))
    if(size!==pixels){size=pixels;renderer.setSize(size,size,false)}
    const a=t*Math.PI/4
    moth.body.rotation.set(film?.12+.33*Math.sin(2*a):.31+pitch*.36,.32*Math.sin(film?a:t*.9)-bank*.76,
      film?.22*Math.cos(a*2)-.16:-bank*.47+.034*Math.sin(t*2))
    moth.body.position.y=film?0:.044*Math.sin(3*t)
    moth.advance(t,bank,thrust,film?a*7+.58*Math.sin(2*a)+2.71:undefined)
    renderer.render(scene,camera)
  }
  function prepare(){
    // This renderer belongs only to the guide. Bound the wait for its
    // WebGL programs so a lost context can't leave a compile poll alive.
    renderer.compile(scene,camera)
    return waitForPrograms(renderer.getContext(),renderer.info.programs.map(p=>p.program))
  }
  return {frame,prepare,dispose(){observer?.disconnect();moth.dispose();renderer.dispose()}}
}
