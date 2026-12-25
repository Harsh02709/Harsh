import * as T from 'three'

// All coordinates are relative to the centre and radius of this body.
// Project the sunlight ray onto its equatorial plane for the ring shadow.
const vertexShader=`
  varying vec3 n,local,toEye;
  varying float elevation;
  varying vec2 st;
  void main(){
    st=uv;
    local=position;
    elevation=normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition).y;
    n=normalMatrix*normal;
    vec4 p=modelViewMatrix*vec4(position,1.);
    toEye=-p.xyz;
    gl_Position=projectionMatrix*p;
  }
`
const fragmentShader=`
  varying vec3 n,local,toEye;
  varying vec2 st;
  varying float elevation;
  uniform sampler2D globe,bands;
  uniform float spin,relief,air;
  uniform vec3 sun,tint;
  uniform bool giant;
  void main(){
    vec2 u=vec2(fract(st.x+spin),st.y);
    vec3 rock=texture2D(globe,u).rgb;
    vec3 ray=normalize(toEye);
    vec3 N=normalize(n);
    float mu=max(0.,dot(N,ray));
    float light=dot(N,sun);
    // Resolve crater edges with a central difference at one texel.
    vec2 px=1./vec2(textureSize(globe,0));
    float h=texture2D(globe,u-vec2(px.x,0.)).g-texture2D(globe,u+vec2(px.x,0.)).g;
    float v=texture2D(globe,u+vec2(0.,px.y)).g-texture2D(globe,u-vec2(0.,px.y)).g;
    float incidence=max(0.,light+(h+v)*relief*(1.-.77*light));
    float direct=pow(incidence,.59)*smoothstep(-.045,.075,light);
    if(giant){
      vec3 s=normalize(vec3(-.57,.68,.45));
      float d=-local.y/s.y;
      float r=length(local+d*s);
      if(d>0.&&r>1.18&&r<2.27)direct*=1.-.74*texture2D(bands,vec2((r-1.18)/1.09,.5)).a;
    }
    vec3 key=vec3(1.17,1.08,.99)*direct;
    vec3 col=rock*(key+vec3(.049,.078,.14)*(.7+.3*mu));
    col+=vec3(.012,.023,.05);
    col+=tint*pow(1.-mu,3.8)*(.05+air*smoothstep(-.5,.6,light));
    // Atmospheric extinction is stronger for the long path over the ridge.
    float path=exp(-4.3*max(elevation,0.));
    col=mix(col,vec3(.28,.34,.46)+vec3(.26,.09,.01)*path,.82*path);
    gl_FragColor=vec4(col,1.);
  }
`
export function sphere(map,spin,bands){
  const giant=!!bands,moon=map.name==='moon'
  return new T.Mesh(new T.SphereGeometry(1,96,56),new T.ShaderMaterial({
    vertexShader,fragmentShader,uniforms:{
      globe:{value:map},spin,bands:{value:bands||map},giant:{value:giant},
      sun:{value:new T.Vector3(-.75,.47,giant?.62:.27).normalize()},
      tint:{value:giant?new T.Vector3(1,.81,.48):new T.Vector3(.44,.72,1)},
      relief:{value:moon?.86:.16},air:{value:moon?.14:.53}
    }
  }))
}
export function rings(bands){
  const disc=new T.Mesh(new T.RingGeometry(1.18,2.27,228),new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,
    uniforms:{bands:{value:bands}},vertexShader,fragmentShader:`
      varying vec3 local;
      uniform sampler2D bands;
      void main(){
        vec3 p=vec3(local.x,0.,-local.y);
        vec3 sun=normalize(vec3(-.57,.68,.45));
        float d=max(0.,-dot(p,sun));
        float lit=smoothstep(.94,1.04,length(p+sun*d));
        vec4 b=texture2D(bands,vec2((length(p)-1.18)/1.09,.5));
        gl_FragColor=vec4((b.rgb*vec3(1.27,1.14,.94)+.1)*mix(.17,1.,lit),min(.88,b.a*1.19));
      }`
  }))
  disc.rotation.x=-Math.PI/2
  return disc
}

export function solarProbe(){
  const probe=new T.Group()
  const metal=(color,shine)=>new T.MeshPhongMaterial({color,shininess:shine,specular:0xbecde3})
  const gold=metal(0xe5a442,22),silver=metal(0xbcc6d5,42),dark=metal(0x172233,16)
  const box=new T.BoxGeometry(),rod=new T.CylinderGeometry(1,1,1,12)
  const add=(geometry,material,x,y,z,a,b,d)=>{
    const m=new T.Mesh(geometry,material)
    m.position.set(x,y,z);m.scale.set(a,b,d);probe.add(m)
    return m
  }
  const panel=new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader,fragmentShader:`
      varying vec3 n,toEye;
      varying vec2 st;
      void main(){
        vec2 cell=fract(st*vec2(14.,6.));
        vec2 edge=min(cell,1.-cell);
        float wires=1.-smoothstep(.016,.049,min(edge.x,edge.y));
        vec3 face=vec3(.038,.107,.24)+vec3(.07,.19,.36)*st.y;
        float lobe=pow(abs(dot(normalize(n),normalize(normalize(toEye)+vec3(-.74,.48,.38)))),12.);
        gl_FragColor=vec4(face+wires*vec3(.4,.45,.56)+vec3(.4,.34,.27)*lobe,1.);
      }`
  })
  const plate=new T.PlaneGeometry()
  for(const s of [-1,1]){
    add(box,silver,s*.595,0,0,.84,.34,.022)
    add(plate,panel,s*.595,0,.014,.81,.311,1)
    add(box,silver,s*.59,0,.019,.016,.341,.01)
    add(box,dark,s*.59,0,-.014,.79,.29,.01)
    add(rod,gold,s*.16,0,0,.024,.26,.024).rotation.z=1.57
    add(box,gold,s*.115,-.025,0,.04,.27,.19)
  }
  add(box,silver,0,0,0,.19,.46,.23)
  add(box,gold,0,0,.109,.22,.32,.064)
  add(box,dark,0,.163,.145,.18,.038,.03)
  add(rod,silver,0,.274,0,.024,.26,.024)
  add(rod,gold,0,-.225,0,.12,.088,.12)
  const dish=new T.SphereGeometry(1,24,10,0,Math.PI*2,1.99,Math.PI-1.99)
  silver.side=T.DoubleSide
  add(dish,silver,0,.378,0,.19,.12,.19).rotation.x=.39
  add(rod,dark,0,.38,.011,.008,.14,.008)
  add(box,new T.MeshBasicMaterial({color:0xffca86}),0,.46,.011,.033,.036,.033)
  return probe
}

// Fold the curtain through the view volume. Radiance is highest just
// above its lower edge. Two ribbons run at different speeds and depths.
export function curtain(time,layer,phase){
  const geom=new T.PlaneGeometry(1,1,170,18)
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{time,layer:{value:layer},phase:{value:phase}},
    vertexShader:`
      varying vec2 st;
      uniform float time,layer,phase;
      void main(){
        st=uv;
        float u=uv.x*11.+layer*2.2+time*.23+phase;
        float y=sin(u)*.49+sin(2.7*u-time*.51)*.18+sin(4.3*u)*.06;
        vec3 p=vec3(position.x*10.,y+uv.y*(1.3+.48*sin(2.*u))-.5+layer*.26,1.3*sin(u*1.52)-layer*.91);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      uniform float time,layer;
      void main(){
        float v=st.y;
        float u=st.x+.015*sin(st.x*17.+time*.2)-time*.012;
        float strands=.64+.09*cos(159.*u)+.11*sin(357.*u)+.09*cos(588.*u+.15*v)+.1*cos(36.*u);
        float edge=smoothstep(0.,.105,v)*pow(1.-v,2.1)*smoothstep(0.,.21,min(st.x,1.-st.x));
        vec3 c=mix(vec3(.11,.96,.67),vec3(.42,.31,.97),smoothstep(.02,.6,v+.15*layer));
        gl_FragColor=vec4(c,strands*edge*.98);
      }`
  })
  const veil=new T.Mesh(geom,mat)
  veil.frustumCulled=false
  return veil
}
// A radial field of streamers surrounds a solid photosphere. The obscuring
// body is a separate, nearer mesh, so tracking changes the occultation.
export function corona(time){
  return new T.Mesh(new T.PlaneGeometry(4.6,4.6),new T.ShaderMaterial({
    transparent:true,depthWrite:false,vertexShader,uniforms:{time},
    fragmentShader:`
      varying vec2 st;
      uniform float time;
      void main(){
        vec2 p=(st-.5)*4.6;
        float r=length(p),a=atan(p.y,p.x);
        float rays=.32+.15*cos(11.*a-time*.2)+.09*sin(37.*a+time*.4)+.05*sin(113.*a-2.*r);
        float d=max(0.,r-.589);
        float arc=exp(-33.*d);
        float tail=(.46+rays)*exp(-d*(3.8-2.1*rays))*(1.-smoothstep(1.65,2.29,r));
        vec3 hue=mix(vec3(1.,.49,.19),vec3(1.,.94,.76),arc);
        gl_FragColor=vec4(hue,min(1.,tail+arc));
      }`
  }))
}

export function storm(time,phase){
  return new T.Mesh(new T.PlaneGeometry(6.3,2.69),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time,phase:{value:phase}},vertexShader,
    fragmentShader:`
      varying vec2 st;
      uniform float time,phase;
      float hash(vec2 v){
        vec3 q=fract(v.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float cloud(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
            mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float ridge(float y){
        return .10*(cloud(vec2(y*7.,phase))-.5)+.046*(cloud(vec2(y*26.,phase))-.5)
          +.016*(cloud(vec2(y*71.,phase))-.5);
      }
      void main(){
        vec2 p=st*vec2(5.,2.)+vec2(time*.07,phase);
        float noise=.49*cloud(p*2.)+.28*cloud(p*4.4)+.14*cloud(p*9.)+.065*cloud(p*19.)+.03*cloud(p*39.);
        float field=1.-smoothstep(.17,.54,length(st-.5)+(.5-noise)*.44);
        float peak=exp(-pow(abs(3.9*sin(time*.62832)),2.));
        float x=st.x-.5-.147*sin(1.4*floor((time+2.5)/5.));
        float glow=exp(-length(vec2(x*12.,(st.y-.62)*4.)));
        float bolt=abs(x-ridge(st.y));
        float fork=abs(x+.21*(st.y-.52)-ridge(.52)-.62*(ridge(st.y*1.6)-ridge(.832)));
        float spark=(exp(-bolt*630.)+exp(-fork*900.)*.54*step(st.y,.52))
          *smoothstep(.06,.23,st.y)*(1.-smoothstep(.63,.78,st.y));
        vec3 color=vec3(.045,.062,.104)+max(0.,noise-.39)*vec3(.41,.49,.74);
        color+=vec3(.55,.66,1.)*(peak*glow*2.3*noise+spark*(.17+peak*1.5));
        gl_FragColor=vec4(color,field*min(1.,.74+peak));
      }`
  }))
}
