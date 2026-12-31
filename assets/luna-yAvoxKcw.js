import{W as C}from"./three-renderer-CWog7S5t.js";import{w as P}from"./quality-xfqZVdJA.js";import{cx as G,C as R,bK as M,cL as B,ak as D,D as S,an as x,cM as O,V,cN as W,av as k,P as X,cO as Y}from"./three-core-B_aTZWFh.js";const _=`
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
  }`,q=`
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
  }`;function F(r){const m=new k(1,1,36,46),{position:o,uv:b}=m.attributes;for(let a=0;a<o.count;a++){const l=b.getX(a),i=b.getY(a),d=i*(r?1.33:1.13)+(r?.1:-.8),u=((r?.77-.31*i+.16*Math.sin(3.3*i):1.1-.41*i+.047*Math.sin(5*i))+.014*Math.sin(i*56)*i)*l;o.setXYZ(a,.034+u*Math.cos(d),.13-r*.12-u*Math.sin(d)-.16*Math.sin(l*3.14)*(1-i),-.09*r)}return m.computeBoundingSphere(),m}function I(r="#addfff",m=!1){const o=new G,b={value:0},a={value:new R(r)},l=new M({color:m?10412031:16764535}),i=new M({color:1446946}),d=new B(1,14,10);function v(e,s,f,p,h,n,c){const t=new x(d,s);t.position.set(f,p,h),t.scale.set(n,c,n),e.add(t)}for(let e=0;e<2;e++){const s=F(e);for(const f of[-1,1]){const p=new D({vertexShader:_,fragmentShader:q,side:S,uniforms:{beat:b,tint:a,blue:{value:m},side:{value:f},lobe:{value:e}}});o.add(new x(s,p))}}const u=[];for(const e of[-1,1]){const s=[[.01,.18,0],[.09,.31,0],[.198,.38,.04],[.23,.49,.025]],f=new O(s.map(([n,c,t])=>new V(n*e,c,t)));o.add(new x(new W(f,16,.007,5,!1),l)),v(o,l,.23*e,.49,.025,.012,.023);const p=new k(1,1,1,32),h=new x(p,new M({color:m?4496127:16737564,side:S}));h.frustumCulled=!1,u.push([p.attributes.position,e]),o.add(h)}v(o,i,0,.03,.073,.067,.215);for(let e=-2;e<=3;e++)v(o,l,0,.035+e*.05,.066,.07-e*e*.003,.009);v(o,l,0,.219,.085,.046,.048);function w(e,s=0,f=0,p=e*5.5){b.value=p;for(const[h,n]of u){for(let c=0;c<h.count;c++){const t=Math.floor(c/2)/32,y=(c%2-.5)*(.11-.075*t)*(.82+.18*Math.cos(t*7)),z=Math.sin(10*t-e*Math.PI*1.25+n*.34)*t;h.setXYZ(c,n*(.1+.28*Math.sin(2.24*t))+.137*z+y-s*.51*t*t,-.055-t*(.75+f*.16)+y*.5*n,.083*z-.1)}h.needsUpdate=!0}}w(0);function g(){const e=new Set;o.traverse(s=>{s.isMesh&&(e.add(s.geometry),e.add(s.material))}),e.forEach(s=>s.dispose())}return{body:o,advance:w,dispose:g}}function E(r,m,o=!1,b=!1){const a=new C({canvas:r,alpha:!0,antialias:!0,preserveDrawingBuffer:o}),l=new X(40,1,.1,20),i=new Y,d=I(m,b);l.position.z=3.51,i.add(d.body);let v,u;const w=typeof ResizeObserver=="function"?new ResizeObserver(()=>{u=void 0}):null;w?.observe(r);function g(s,f=0,p=0,h=0,n=!1){!n&&(!w||u===void 0)&&(u=r.clientWidth);const c=n?512:Math.min(440,Math.ceil(u*Math.min(devicePixelRatio,2)));v!==c&&(v=c,a.setSize(v,v,!1));const t=s*Math.PI/4;d.body.rotation.set(n?.12+.33*Math.sin(2*t):.31+p*.36,.32*Math.sin(n?t:s*.9)-f*.76,n?.22*Math.cos(t*2)-.16:-f*.47+.034*Math.sin(s*2)),d.body.position.y=n?0:.044*Math.sin(3*s),d.advance(s,f,h,n?t*7+.58*Math.sin(2*t)+2.71:void 0),a.render(i,l)}function e(){return a.compile(i,l),P(a.getContext(),a.info.programs.map(s=>s.program))}return{frame:g,prepare:e,dispose(){w?.disconnect(),d.dispose(),a.dispose()}}}export{I as luna,E as portrait};
