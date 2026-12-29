const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./lookout-FFgxNHZY.js","./puppet-mqJWxPI6.js","./three-renderer-CWog7S5t.js","./three-core-B_aTZWFh.js","./model-loader-VWn39ZJi.js","./index-B97Te5Uk.js","./index-C1J8m9RR.css","./main-y4uk7kb4.js","./main-1Au1L3Lq.css"])))=>i.map(i=>d[i]);
import{_ as Ze}from"./index-B97Te5Uk.js";import{c as ae,i as He,a as $e,r as Ue,f as Ke,b as Qe,d as we,s as ye,e as Je}from"./Landing-BTR3FcW4.js";import{W as et}from"./three-renderer-CWog7S5t.js";import{an as L,av as X,ak as M,cL as De,V as F,bs as oe,D as Z,cR as tt,d2 as Ae,cq as at,al as Y,am as ge,cw as ne,d1 as W,ct as qe,cp as je,cx as ce,cM as ot,g as Fe,cg as le,cj as fe,P as Le,b as it,a1 as Ne,M as st,cP as Ee,B as rt,cY as nt,cO as ct,cf as Ce,cQ as lt,ck as ft,cy as pt,d3 as dt,af as vt,d4 as mt,ci as ut}from"./three-core-B_aTZWFh.js";import{i as ht,b as U}from"./main-y4uk7kb4.js";import{a as gt}from"./instruments-CdRfmTPk.js";import{s as xt,g as wt}from"./quality-xfqZVdJA.js";import"./pilot-BYmU6jdl.js";const pe=`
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
`,yt=`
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
    vec3 key=vec3(1.63,1.56,1.49)*direct;
    vec3 col=rock*(key+vec3(.049,.078,.14)*(.7+.3*mu));
    col+=vec3(.012,.023,.05);
    col+=tint*pow(1.-mu,3.8)*(.05+air*smoothstep(-.5,.6,light));
    // Atmospheric extinction is stronger for the long path over the ridge.
    float path=exp(-6.2*max(elevation,0.));
    col=mix(col,vec3(.28,.34,.46)+vec3(.26,.09,.01)*path,.6*path);
    gl_FragColor=vec4(col,1.);
  }
`;function $(t,a,s){const r=!!s,e=t.name==="moon";return new L(new De(1,96,56),new M({vertexShader:pe,fragmentShader:yt,uniforms:{globe:{value:t},spin:a,bands:{value:s||t},giant:{value:r},sun:{value:new F(-.75,.47,r?.62:.27).normalize()},tint:{value:r?new F(1,.81,.48):new F(.44,.72,1)},relief:{value:e?.86:.16},air:{value:e?.14:.53}}}))}function bt(t){const a=new L(new tt(1.18,2.27,228),new M({side:Z,transparent:!0,depthWrite:!1,uniforms:{bands:{value:t}},vertexShader:pe,fragmentShader:`
      varying vec3 local;
      uniform sampler2D bands;
      void main(){
        vec3 p=vec3(local.x,0.,-local.y);
        vec3 sun=normalize(vec3(-.57,.68,.45));
        float d=max(0.,-dot(p,sun));
        float lit=smoothstep(.94,1.04,length(p+sun*d));
        vec4 b=texture2D(bands,vec2((length(p)-1.18)/1.09,.5));
        gl_FragColor=vec4((b.rgb*vec3(1.27,1.14,.94)+.1)*mix(.17,1.,lit),min(.88,b.a*1.19));
      }`}));return a.rotation.x=-Math.PI/2,a}function Pe(t,a,s){const r=new X(1,1,170,18),e=new M({side:Z,transparent:!0,blending:oe,depthWrite:!1,uniforms:{time:t,layer:{value:a},phase:{value:s}},vertexShader:`
      varying vec2 st;
      uniform float time,layer,phase;
      void main(){
        st=uv;
        float u=uv.x*11.+layer*2.2+time*.23+phase;
        float y=sin(u)*.49+sin(2.7*u-time*.51)*.18+sin(4.3*u)*.06;
        vec3 p=vec3(position.x*10.,y+uv.y*(1.3+.48*sin(2.*u))-.5+layer*.26,1.3*sin(u*1.52)-layer*.91);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,fragmentShader:`
      varying vec2 st;
      uniform float time,layer;
      void main(){
        float v=st.y;
        float u=st.x+.015*sin(st.x*17.+time*.2)-time*.012;
        float strands=.64+.09*cos(159.*u)+.11*sin(357.*u)+.09*cos(588.*u+.15*v)+.1*cos(36.*u);
        float edge=smoothstep(0.,.105,v)*pow(1.-v,2.1)*smoothstep(0.,.21,min(st.x,1.-st.x));
        vec3 c=mix(vec3(.11,.96,.67),vec3(.42,.31,.97),smoothstep(.02,.6,v+.15*layer));
        gl_FragColor=vec4(c,strands*edge*.98);
      }`}),o=new L(r,e);return o.frustumCulled=!1,o}function Ie(t){return new L(new X(4.6,4.6),new M({transparent:!0,depthWrite:!1,vertexShader:pe,uniforms:{time:t},fragmentShader:`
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
      }`}))}function Mt(t,a){return new L(new X(6.3,2.69),new M({transparent:!0,depthWrite:!1,uniforms:{time:t,phase:{value:a}},vertexShader:pe,fragmentShader:`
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
      }`}))}const Ve=Math.PI,be={transparent:!0,depthWrite:!1,blending:oe},zt=`
  varying vec4 pigment;
  void main(){
    vec2 q=2.*gl_PointCoord-1.;
    float d=dot(q,q);
    if(d>1.)discard;
    float l=exp(-4.9*d)+.87*exp(-31.*d);
    gl_FragColor=vec4(pigment.rgb,pigment.a*l);
  }
`;function G(t,a,s,r,e){const o=new Y,i=new Float32Array(r*4);for(let f=0;f<i.length;f++)i[f]=a();o.setAttribute("seed",new ge(i,4)),o.setAttribute("position",new ge(new Float32Array(r*3),3));const n=new M({...be,uniforms:{time:s},fragmentShader:zt,vertexShader:`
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
        ${e}
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(size*350./max(5.,-v.z),1.,32.);
      }`}),l=new ne(o,n);return l.frustumCulled=!1,t.add(l),l}function kt(t,a,s){const r=new X(4.7,4.7),e=new M({transparent:!0,depthWrite:!1,uniforms:{time:a,galaxy:{value:s}},vertexShader:"varying vec2 v;void main(){v=(uv-.5)*4.7;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`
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
      }`}),o=new L(r,e);return o.rotation.z=.21,t.add(o),i=>{a.value=i,o.rotation.z=.12+.014*i,o.position.y=-.58+.64*Math.sin(i*.14)}}function St(t,a,s){const r=[],e=[];for(let l=0;l<740;l++){const f=.17+4.15*Math.sqrt(a()),c=a()*2*Ve,p=a()*.44,d=.27+a()*.7,m=.03+.21*a();for(let u=0;u<28;u++)for(const v of[u,u+1]){const g=v/28,x=c+m*g;r.push(f*Math.cos(x),f*Math.sin(x),p),e.push(.62*d*g,.78*d*g,d*g)}}const i=new Y;i.setAttribute("position",new W(r,3)),i.setAttribute("color",new W(e,3));const n=new qe(i,new je({...be,vertexColors:!0,opacity:.65}));return n.position.y=.6,t.add(n),l=>{s.value=l,n.rotation.z=l*.054}}function Ct(t,a,s){const r=Ie(s);t.add(r);const e=new ce,o=new ot([new F(.04,.54,.14),new F(.02,.89,.11),new F(.31,1.23,-.15),new F(.56,1.12,-.27),new F(.64,.79,-.08),new F(.44,.32,.21)]),i=[];for(let l=0;l<120;l++){const f=(a()-.5)*.134,c=(a()-.5)*.29,p=(a()-.5)*.12;for(let d=0;d<48;d++)for(const m of[d,d+1]){const u=m/48,v=o.getPoint(u),g=Math.sin(Ve*u);i.push(v.x+f*g+.045*Math.sin(u*11+p*8),v.y+c*g,v.z+p*g)}}const n=new Y;return n.setAttribute("position",new W(i,3)),e.add(new qe(n,new je({...be,color:16747332,opacity:.087}))),t.add(e),l=>{s.value=l,e.rotation.z=.39-.052*l,e.rotation.y=.46*Math.sin(l*.39),e.scale.y=.84+.48*Math.sin(l*.14),r.position.y=e.position.y=-.98+.82*Math.sin(l*.141)}}function Pt(t,a,s,r,e){if(a==="Dark lens")return kt(t,e,s.cosmos);if(a==="Star trails")return St(t,r,e);if(a==="Solar flare")return Ct(t,r,e);if(a==="Copper moon"){const o=$(s.moon,{value:.245}),i=o.material;return i.uniforms.eclipseTime=e,i.fragmentShader=`uniform float eclipseTime;
`+i.fragmentShader.replace("gl_FragColor=vec4(col,1.);",`float umbra=1.-smoothstep(1.1,1.68,length(N.xy-vec2((eclipseTime-11.)*.27,.17)));
       vec3 red=rock*vec3(.95,.254,.084)*(.28+.72*mu)+vec3(.046,.043,.069);
       float total=1.-smoothstep(.45,3.6,abs(eclipseTime-11.));
       gl_FragColor=vec4(mix(col,red,umbra)*(1.-total),1.);`),i.uniforms.sun.value.set(-.16,.12,1).normalize(),t.add(o),n=>{e.value=n,o.position.set(.5-n*.052,-.66+.68*Math.sin(.112*n),0)}}if(a==="Kilonova"){const o=G(t,r,e,6600,`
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
    `);return i=>{e.value=i,o.rotation.set(.92+.19*Math.sin(.28*i),.09,-.39+.035*i,"ZXY")}}if(a==="Star flock"){const o=G(t,r,e,5400,`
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
    `);return i=>{e.value=i,o.rotation.set(.36,.52*Math.sin(i*.32),.24*Math.sin(i*.46)),o.position.set(.42*Math.sin(.31*i),.26+.18*Math.sin(.73*i),.22*i-2.3)}}if(a==="Spiral galaxy"){const o=G(t,r,e,22e3,`
      r=pow(r,1.48);
      float arm=floor(seed.y*3.)*2.0944;
      a=arm+r*5.+scatter*(.51+exp(-5.*r)*4.)+.017*time/(r+.3);
      float off=(fract(seed.y*3.)-.5);
      p=vec3(r*2.36*cos(a),r*2.36*sin(a),off*(.08+.47*exp(-r*9.)));
      vec3 dust=mix(gold,blue,smoothstep(.02,.45,r));
      size=1.65+3.3*pow(seed.z,8.)+2.1*(1.-r);
      pigment=vec4(dust,.095+.46*pow(seed.z,6.));
    `);return i=>{e.value=i,o.rotation.set(1.06+.18*Math.sin(i*.2),.12,.386,"ZXY")}}if(a==="Light echo")return G(t,r,e,11600,`
      float lat=acos(2.*seed.w-1.);
      vec3 dir=vec3(sin(lat)*cos(a),cos(lat),sin(lat)*sin(a));
      float age=max(0.,time-2.-seed.z*.8);
      float billow=1.+.14*sin(a*9.+3.*lat)+.12*sin(lat*11.-a*3.);
      float radius=(.06+1.78*sqrt(age/16.))*billow*(.98-.43*pow(r,4.));
      p=dir*radius;
      size=1.9+seed.z*4.7;
      vec3 flame=mix(vec3(.97,.29,.12),vec3(.25,.8,1.),r);
      pigment=vec4(flame,(.17+.36*seed.z)*(1.-smoothstep(13.,21.,age)));
    `),o=>{e.value=o,t.rotation.y=o*.03};if(a==="Pulsar"){const o=G(t,r,e,5300,`
      float d=fract(r+time*.36);
      float w=.04+.23*d;
      float side=step(.5,seed.y)*2.-1.;
      a+=d*7.-time*1.2;
      p=vec3(cos(a*2.)*w*seed.z,d*2.35*side,sin(a*2.)*w*seed.z);
      pigment=vec4(mix(blue,vec3(.81,.66,.98),seed.z),.26*(1.-d));
      size=1.3+seed.w*4.;
    `),i=G(t,r,e,3200,`
      a+=time/(.24+r);float w=.63*r;
      p=vec3(cos(a)*w,.057*scatter,sin(a)*w);
      pigment=vec4(mix(vec3(.88,.86,.98),blue,r),.17);size=2.6;
    `);return n=>{e.value=n,i.rotation.z=o.rotation.z=.63+.21*Math.sin(n*.5),i.rotation.x=o.rotation.x=.47*Math.cos(n*.65)}}if(a==="Star nursery"){const o=G(t,r,e,14500,`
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
    `);return i=>{e.value=i,o.rotation.y=i*.041-.41}}if(a==="Fireball")return G(t,r,e,2950,`
      float trail=pow(r,2.);
      float burst=smoothstep(7.,13.,time);
      float age=time-trail*(3.1+seed.z*burst);
      float diverge=(.008+burst*.48)*trail;
      p=vec3(2.34-age*.229,1.62-.163*age+.046*trail,.26*age-2.);
      p.xy+=vec2(cos(a),sin(a))*diverge*seed.w;
      p.y-=burst*trail*.51;
      size=1.2+seed.z*4.;
      pigment=vec4(mix(vec3(1.,.41,.13),vec3(.4,.88,1.),smoothstep(.1,.64,r)),.51*(1.-r));
    `),o=>{e.value=o};throw Error("Unknown exposure")}function _t(t,a,s){const r=new Ae(1,3),e=r.attributes.position;for(let n=0;n<e.count;n++){const l=e.getX(n),f=e.getY(n),c=e.getZ(n),p=1.38+.14*Math.cos(6*l+3*c)*Math.sin(7*f)+.09*Math.sin(18*l-7*c);e.setXYZ(n,l*p,f*p*.81,c*p)}r.computeVertexNormals();const o=new L(r,new at({color:6373688,roughness:.94,emissive:8987654}));t.add(o);const i=G(t,a,s,3e3,`
    float lag=r*r;
    float width=(1.15+lag*5.8)*sqrt(seed.z);
    p=vec3(-16.,34.,-80.)*lag+vec3(cos(a),sin(a),scatter)*width;
    p.x+=sin(lag*9.-time*3.)*lag*2.;
    vec3 fire=mix(vec3(1.,.27,.041),vec3(.48,.78,1.),smoothstep(.02,.64,lag));
    size=(.82+seed.w*1.6)*(1.-lag*.66);
    pigment=vec4(fire,(.13+.25*seed.w)*(1.-lag));
  `);return G(t,a,s,2400,`
    float t=max(0.,time-${ae}.);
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
      step(${ae}.,time)*(1.-smoothstep(.18,1.48,t))*.68);
  `),n=>{s.value=n;const l=He(n);o.position.set(l.x,l.y,l.z),o.rotation.set(n*.51,n*.74,.26),i.position.copy(o.position),i.visible=o.visible=n<ae}}function Dt(t,a,s,r){const e=new L(new X(548,84),new M({uniforms:{...a,field:{value:s},samples:{value:6},storm:{value:r.terrain==="halo"?1:0}},transparent:!0,depthWrite:!1,vertexShader:`varying vec3 ray;void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      ray=p.xyz-cameraPosition;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,fragmentShader:`
      varying vec3 ray;
      uniform sampler2D field;
      uniform float clock,night,storm,flash;
      uniform int samples;
      uniform vec3 high,sunset;
      float density(vec3 p){
        vec2 q=p.xz*.0038+vec2(.00095,-.00061)*clock;
        float n=texture2D(field,q+p.y*.0025).r;
        float fine=texture2D(field,q*2.7+vec2(p.y*.006,-clock*.001)).r;
        return smoothstep(.088,.72,n+.49*fine+storm*.16);
      }
      void main(){
        vec3 V=normalize(ray);
        float path=smoothstep(.025,.11,V.y)*(1.-smoothstep(.21,.396,V.y));
        if(path<=.002)discard;
        vec3 L=normalize(vec3(-.3,.138,-1.));
        vec4 sum=vec4(0.);
        float glow=pow(max(0.,dot(V,L)),21.);
        for(int i=0;i<6;i++){
          if(i>=samples||sum.a>.965)break;
          float u=(float(i)+.5)/float(samples);
          vec3 p=cameraPosition+V*(66.+117.*u);
          float fog=density(p)*max(0.,1.-abs(p.y-19.)*.066);
          float alpha=(1.-exp(-fog*1.98/float(samples)))*(1.-sum.a);
          float key=exp(-2.4*density(p+7.*L));
          vec3 c=mix(high*.54,sunset*(.68+glow*.78),key*(.32+.68*glow));
          sum+=vec4(c,1.)*alpha;
        }
        vec3 lit=sum.rgb/max(sum.a,.001);
        gl_FragColor=vec4(lit*(1.-night*.54)+flash*vec3(.4,.62,1.),path*sum.a*.77);
      }`}));return e.position.set(0,23,-182),e.renderOrder=3,t.add(e),e}function At(t,a,s,r){if(s.weather==="Vacuum")return null;const e=s.terrain==="lava",o=/rain|spray/i.test(s.weather),i=o?820:450,n=new Y;n.setAttribute("position",new W(Array.from({length:i*3},r),3));const l=new ne(n,new M({uniforms:{...a,speed:{value:e?-.11:o?.92:s.ice?.063:.021},wind:{value:s.wind}},transparent:!0,depthWrite:!1,blending:oe,vertexShader:`uniform float speed,wind,clock,px;
      varying float fade;
      void main(){
        vec3 p=position;
        p.x=fract(p.x+clock*.014*wind+.008*sin(32.*p.z+clock));
        p.y=fract(p.y-clock*speed*(.57+.43*p.z));
        vec3 q=vec3((p.x-.5)*36.,(p.y-.5)*14.,-3.-p.z*21.);
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+q,1.);
        fade=sin(3.14159*p.y)*(.19+.57*position.y)*(.8-.63*p.z);
        gl_PointSize=(1.4+4.*pow(1.-p.z,4.))*px*(speed>.5?2.15:1.);
      }`,fragmentShader:`uniform float speed,heat;varying float fade;
      void main(){
        vec2 q=gl_PointCoord-.5;
        if(speed>.5)q.x=(q.x+q.y*.22)*6.;
        gl_FragColor=vec4(mix(vec3(.77,.88,1.),vec3(1.,.29,.058),heat),
          fade*max(0.,1.-4.*dot(q,q)));
      }`}));return l.frustumCulled=!1,l.renderOrder=6,t.add(l),l}function We(t){const a=[],s=[],r=(i,n,l,f,c)=>{const p=i*Math.PI*2/n+c,d=l*(1+.18*Math.cos(7*p)+.11*Math.sin(4*p));return[Math.cos(p)*d,f+.12*l*Math.sin(5*p),Math.sin(p)*d]};function e(i,n,l,f,c,p){for(let d=0;d<i;d++){const m=r(d,i,n,l,c),u=r(d+1,i,n,l,c);a.push(...u,...m,0,f,0),s.push(.31*p,.4*p,p)}}e(5,.043,-.54,1,0,.17);for(let i=0;i<5;i++){const n=t?.5+.083*i:.12+.16*i;e(t?9:7,(t?.34:.18)*(1-.16*i),n,n+(t?.18:.41)-.046*i,i*2.4,.61+.096*i)}const o=new Y;return o.setAttribute("position",new W(a,3)),o.setAttribute("pigment",new W(s,1)),o}function qt(t,a,s,r,e){const o=U(e^9421),i=a.flora,n=We(i),l=new M({side:Z,uniforms:s,defines:i?{TROPICAL:1}:{},vertexShader:`attribute float pigment;varying vec3 leaf;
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
      }`,fragmentShader:"varying vec3 leaf;void main(){gl_FragColor=vec4(leaf,1.);}"}),f=new le(n,l,1120),c=new fe;let p=0;for(let d=0;d<5200&&p<1120;d++){const m=-o()*76-11,u=(o()-.5)*(14-1.73*m),v=r(u,m);if(v<.07||v>(i?16:6.4)||Math.abs(r(u+.48,m)-v)>1.03)continue;const g=(.33+.87*o()**2)*(i?1.7:1),x=g*(.63+.52*o());c.position.set(u,v-.063,m),c.rotation.y=o()*6.28,c.scale.set(x,g,x),c.updateMatrix(),f.setMatrixAt(p++,c.matrix)}return f.count=f.userData.full=p,t.add(f),f}function jt(t,a,s){if(!ht(a.id))return;const r=a.landing==="sea",e=a.id===83,o=!r&&!e;let i;if(o){i=new Y;const d=[];for(const m of[-1,1])d.push(0,0,.3,.53*m,.16,-.11,0,0,-.63,.53*m,.16,-.11,1.14*m,.29,-.57,.32*m,.09,-.49,0,.04,-.35,.38*m,.09,-.69,0,0,-.83);i.setAttribute("position",new W(d,3))}else i=new Ae(1,0);const n=new Fe(9,9),l=new M({side:Z,transparent:!0,depthWrite:!1,uniforms:{clock:s.clock,pointer:{value:n}},defines:o?{WING:1}:r?{SHOAL:1}:{},vertexShader:`uniform float clock;uniform vec2 pointer;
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
      }`,fragmentShader:"varying vec4 glow;void main(){gl_FragColor=glow;}"});l.forceSinglePass=!0;const f=new le(i,l,r?96:e?39:16),c=U(a.seed),p=new fe;for(let d=0;d<f.count;d++){const m=-9-c()*21,u=(c()-.5)*(r?13:15),v=r?.12:e?1.9+c()*6:6.15-m*.1+c()*2.6,g=(.46+c()*.69)*(r?.035:e?.061:.204);p.position.set(u,v,m),p.scale.set(r?g*3:g,g,g),p.rotation.set(0,c()*.76,r?0:c()*.56-.28),p.updateMatrix(),f.setMatrixAt(d,p.matrix)}return f.renderOrder=5,f.frustumCulled=!1,t.add(f),{flock:f,pointer:n}}function Ft(t,a,s){const r=U(s^715),e=[],o=new M({side:Z,uniforms:a,vertexShader:`varying vec3 pos,N;varying float h;
      void main(){
        pos=(modelMatrix*vec4(position,1.)).xyz;
        N=normal;h=position.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,fragmentShader:`uniform sampler2D regolith;uniform float night;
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
      }`}),i=We(!0),n=new M({uniforms:a,side:Z,vertexShader:`attribute float pigment;varying float lit;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        lit=pigment*(.56+.44*sin(instanceMatrix[3].z*33.));
      }`,fragmentShader:`varying float lit;uniform float night;
      void main(){gl_FragColor=vec4((vec3(.023,.081,.087)+vec3(.32,.44,.11)*lit*lit)*(1.-.42*night),1.);}`});for(const[l,f,c,p]of $e){const d=new ce,m=[],u=[],v=32,g=[[0,.18],[.46,.14],[.87,.035],[1,-.16],[.86,-.4],[.51,-.72],[.18,-.86],[.01,-1.16]],x=Array.from({length:v},()=>.72+.34*r());for(const[C,[I,_]]of g.entries())for(let y=0;y<v;y++){const z=Math.PI*2*y/v,k=I*x[y]*(.95+r()*.1);m.push(k*Math.cos(z),_-(.035+.28*Math.max(0,-_))*r(),k*Math.sin(z));const P=C*v+y,N=C*v+(y+1)%v;C&&u.push(P-v,N-v,P,P,N-v,N)}for(let C=0;C<28;C++){const I=r()*6.283,_=.53+r()*.27,y=Math.cos(I)*_,z=Math.sin(I)*_,k=m.length/3;m.push(y,-.21,z,y+.027,-.21,z+.028,y+.041,-.59-r()*.81,z),u.push(k,k+1,k+2)}const S=new Y;S.setAttribute("position",new W(m,3)),S.setIndex(u),S.computeVertexNormals();const A=new le(i,n,51),E=new fe;for(let C=0;C<A.count;C++){const I=r()*6.283,_=.68*Math.sqrt(r()),y=.075+.33*r()**2;E.position.set(_*Math.cos(I),.157-.25*_*_,_*Math.sin(I)),E.scale.set(.9*y,y,.9*y),E.rotation.y=I,E.updateMatrix(),A.setMatrixAt(C,E.matrix)}d.add(new L(S,o),A),d.scale.setScalar(p),d.position.set(l,f,c),t.add(d),e.push({group:d,y:f})}return l=>{for(const{group:f,y:c}of e)f.position.y=c+.31*Math.sin(l*.37+f.position.x)}}const Me=`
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
`;function Lt(t,a){return a.weather==="Vacuum"?[[.085,.092,.135],[.16,.15,.18],[.31,.35,.42],[.36,.33,.32]]:t.landing==="lava"?[[.62,.16,.067],[1,.53,.19],[.31,.14,.16],[.32,.19,.19]]:a.flora?[[.13,.45,.45],[.94,.63,.35],[.18,.33,.38],[.13,.29,.23]]:a.terrain==="halo"?[[.29,.35,.62],[1,.69,.39],[.49,.36,.38],[.79,.65,.52]]:a.terrain==="opal"?[[.44,.26,.61],[1,.62,.33],[.38,.28,.58],[.6,.76,.95]]:a.ice||t.id===2?[[.23,.46,.64],[1,.58,.33],[.21,.35,.53],[.63,.78,.88]]:a.ocean?[[.22,.34,.57],[.94,.48,.41],[.23,.33,.49],[.28,.28,.37]]:[[.29,.24,.43],[.96,.56,.32],[.35,.22,.32],[.62,.38,.26]]}function Nt(t,a,s){const r=new L(new De(780,48,28),new M({side:rt,depthWrite:!1,uniforms:a,vertexShader:Me,fragmentShader:`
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
      }`}));r.renderOrder=100,t.add(r);const e=[],o=[];for(let l=0;l<4500;l++){const f=(s()-.5)*3.9,c=s()*1.25,p=520+s()*150;e.push(p*Math.sin(f)*Math.cos(c),p*Math.sin(c),-p*Math.cos(f)*Math.cos(c)),o.push(s(),s(),s())}const i=new Y;i.setAttribute("position",new W(e,3)),i.setAttribute("variation",new W(o,3));const n=new ne(i,new M({uniforms:a,transparent:!0,depthWrite:!1,blending:oe,vertexShader:`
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
      }`,fragmentShader:"varying vec4 c;void main(){gl_FragColor=vec4(c.rgb,c.a*pow(max(0.,1.-2.*length(gl_PointCoord-.5)),2.));}"}));n.frustumCulled=!1,t.add(n)}function Et(t,a,s){s.wrapS=s.wrapT=Ne;for(let r=0;r<2;r++){const e=new L(new X(1,1),new M({uniforms:{...a,cirrus:{value:s},layer:{value:r}},depthWrite:!1,transparent:!0,vertexShader:`varying vec2 q;void main(){
        q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:`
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
        }`}));e.position.set(0,r===0?39:3,r===0?-157:-56),e.scale.set(r===0?551:227,r===0?38:8,1),e.renderOrder=4+r,t.add(e)}}function xe(t,a=!1){return new M({uniforms:t,side:Z,vertexShader:Me,defines:a?{LEDGE:1}:{},fragmentShader:`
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
      }`})}function It(t,a,s,r,e){const o=Ue(a.seed,s),i=new X(1,1,312,132),n=i.attributes.position;for(let v=0;v<n.count;v++){const g=.5+n.getY(v),x=-4-207*Math.pow(g,1.41),S=n.getX(v)*(58-x*2.9);n.setXYZ(v,S,o(S,x),x)}i.computeVertexNormals();const l=new L(i,xe(r));t.add(l);const f=new X(1,1,156,66),c=f.attributes;for(let v=0;v<c.position.count;v++){const g=Math.floor(v/157)*626+v%157*2;c.position.copyAt(v,n,g),c.normal.copyAt(v,i.attributes.normal,g)}const p=s.flora||a.id===2?qt(t,s,r,o,a.seed):null,d=s.terrain==="opal"||a.landing==="lava"||s.terrain==="ice",m=new le(d?new nt(.46,1,1,6):new Ee(1,0),xe(r),136),u=new fe;for(let v=0;v<136;v++){const g=-10-e()*55,x=.052+e()**3*.8;if(u.position.set((v%2?1:-1)*(.6+e()*.75)*(-g*.33+1),-.07*x,g),u.rotation.set(e()*.23,e()*6.28,e()*.14),d){const S=v%2?1:-1;u.position.x+=S*(2.7+e()*3),u.rotation.z=-S*.32*e(),u.scale.set(x*1.68,x*(s.terrain==="opal"?17:6),x*1.11)}else u.scale.set(x*(1+e()),x*(s.ice?.66:.36),x);u.updateMatrix(),m.setMatrixAt(v,u.matrix)}return t.add(m),{mountain:l,geom:i,low:f,rocks:m,trees:p,height:o}}function Vt(t,a){const s=new X(540,240);s.rotateX(-Math.PI*.5);const r=new L(s,new M({uniforms:a,vertexShader:Me,fragmentShader:`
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
      }`}));return r.position.z=-102,t.add(r),r}function Wt(t,a,s,r){const e=U(a.seed^7192),[o,i,n,l]=Lt(a,s).map(D=>new F(...D)),f=new Le,c=new it(320,180),p=r("cosmos"),d=r("moon");p.wrapS=p.wrapT=d.wrapS=d.wrapT=Ne;const m=["mare","dunes","salt","tundra","basalt"].includes(s.terrain),u={solar:{value:1},ground:{value:Number(m)},air:{value:+(s.weather!=="Vacuum")},flash:{value:0},stoneMap:{value:r("basalt")},clock:{value:0},offset:{value:e()*1.3},timelapse:{value:0},night:{value:0},px:{value:1},high:{value:o},sunset:{value:i},haze:{value:n},snow:{value:l},frost:{value:Number(s.ice)},heat:{value:+(a.landing==="lava")},biolume:{value:Number(s.ocean)},galaxy:{value:p},regolith:{value:d},impact:{value:new F(0,0,-100)},mirror:{value:c.texture},reflection:{value:new st}};Nt(t,u,e);const{mountain:v,geom:g,low:x,rocks:S,trees:A,height:E}=It(t,a,s,u,e);s.weather!=="Vacuum"&&Et(t,u,r("cirrus"));const C=jt(t,a,u),I=a.id===20?Ft(t,u,a.seed):null,_=Vt(t,u),y=s.weather!=="Vacuum"?Dt(t,u,r("cirrus"),s):null,z=At(t,u,s,e),k=new ce,P=new L(new Ee(1,6),xe(u,!0)),N=P.geometry.attributes.position;for(let D=0;D<N.count;D++){const q=N.getX(D),h=N.getY(D),b=N.getZ(D);N.setXYZ(D,q*2.05,Math.min(.46,h)*2+.014*Math.sin(39*q+22*b)+.011*Math.cos(63*q-23*b),b*1.04)}P.geometry.computeVertexNormals(),P.position.set(1.16,-.93,.3),k.add(P),t.add(k);let H=-1/0,K=-1/0;return{platform:k,u,life:C,dry:m,height:E,dispose(){c.dispose(),g.dispose(),x.dispose()},draw(D,q,h,b,w,B,T,R){u.clock.value=h,u.px.value=B,I?.(h);const Q=Math.min(.44,(R<.83?328:498)/Math.max(b,w)),V=Math.round(b*Q),ie=Math.round(w*Q),se=R<.7?.32:R<.8?.214:.084,J=performance.now()/1e3;if(!m&&(Math.abs(h-H)>se||T&&J-K>.065||c.width!==V||c.height!==ie)){K=J,c.setSize(V,ie),f.copy(q),f.position.y*=-1;const ee=q.getWorldDirection(new F);ee.y*=-1,f.lookAt(ee.add(f.position)),f.updateMatrixWorld(),u.reflection.value.multiplyMatrices(f.projectionMatrix,f.matrixWorldInverse);const te=k.visible;k.visible=_.visible=!1,v.geometry=x,A&&(A.visible=!1),y&&(y.visible=!1),z&&(z.visible=!1),S.visible=!1,D.setRenderTarget(c),D.render(t,f),D.setRenderTarget(null),k.visible=te,_.visible=!0,y&&(y.visible=!0),z&&(z.visible=!0),S.visible=!0,A&&(A.visible=!0),H=h}A&&(A.count=Math.min(A.userData.full,R<.71?380:1120)),v.geometry=R<.76?x:g,y&&(y.material.uniforms.samples.value=R<.7?2:R<.82?3:6),D.render(t,q)}}}const ue={...Object.fromEntries(Object.keys({...we,...ye}).map(t=>[t,[]])),"Comet impact":[],"Copper moon":["moon"],"Dark lens":["cosmos"],"Ring passage":["saturn","rings","moon"],Eclipse:["moon"],Lightning:[],Aurora:[],Comet:["moon"],"Meteor shower":[]};function _e(t,a,s){const r=new Y,e=[],o=s?27:1750;for(let p=0;p<o;p++)e.push(t(),t(),t(),t());r.setAttribute("seed",new W(e,4)),r.setAttribute("position",new ge(new Float32Array(o*3),3));const i=new M({blending:oe,depthWrite:!1,transparent:!0,uniforms:{time:a,shower:{value:s}},vertexShader:`
      attribute vec4 seed;
      uniform float time;
      uniform bool shower;
      varying float alpha;
      varying vec3 tint;
      void main(){
        float t=fract(seed.x+time*(shower?.32+.22*seed.y:.16+.085*seed.y));
        vec3 p=vec3(0.);
        float size=1.;
        if(shower){
          vec2 radiant=vec2(1.45,1.92)+vec2(seed.w-.5,seed.x-.5)*1.24;
          vec2 spread=vec2(-6.3+6.33*seed.z,-4.05+1.63*seed.w);
          float d=.09+t*(.99-.10*t);
          #ifdef TRAIL
            d-=position.x*(.067+.123*seed.y);
            radiant+=normalize(vec2(spread.y,-spread.x))*position.y*.0049*(1.-position.x);
          #endif
          p=vec3(radiant+spread*d,t*.89-.52-seed.y*1.2);
          p.y-=.21*d*d;
          alpha=pow(sin(3.14159*t),3.);
          #ifdef TRAIL
            alpha*=1.-position.x;
          #endif
          size=7.+seed.y*9.;
        }else{
          float fan=seed.y+seed.w-1.;
          p=vec3(.085+t*3.,.02+t*(.85+fan*.48)+t*t*(.22+fan*.53),t*(seed.z-.5)*1.2);
          alpha=(1.-t)*(.3+.61*seed.w);
          size=1.7+3.1*seed.y;
        }
        tint=mix(vec3(.46,.75,1.),vec3(1.,.85,.61),step(.8,seed.z));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=size*340./-eye.z;
      }`,fragmentShader:`
      varying float alpha;
      varying vec3 tint;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(tint,alpha*pow(max(0.,1.-d),2.));
      }`}),n=new ne(r,i);if(n.frustumCulled=!1,!s)return n;const l=new mt;l.setAttribute("seed",new ut(new Float32Array(e),4)),l.setAttribute("position",new W([0,-1,0,0,1,0,1,1,0,1,-1,0],3)),l.setIndex([0,1,2,0,2,3]),l.instanceCount=o;const f=i.clone();f.uniforms.time=a,f.side=Z,f.defines={TRAIL:1},f.fragmentShader="varying float alpha; varying vec3 tint; void main(){gl_FragColor=vec4(tint,alpha);}";const c=new L(l,f);return c.frustumCulled=!1,n.add(c),n}function Tt(t,a,s,r){const e={value:0},o={value:0},i=U(r),n=i()*6.28;if(a==="Comet impact")return _t(t,i,o);if(a in we||a in ye)return Pt(t,a,s,i,o);if(a==="Lightning")return t.add(Mt(o,n)),c=>{o.value=c};if(a==="Eclipse"){const c=Ie(o),p=$(s.moon,e);return p.material.uniforms.sun.value.set(.12,.06,-1).normalize(),p.scale.setScalar(.57),c.position.z=-.43,t.add(c,p),d=>{o.value=d,p.position.set(.11*(d-11),.006*(d-11),.61),e.value=d*.005}}if(a==="Aurora")return t.add(Pe(o,0,n),Pe(o,1,n)),c=>{o.value=c};if(a==="Meteor shower")return t.add(_e(i,o,!0)),c=>{o.value=c};if(a==="Comet"){const c=$(s.moon,e),p=c.geometry.attributes.position;for(let m=0;m<p.count;m++){const u=p.getX(m),v=p.getY(m),g=p.getZ(m),x=1+.11*Math.cos(6*u+3*g)*Math.sin(7*v)+.04*Math.sin(18*u-7*g);p.setXYZ(m,u*x,v*x*.82,g*x*.75)}c.geometry.computeVertexNormals(),c.scale.setScalar(.115);const d=_e(i,o,!1);return t.add(c,d),m=>{o.value=m,c.rotation.set(m*.44,m*.74,.28),c.position.set(.55-.11*m,.19-m*.035,Math.sin(m*.12)*2.3),d.position.copy(c.position)}}const l=$(s.saturn,e,s.rings);l.add(bt(s.rings)),l.scale.setScalar(.69),t.add(l);const f=[$(s.moon,e),$(s.moon,e)];return f[0].scale.setScalar(.133),f[1].scale.setScalar(.084),l.add(...f),c=>{e.value=c*.014,l.position.y=-.57+.57*Math.sin(c*.114),l.rotation.set(.34+.08*Math.sin(c*.23),0,.27,"ZXY"),f.forEach((p,d)=>{const m=.31+c*(d?.24:.39)+3.14*d,u=d?2.57:1.92;p.position.set(Math.cos(m)*u,Math.sin(m)*(.74-d*1.1),Math.sin(m)*u)})}}function he(t){const a=new Set;t.traverse(s=>{s.geometry&&a.add(s.geometry),s.material&&a.add(s.material)}),a.forEach(s=>s.dispose()),t.clear()}function $t(t,a,s){const{seed:r}=a,e=new et({canvas:t,alpha:!0,antialias:!1}),o=new Le(48,1,.06,1030),i=new ct,n=new ce,l=U(r^49208),f=a.id===2?0:(l()-.5)*.32,c=a.id===2?0:(l()-.5)*.28,p=new Ce(16761735,3.8),d=new Ce(9618175,2.2);p.position.set(-4,2,-2),d.position.set(2,1,2),i.add(p,d,new lt(12442879,4145505,.81),n);const m=e.getContext(),u=xt(m),v={},g=new ft,x=wt(.5,u?.64:1);let S=0,A,E,C=!1,I,_="";function y(h){if(v[h])return v[h];const b=h==="basalt"?"./basalt.webp":h==="cosmos"?"./cinema/cosmos.webp":"./maps/"+h+(h==="rings"?".png":".webp"),w=g.load(b,()=>{C||(q.dirty=!0)},void 0,()=>{w.userData.failed=!0,q.dirty=!0});return w.name=h,v[h]=w}const z=Wt(i,a,s,y),{platform:k,u:P,life:N}=z,H=new F(-2,Math.max(0,z.height(-2,-45))+.1,-45),K=h=>{!N||matchMedia("(prefers-reduced-motion: reduce)").matches||N.pointer.set(h.clientX/innerWidth*2-1,1-h.clientY/innerHeight*2)},D=()=>N?.pointer.set(9,9);N&&(window.addEventListener("pointermove",K),window.addEventListener("pointerleave",D)),Ze(()=>import("./lookout-FFgxNHZY.js"),__vite__mapDeps([0,1,2,3,4,5,6,7,8]),import.meta.url).then(async({lookout:h})=>{C||(I=await h(k,s),C?he(k):q.dirty=!0)}).catch(()=>{});const q={dirty:!0,touchWater(h,b,w){const B=new dt;B.setFromCamera(new Fe(h*2-1,1-b*2),o);const T=B.ray.intersectPlane(new vt(new F(0,1,0),0),new F);return z.dry||!T||T.z<-76||T.z>0?!1:(P.impact.value.set(T.x,T.z,w),q.dirty=!0,!0)},draw(h,b,w,B,T,R,Q=0,V=0,ie=0){const se=h!==A||q.dirty;q.dirty=!1;const J=performance.now();if(h!==A&&(P.impact.value.z=-100,he(n),A=h,E=null),!ue[h])return!1;if(E||ue[h].map(y).every(Be=>Be.image)&&(E=Tt(n,h,v,r),n.rotation.set(0,c,f)),ue[h].some(j=>v[j].userData.failed))return e.clear(),!1;const ee=x(se||R>1500||!S?0:J-S);S=J;const te=Math.min(1.55,devicePixelRatio,1780/Math.max(B,T))*ee,de=Math.round(B*te),ve=Math.round(T*te);(t.width!==de||t.height!==ve)&&e.setSize(de,ve,!1);const{fov:Te,aspect:O,yaw:Ge,pitch:Re,altitude:Oe,z:Xe}=Ke(B,T,w,Q);if(o.fov=pt.radToDeg(Te)*(1-.068*V),o.aspect=O,o.updateProjectionMatrix(),o.projectionMatrix.elements[8]=-(O<.85?.442:.368)*V,o.projectionMatrix.elements[9]=(O<.85?-.19:.012)*V,o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.position.set(-w.x*2.1+V*.56,Oe+.076*V,Xe+.084*V),w.scout){const j=o.position;j.x+=w.east,j.z-=w.forward,j.y+=w.lift,j.y=Math.max(j.y,Qe(j.x,j.z,j.y,z.height,a.id===20)*w.scout)}o.rotation.set(Re-.153*(w.scout||0),Ge,0,"YXZ");const Ye=Math.min(.103,.18*O)*365,ze=h==="Meteor shower"||h==="Aurora"||h==="Lightning";n.scale.setScalar(ze?68:Ye),n.position.set(0,ze?112:105,-365);const me=h==="Comet impact";me&&(n.rotation.set(0,0,0),n.scale.setScalar(1),n.position.copy(H),b>=ae&&P.impact.value.set(H.x,H.z,ae)),n.visible=!!E,E?.(b),P.timelapse.value=h==="Star trails"?b*.061:0,P.solar.value=h==="Eclipse"||h==="Solar flare"?0:1,P.night.value=me?.67:h in we||h in ye?.94:h==="Meteor shower"||h==="Aurora"?.8:h==="Eclipse"?.95*Math.exp(-(((b-11)*.37)**2)):.08;const re=me?Je(b):h==="Kilonova"?.52*Math.exp(-(((b-12.2)*1.8)**2)):h==="Meteor shower"?Math.max(...[2.52,8.3,14.6,19.3].map(j=>Math.exp(-(((b-j)*4.8)**2)))):0;P.flash.value=re,p.color.set(s.terrain==="lava"?16741948:s.ice?16768956:16760196),p.intensity=3.48-1.25*P.night.value+.9*re,d.intensity=2.12+4.86*re+V*1.03,k.visible=w.travel<.155;const ke=Math.tan((O<.85?29:24)*Math.PI/180);k.position.set((O<.85?.58:.46)*ke*O*4.2-(O<.85?.041:.38)*V,4.5-4.2*ke*(.36+(O<.85?.27:.056)*V),-4.2),I?.(b,w.x,V,ie,!t.closest(".no-traveller"),re);const Se=[w.zoom,w.x,w.y,w.travel,w.rise,Q,w.scout,w.east,w.forward,w.lift].map(j=>j.toFixed(4)).join();return z.draw(e,o,b,de,ve,te,se||Se!==_,ee),gt(t,e.info.render),_=Se,!0},dispose(){window.removeEventListener("pointermove",K),window.removeEventListener("pointerleave",D),C=!0,he(i),z.dispose(),Object.values(v).forEach(h=>h.dispose()),e.dispose(),t.isConnected||e.forceContextLoss()}};return q}export{$t as observatory};
