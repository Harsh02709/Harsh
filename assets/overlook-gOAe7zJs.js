import{W as se}from"./three-renderer-CWog7S5t.js";import{a as C,b as R}from"./main-BlKpyK5I.js";import{s as ae}from"./quality-xfqZVdJA.js";import{cO as ne,P as ce,ck as ie,b as le,g as P,an as N,av as $,ak as O,a1 as ee,al as de,am as _,D as ue,cg as me,cP as pe,cj as fe}from"./three-core-B_aTZWFh.js";import"./index-DuNxzSUg.js";function q(e,g,l){const h=Math.floor(e),n=Math.floor(g);let t=e-h,c=g-n;t*=t*(3-2*t),c*=c*(3-2*c);function o(f,r){const a=Math.imul(f,1597334677)^Math.imul(r,3812015801)^l,s=Math.imul(a^a>>>16,2246822519);return(s^s>>>13)/2147483648}return(o(h,n)*(1-t)+o(h+1,n)*t)*(1-c)+(o(h,n+1)*(1-t)+o(h+1,n+1)*t)*c}function ve(e,g){const l=R(e^50343),h=Array.from({length:20},()=>[l()*36-16,4+l()*22,.45+l()**2*3.2]);h.push([1.4,6.3,1.46],[-2.8,4.9,1.1],[4.7,13,2.7]);function n(t,c){const o=q(t*.135,c*.16,e),f=q(t*1.44,c*1.8,e)*.06+q(t*4.18,c*4.39,e)*.022,r=q(t*.49+o*.75,c*.39,e)*.32+f,a=C((c-20)*.084,0,1),s=a*(1-Math.abs(o))*(1-Math.abs(r)*1.48);if(g)return-1.26+C((Math.abs(t-c*.14)-c*.43+1.45*o)*.68,0,1)*(1.32+r+.6*o)+s*8.7+a*(2+4*r);let m=.39*o+r*.67+s*4.5+a*(1.27+1.1*o);if(c<32)for(const[d,v,u]of h){const i=t-d,x=c-v;if(Math.abs(i)>u*1.5||Math.abs(x)>u*1.5)continue;const b=Math.sqrt(i*i+x*x)/u;m+=u*(.136*Math.exp(-37*(b-1)**2)-.186*Math.max(0,1-b*b))}return m}return n}function he(e,g,l){const h=ve(e,g),n=l?108:212,t=l?108:174,c=(n+1)*(t+1),o=new Float32Array(c*3),f=new Float32Array(c),r=new Uint16Array(n*t*6);let a=0;for(let s=0;s<=t;s++){const m=1+58*(s/t)**2;for(let d=0;d<=n;d++){const v=d/n*2-1,u=v*(.41+.59*v*v)*(m*1.82+1.6),i=s*(n+1)+d,x=h(u,m);if(o[i*3]=u,o[i*3+1]=x,o[i*3+2]=-m,s<t&&d<n){const b=i+n+1;r[a++]=i,r[a++]=i+1,r[a++]=b,r[a++]=i+1,r[a++]=b+1,r[a++]=b}}}for(let s=0;s<=t;s++)for(let m=0;m<=n;m++){const d=s*(n+1)+m;let v=0;for(let u=1;u<=16&&m+u<=n;u*=2){const i=d+u+Math.min(t-s,u>>1)*(n+1),x=o[i*3]-o[d*3],b=o[i*3+2]-o[d*3+2];v=Math.max(v,(o[i*3+1]-o[d*3+1])/Math.sqrt(x*x+b*b))}f[d]=1-.91*C((v-.16)*3.2,0,1)}return{positions:o,indices:r,baked:f,height:h}}function xe(e,g){if(!g)return{offset:0,sun:1,rise:1-Math.exp(-.47*e)};const l=.32*Math.sin(e*.255-.52);return{offset:l,sun:.16+.84*C((Math.abs(l)-.037)*3.54,0,1),rise:1}}const ge=`
varying vec2 screen;
void main(){screen=position.xy*.5+.5;gl_Position=vec4(position.xy,.999,1.);}`,V=`
uniform float seconds,exposure,phase;
uniform vec2 size,centre;
uniform bool eclipse;
vec3 film(vec3 x){
  x=max(vec3(0.),x);
  return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(.45455));
}
`,be=V+`
varying vec2 screen;
uniform sampler2D spaceMap,oceans,cirrus,cities;
uniform float longitude;
void main(){
  vec2 res=size/min(size.x,size.y);
  vec2 skyUV=(screen-.5)*res*vec2(.21,.42)/max(1.,res.y*.44)+vec2(.53,.49);
  vec3 dust=texture2D(spaceMap,skyUV).rgb;
  vec3 color=dust*dust*vec3(.068,.109,.21)+vec3(.001,.002,.004);
  float altitude=max(screen.y-.47,0.);
  vec2 v=(screen-centre)*res;
  float radius=min(eclipse?.19:.247,.157*res.y);
  vec2 p=v/radius;
  float r=length(p);
  float px=1./(min(size.x,size.y)*radius);
  if(eclipse){
    color=color*vec3(1.5,.48,.64)+vec3(.024,.003,.002)*(.2+exposure);
    color+=vec3(.38,.067,.016)*exp(-altitude*10.)*(.47+exposure);
    vec2 occlusion=p-vec2(phase,.045*phase);
    float d=length(occlusion)-1.042;
    float a=atan(p.y,p.x);
    float spur=sin(a*7.+.49*seconds)+.57*sin(a*19.+.21*seconds)+.33*sin(a*53.-.48*seconds);
    float corona=exp(-max(0.,r-1.)*(5.8+1.63*spur));
    float rim=1.-smoothstep(1.-px,1.+px,r);
    float mask=smoothstep(-px,px,d);
    vec3 gold=vec3(1.,.32,.057);
    vec3 bloom=gold*(.3+exposure)*(.51*corona+.084*exp(-abs(r-1.)*1.62));
    color+=bloom+rim*vec3(7.,4.4,1.81);
    color=mix(vec3(.0028,.001,.004)+gold*.023*pow(min(length(occlusion),1.),5.),color,mask);
    color+=vec3(1.,.45,.17)*exp(-abs(d)*128.)*(.55+.86*corona);
    float line=length(vec2(p.x+.98*sign(phase),p.y));
    color+=vec3(3.7,1.75,.65)*exposure*(exp(-line*6.9)+.22*exp(-abs(p.y)*151.-1.25*line))*smoothstep(.04,.11,abs(phase));
  }else{
    color+=vec3(.029,.063,.126)*exp(-altitude*15.);
    vec3 lamp=normalize(vec3(.85,.38,.21));
    float light=max(dot(p, lamp.xy),0.);
    float halo=exp(-max(0.,r-1.)*19.);
    if(r<1.+px){
      vec3 n=normalize(vec3(p,sqrt(max(0.,1.-r*r))));
      vec3 q=vec3(.94*n.x+.341*n.y,.94*n.y-.341*n.x,n.z);
      vec2 uv=vec2(.5+longitude+seconds*.0022+atan(q.x,q.z)/6.283185,.5+asin(clamp(q.y,-1.,1.))/3.141593);
      // A wrapped longitude must never force the coarsest mip at the seam.
      vec2 dx=dFdx(uv),dy=dFdy(uv);
      dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
      vec3 albedo=textureGrad(oceans,uv,dx,dy).rgb;
      float cloud=textureGrad(cirrus,uv+vec2(.0012*seconds,0.),dx,dy).r;
      float mu=dot(lamp,n),day=smoothstep(-.032,.09,mu);
      vec3 base=albedo*albedo;
      float sea=smoothstep(.01,.1,albedo.b-albedo.r);
      base=mix(base,base*vec3(.49,.7,.86),sea);
      float glitter=pow(max(dot(n,normalize(lamp+vec3(0.,0.,1.))),0.),128.)*sea;
      vec3 lit=mix(base+vec3(.64,.54,.41)*glitter,vec3(.98),cloud)*(.04+1.72*max(0.,mu));
      vec3 city=textureGrad(cities,uv,dx,dy).rgb;
      lit+=city*city*(1.-day)*(1.-cloud)*1.7;
      float edge=pow(1.-n.z,3.);
      lit+=vec3(.12,.45,1.14)*(edge+.09)*(day+.08);
      lit+=vec3(.55,.108,.022)*exp(-abs(mu)*26.)*(edge+.2);
      color=mix(color,lit,1.-smoothstep(1.-px,1.+px,r));
    }
    color+=vec3(.119,.36,.84)*halo*(.095+light)*(.44+1.9*exp(-abs(1.-r)*95.))*smoothstep(.89,1.,r);
    vec2 glint=p-normalize(lamp.xy);
    float lens=exp(-14.*length(glint))+.14*exp(-abs(glint.y)*171.-abs(glint.x)*2.);
    color+=vec3(1.58,1.82,2.2)*lens;
  }
  gl_FragColor=vec4(film(color),1.);
}`,te=`
varying vec3 coord,slope;
varying float shadow;
#ifndef USE_INSTANCING
attribute float sunlight;
#endif
void main(){
  vec4 pos=vec4(position,1.);
  #ifdef USE_INSTANCING
    pos=instanceMatrix*pos;
    mat3 basis=mat3(instanceMatrix);
    vec3 stretch=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
    slope=basis*(normal/stretch);
    shadow=.73;
  #else
    slope=normal;
    shadow=sunlight;
  #endif
  coord=pos.xyz;
  gl_Position=projectionMatrix*modelViewMatrix*pos;
}`,ye=V+`
uniform sampler2D regolith;
varying vec3 coord,slope;
varying float shadow;
void main(){
  if(eclipse&&coord.y<-.006)discard;
  vec3 n=normalize(slope);
  // Blend three projections, so near-vertical crater walls keep rock grain.
  vec3 weights=n*n;
  vec3 st=coord*vec3(.137,.137,.137);
  vec3 pores=vec3(texture2D(regolith,st.yz*vec2(1.,2.)).r,
                  texture2D(regolith,st.xz*vec2(1.,2.)).r,
                  texture2D(regolith,st.xy*vec2(1.,2.)).r);
  float dust=dot(pores,weights);
  vec2 uv=coord.xz*vec2(.041,.082)+coord.y*vec2(.018,.021);
  float coarse=texture2D(regolith,uv).r;
  float grain=texture2D(regolith,uv*16.8+vec2(.26,.4)).r;
  // Perturb the tangent plane by the local derivative of the height signal.
  vec3 rx=dFdx(coord),ry=dFdy(coord),a=cross(ry,n),b=cross(n,rx);
  float det=dot(rx,a),relief=.053*dust+.009*grain;
  n=normalize(max(abs(det),.00000001)*n-sign(det)*(dFdx(relief)*a+dFdy(relief)*b));
  float rock=clamp(.44+.82*(coarse-.48)+1.13*(dust-.5)+.86*(grain-.5),.08,.9);
  vec3 sun=normalize(vec3(.84,.24,-.54));
  float sunlit=max(dot(n,sun),0.)*shadow;
  vec3 color;
  float depth=smoothstep(8.,64.,-coord.z);
  if(eclipse){
    float reflection=pow(max(dot(reflect(normalize(coord-cameraPosition),n),sun),0.),8.);
    float cracks=abs(.17+coord.y*.15+.36*coarse+.124*grain+.036*coord.x);
    float ember=exp(-abs(fract(cracks)-.5)*217.)*smoothstep(.58,.78,rock);
    vec3 warm=vec3(.92,.187,.044);
    color=vec3(.023,.023,.047)*rock*(.19+max(0.,n.y)*.33);
    color+=warm*(.14+.86*exposure)*(.37*rock*sunlit+reflection*.43);
    color+=warm*ember*(.32+.19*sin(seconds*.77+coord.x));
    color=mix(color,vec3(.155,.041,.031)*(.45+exposure),depth*.51);
  }else{
    color=rock*rock*(vec3(.037,.049,.073)*max(0.,.45+.49*n.y)+vec3(.93,.886,.82)*sunlit);
    color+=vec3(.008,.016,.035)*smoothstep(-.12,.42,-n.x);
    color=mix(color,vec3(.06,.09,.15),depth*.42);
  }
  gl_FragColor=vec4(film(color),1.);
}`,we=V+`
uniform sampler2D reflected,regolith;
varying vec3 coord;
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  vec2 waves=coord.xz*vec2(.12,.63);
  float f=texture2D(regolith,waves+seconds*vec2(.013,.045)).r;
  float g=texture2D(regolith,waves*.62-seconds*vec2(.022,.045)).r;
  float scale=.014+.034*(1.-smoothstep(4.,22.,-coord.z));
  vec2 bend=vec2((f-g)*.44,(f+g-.94))*scale;
  vec2 st=clamp(vec2(uv.x,1.-uv.y)+bend,vec2(.003),vec2(.997));
  vec3 reflection=texture2D(reflected,st).rgb;
  float fresnel=pow(1.-abs(normalize(cameraPosition-coord).y),4.);
  float heat=exp(-abs(st.x-centre.x)*18.)*exposure;
  vec3 water=reflection*vec3(.82,.64,.72)*(.65+.4*fresnel);
  water+=vec3(.041,.042,.075)+vec3(.47,.12,.023)*heat*max(0.,f-g);
  gl_FragColor=vec4(water*(.4+.6*smoothstep(0.,.21,uv.y)),1.);
}`;function Me(e,g,l,h){const{positions:n,baked:t,indices:c,height:o}=he(e,g,l),f=new de;f.setAttribute("position",new _(n,3)),f.setAttribute("sunlight",new _(t,1)),f.setIndex(new _(c,1)),f.computeVertexNormals();const r=new O({uniforms:h,vertexShader:te,fragmentShader:ye,side:ue}),a=new me(new pe(1),r,l?182:380),s=R(e^61744),m=new fe;for(let d=0;d<a.count;d++){const v=3+s()**2*18,u=s()>.5?1:-1,i=v*(g?.14+u*(.35+s()*.52):(s()-.5)*1.6),x=.022+s()**4*(g?.69:.31);m.position.set(i,o(i,v),-v),m.scale.set(x*1.27,x*(g?1.61:.54),x*.91),m.rotation.set(.44*s(),6.28*s(),u*s()*.35),m.updateMatrix(),a.setMatrixAt(d,m.matrix)}return[new N(f,r),a]}function Ae(e,g,l,h){if(navigator.connection?.saveData)return;const n=e.getContext("webgl2",{alpha:!1,antialias:!1});if(!n)return;const t=matchMedia("(prefers-reduced-motion: reduce)"),c=ae(n),o=c||innerWidth<780,f=new ne,r=new ce(54,1,.08,135),a=new se({canvas:e,context:n,alpha:!1}),s=new ie,m=[];let d=!0,v=0,u=!1,i,x,b=0,z=!0;function D(){d&&(u=!0,e.style.opacity="0",h.current=1,cancelAnimationFrame(i))}a.debug.onShaderError=D;function A(p,M=!1){v++;const w=s.load("./"+p+".webp",()=>{v--,z=!0},void 0,D);return w.wrapS=ee,M&&(w.wrapT=ee),m.push(w),{value:w}}const E=l?new le(2,2):null,G=r.clone(),y={seconds:{value:0},size:{value:new P},centre:{value:new P},exposure:{value:1},phase:{value:0},longitude:{value:.097+.086*R(g.seed)()},eclipse:{value:l},spaceMap:A("cinema/cosmos"),regolith:A("maps/moon",!0),reflected:{value:E?.texture}};l?Object.assign(y,{oceans:y.spaceMap,cities:y.spaceMap,cirrus:y.spaceMap}):Object.assign(y,{oceans:A("maps/earth"),cities:A("maps/nightmap"),cirrus:A("maps/clouds")});const U=new N(new $(2,2),new O({vertexShader:ge,fragmentShader:be,uniforms:y,depthTest:!1,depthWrite:!1}));U.frustumCulled=!1,U.renderOrder=-2;let k;l&&(k=new N(new $(190,90).rotateX(-Math.PI/2).translate(0,0,-45),new O({vertexShader:te,fragmentShader:we,uniforms:y,depthWrite:!1})),k.renderOrder=-1,f.add(k));const B=new P,j=new P,H=p=>{t.matches||p.target.closest?.("header,button,dialog")||B.set(p.clientX/innerWidth-.5,.5-p.clientY/innerHeight)};let T,W=-1;function oe(p){if(!d||u||document.hidden||v||document.querySelector("dialog[open]")||!z&&(t.matches||p-x<(c?81:32)))return;const M=e.clientWidth,w=e.clientHeight;if(!M||!w)return;T||(T=Me(g.seed,l,o,y),f.add(...T));const J=Math.min(.09,(p-(x??p))*.001);x=p;const L=t.matches;if(L||(b+=J),z){const Z=Math.min(devicePixelRatio,o?1.38:1.6,(c?800:1900)/Math.max(M,w));a.setSize(M*Z,w*Z,!1),y.size.value.set(e.width,e.height),r.aspect=M/w,r.updateProjectionMatrix(),G.projectionMatrix.copy(r.projectionMatrix),E?.setSize(Math.ceil(e.width*.5),Math.ceil(e.height*.5)),W=-1,z=!1}j.lerp(B,1-Math.exp(-J*4.6));const S=L?8:b,{offset:re,sun:K,rise:Q}=xe(L&&l?2.3:S,l),I=L?0:j.x*.48+Math.sin(S*.28)*.067;r.position.set(I,1.85+(L?0:j.y*.23+Math.sin(S*.36)*.031),0),y.centre.value.set((r.aspect<1?.672:.699)-I*.074,.556+Q*(r.aspect<1?.143:.177)),y.phase.value=re,y.seconds.value=S,y.exposure.value=K,h.current=l?.29+.71*K:.82+.18*Q,k&&S-W>.064&&(W=S,k.visible=!1,G.position.set(I,-r.position.y,0),a.setRenderTarget(E),a.render(f,G),a.setRenderTarget(null),k.visible=!0),a.render(f,r),!u&&e.style.opacity!=="1"&&(e.style.opacity="1")}function X(p){if(!(!d||u||document.hidden)){try{oe(p)}catch{D()}!u&&(!t.matches||z||v)&&(i=requestAnimationFrame(X))}}function F(){cancelAnimationFrame(i),z=!0,x=null,i=requestAnimationFrame(X)}const Y=new ResizeObserver(F);return Y.observe(e),e.addEventListener("webglcontextlost",D),document.addEventListener("visibilitychange",F),window.addEventListener("pointermove",H,{passive:!0}),t.addEventListener("change",F),F(),()=>{d=!1,h.current=1,cancelAnimationFrame(i),Y.disconnect(),e.removeEventListener("webglcontextlost",D),document.removeEventListener("visibilitychange",F),window.removeEventListener("pointermove",H),t.removeEventListener("change",F);for(const p of f.children)p.geometry.dispose(),p.isInstancedMesh&&p.dispose();for(const p of new Set(f.children.map(M=>M.material)))p.dispose();m.forEach(p=>p.dispose()),E?.dispose(),a.dispose(),e.isConnected||a.forceContextLoss()}}export{Ae as overlook};
