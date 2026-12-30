import{W as J}from"./three-renderer-CWog7S5t.js";import{c as K,b as re,t as le,a as ce,m as ue}from"./Explore-DOi5FrQV.js";import{u as _,q as de,y as pe,t as me}from"./main-CIncXJn8.js";import{s as H,g as fe}from"./quality-xfqZVdJA.js";import{l as y,a as I}from"./instruments-CdRfmTPk.js";import{cx as X,c_ as Q,a3 as ee,L as te,C as ve,V as W,cL as Y,an as j,ak as q,cR as he,D as ge,bs as xe,B as we,cO as ae,bJ as ie,d5 as P,a1 as Z}from"./three-core-B_aTZWFh.js";import"./index-yDkMYlrm.js";import"./pilot-B_N-5Qs9.js";const ne=`
uniform sampler2D previousDay,previousNight,previousDetail;
uniform float mixLevel;
// The implicit texture footprint jumps by a full revolution at atan's
// branch cut. Use the shorter longitudinal differential for every map.
vec2 mapDx,mapDy;
void footprint(vec2 uv){
  mapDx=dFdx(uv);
  mapDy=dFdy(uv);
  mapDx.x-=floor(mapDx.x+.5);
  mapDy.x-=floor(mapDy.x+.5);
}
vec4 sampleMap(sampler2D imageMap,vec2 uv){
  return textureGrad(imageMap,uv,mapDx,mapDy);
}
vec4 materialAt(vec2 uv){
  vec4 current=sampleMap(materialMap,uv);
  if(mixLevel<1.)current=mix(sampleMap(previousDetail,uv),current,mixLevel);
  return current;
}`,ye=`
uniform sampler2D dayMap,lightMap,materialMap,bands;
${ne}
uniform bool gas;
uniform bool cloudsOn,reliefOn,lightsOn,night,ink,lunar,sea,ringed,moon,twin,detailed;
uniform vec3 tint,sibling,localSun,keyLight;
uniform float spin,pitch,ringAngle,outer,flatness,weather,density;
varying vec3 point,axis,toEye,pole;
const float pi=3.14159265;
vec3 film(vec3 x){
  x=max(x,vec3(0.));
  return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(.45455));
}
void main(){
  vec3 n=normalize(axis),p=normalize(point);
  vec3 sun=normalize(keyLight);
  float mu=dot(n,sun);
  vec3 view=normalize(toEye);
  float edge=1.-clamp(dot(n,view),0.,1.);
  float c=cos(pitch),s=sin(pitch);
  vec2 st=vec2(.5+spin+atan(p.x,p.z*c-p.y*s)/(2.*pi),.5+asin(clamp(p.y*c+p.z*s,-1.,1.))/pi);
  // Differential rotation of the atmospheric bands. A bounded stream
  // function keeps the poles joined and avoids unbounded stretching.
  if(gas&&cloudsOn){
    float lat=st.y-.5;
    float wind=sin(lat*57.+1.4*sin(lat*23.))*.81+cos(lat*91.)*.19;
    float zone=max(0.,1.-4.*lat*lat);
    st.x+=.016*zone*wind*sin(73.*weather);
  }
  footprint(st);
  vec3 base=sampleMap(dayMap,st).rgb;
  // Linear-light ocean absorption. Keep high-albedo ice and coastlines intact.
  float ocean=0.;
  if(mixLevel<1.)base=mix(sampleMap(previousDay,st).rgb,base,mixLevel);
  float rough=.89,cloud=0.,shadow=1.;
  if(detailed){
    vec4 detail=materialAt(st);
    // Terrain slopes and cloud offsets follow the tilted geographic
    // poles even when seen edge-on from the moving ring camera.
    vec3 east=normalize(cross(pole,n)+vec3(.00001,0.,0.));
    vec3 north=cross(n,east);
    vec2 slope=detail.rg*2.-1.;
    if(reliefOn)n=normalize(n+east*slope.x+north*slope.y);
    rough=detail.b;
    ocean=sea?1.-smoothstep(.2,.68,rough):0.;
    base=mix(base,base*vec3(.48,.73,.78)+vec3(.002,.033,.047),ocean*.89);
    if(sea&&cloudsOn){
      vec2 air=st+vec2(weather,0.);
      cloud=materialAt(air).a;
      vec2 offset=vec2(dot(sun,east),dot(sun,north))*.0033/max(.36,mu);
      float umbra=materialAt(air+offset).a;
      float penumbra=materialAt(air+offset*.69).a;
      shadow-=.53*umbra+.17*penumbra;
    }
  }
  if(moon)base=vec3(dot(base,vec3(.31,.49,.2)));
  if(twin){
    vec3 relative=vec3(axis.xy-sibling.xy,axis.z);
    float along=dot(relative,sun);
    if(along<0.)shadow*=mix(.045,1.,smoothstep(.89,1.05,length(relative-sun*along)/sibling.z));
  }
  if(ringed){
    vec3 normal=vec3(0.,sqrt(1.-ringAngle*ringAngle),ringAngle);
    vec3 pos=p*vec3(1.,flatness,1.);
    float den=dot(localSun,normal);
    if(abs(den)>.001){
      float dist=-dot(pos,normal)/den;
      float u=(length(pos+dist*localSun)-1.08)/(outer-1.08);
      float gaps=smoothstep(0.,.007,abs(u-.634))*smoothstep(0.,.005,abs(u-.845));
      if(dist>0.&&u>0.&&u<1.)shadow*=1.-.88*gaps*texture2D(bands,vec2(u,.5)).a;
    }
  }
  // The projected umbra crosses terrain, city lights and the cloud deck.
  float penumbra=ink?smoothstep(.46,.91,length(n.xy-vec2(.72*sin(307.*weather),.18))):1.;
  shadow*=.055+.945*penumbra;
  float daylight=smoothstep(-.043,.054,mu);
  float irradiance=daylight*max(0.,dot(n,sun))*shadow;
  if(ink)irradiance=mix(irradiance,floor(irradiance*7.)/7.,.38);
  vec3 radiance=pow(base,vec3(2.2))*(.009+1.18*irradiance);
  if(lightsOn&&night&&!moon){
    vec3 emission=sampleMap(lightMap,st).rgb;
    if(mixLevel<1.)emission=mix(sampleMap(previousNight,st).rgb,emission,mixLevel);
    radiance+=pow(emission,vec3(1.55))*(1.-smoothstep(-.16,.08,mu)*penumbra)*.87*(1.-cloud*.81);
  }
  if(sea&&!moon){
    // GGX sea glint, with Fresnel reflectance for an air-water boundary.
    vec3 halfway=normalize(sun+view);
    float nh=max(dot(n,halfway),0.),nv=max(dot(n,view),.004);
    float a2=pow(.063+.24*rough,2.);
    float den=nh*nh*(a2-1.)+1.;
    float D=a2/(pi*den*den);
    float F=.021+.979*pow(1.-max(dot(view,halfway),0.),5.);
    float k=.14;
    float G=nv/(nv*(1.-k)+k)*max(.0,mu)/(max(.0,mu)*(1.-k)+k);
    radiance+=vec3(1.25,1.18,1.06)*F*D*G/(4.*nv)*daylight*(1.-smoothstep(.22,.64,rough))*shadow;
  }
  // Optical path length rises near the limb. RGB coefficients weight the
  // shorter wavelengths more, with a warmer twilight band at the terminator.
  float path=inversesqrt(.006+(1.-edge)*(1.-edge));
  float visibility=smoothstep(-.22,.43,mu);
  vec3 optical=vec3(.018,.048,.108)*density*path;
  vec3 trans=exp(-optical);
  vec3 scatter=mix(tint*tint,vec3(.21,.45,.98),sea?.55:.05)*visibility;
  // Single-scatter phase terms. The Mie lobe is concentrated near the sun.
  float cosTheta=clamp(dot(normalize(vec3(-n.xy*.37,1.)),sun),-1.,1.);
  float rayleigh=.75*(1.+cosTheta*cosTheta);
  float mie=(1.-.72*.72)/pow(1.+.72*.72-1.44*cosTheta,1.5);
  vec3 haze=scatter*rayleigh+vec3(.54,.39,.23)*mie*visibility*.19;
  radiance=radiance*trans+haze*(1.-trans)*(.14+1.34*edge*edge);
  // Low sunlight traverses the longest air column. Extinguish blue
  // wavelengths first, then add the narrow high-altitude scattering band.
  float dusk=exp(-abs(mu)*18.)*density;
  radiance*=vec3(1.,1.-.32*dusk,1.-.58*dusk);
  radiance+=vec3(.38,.083,.012)*dusk*edge*edge*edge;
  radiance+=density*visibility*pow(edge,9.)*mix(.36*tint,vec3(.38,.78,1.55),sea?.83:.12);
  if(ink){
    vec3 fire=vec3(1.2,.215,.038);
    radiance*=vec3(1.14,.48,.37);
    radiance+=fire*(.5+visibility)*pow(edge,7.);
    radiance+=fire*base.r*.058*exp(-abs(mu)*9.);
  }else if(lunar){
    float bounce=pow(max(dot(n,normalize(vec3(.63,-.61,.5))),0.),2.);
    radiance=radiance*vec3(.62,.92,1.33)+vec3(.066,.185,.42)*bounce*(.09+base);
    radiance+=vec3(.35,.86,1.55)*pow(edge,6.)*(.28+.73*visibility);
  }
  gl_FragColor=vec4(film(radiance+vec3(.0009,.0012,.0025)),1.);
}`,be=`
uniform sampler2D bands;
uniform vec3 tint,localSun,styleLight;
uniform float outer,ringAngle,flatness;
varying vec3 point,axis;
void main(){
  float u=(length(point.xy)-1.08)/(outer-1.08);
  vec4 ring=texture2D(bands,vec2(u,.5));
  vec3 rayOrigin=vec3(point.x,point.y*ringAngle,-point.y*sqrt(1.-ringAngle*ringAngle));
  rayOrigin.y/=flatness;
  vec3 ray=normalize(localSun/vec3(1.,flatness,1.));
  float toward=max(0.,dot(-rayOrigin,ray));
  float shade=mix(.11,1.,smoothstep(.967,1.035,length(rayOrigin+toward*ray)));
  float width=max(fwidth(u),.0002);
  float gap=smoothstep(.001,.007+width,abs(u-.634))*smoothstep(.0005,.004+width,abs(u-.845));
  float ripple=sin(980.*u+1.7*sin(u*76.))*(1.-smoothstep(.001,.006,width));
  float alpha=(1.-pow(max(0.,1.-ring.a),.49/max(.18,ringAngle)))*gap;
  gl_FragColor=vec4(ring.rgb*tint*styleLight*shade*(1.19-.35*u+.09*ripple),alpha);
}`,Me=`
uniform sampler2D materialMap;
${ne}
uniform float weather,spin,pitch;
uniform bool ink,lunar;
uniform vec3 keyLight;
varying vec3 point,axis;
void main(){
  vec3 n=normalize(axis),p=normalize(point);
  float c=cos(pitch),s=sin(pitch);
  vec2 uv=vec2(.5+spin+weather+atan(p.x,p.z*c-p.y*s)/6.2831853,
    .5+asin(clamp(p.y*c+p.z*s,-1.,1.))/3.14159265);
  footprint(uv);
  float tau=materialAt(uv).a;
  float alpha=1.-exp(-2.65*tau*tau/max(.39,n.z));
  float slope=clamp(dot(vec2(dFdx(tau),dFdy(tau)),keyLight.xy),-.28,.28);
  float mu=dot(n,keyLight);
  vec3 warmth=mix(vec3(1.,.61,.34),vec3(.95,.985,1.),smoothstep(-.036,.19,mu));
  vec3 white=vec3(.032,.05,.086)+warmth*pow(clamp((mu+.085)*1.65,0.,1.),.53)*.91;
  white*=1.+.54*slope;
  white=mix(white,vec3(.48,.76,1.),.4*pow(1.-max(0.,n.z),3.)*smoothstep(-.14,.26,mu));
  if(ink)white*=vec3(1.,.57,.39)*(.12+.88*smoothstep(.46,.91,length(n.xy-vec2(.72*sin(307.*weather),.18))));
  if(lunar)white*=vec3(.74,.95,1.1);
  gl_FragColor=vec4(white,alpha);
}`,B=`
varying vec3 point,axis,toEye,pole;
uniform float pitch;
void main(){
  pole=normalMatrix*vec3(0.,cos(pitch),sin(pitch));
  point=position;
  axis=normalize(normalMatrix*normal);
  vec4 vertex=modelViewMatrix*vec4(position,1.);
  toEye=projectionMatrix[2].w==0.?vec3(0.,0.,1.):-vertex.xyz;
  gl_Position=projectionMatrix*vertex;
}`;function $(i){const{day:x,companion:S,material:u,night:w}=i;let d=!1;const a=new P(x),r=w?new P(w):a,p=S?new P(S):a,o=u?new Q(u,x.width,x.height):null;return o&&(o.flipY=!0,o.wrapS=Z,o.magFilter=ee,o.minFilter=te,o.generateMipmaps=!0,o.needsUpdate=!0),a.wrapS=p.wrapS=r.wrapS=Z,{tex:a,other:p,detail:o,lights:r,width:x.width,bytes:ue(i),detach(){return d=!0,i},dispose(){for(const t of new Set([a,p,o,r]))t?.dispose();d||K(i)}}}function oe(i,x,S,u=!1){const w=new X,{profile:d,night:a}=x;let r=$(x),p,o;const{tex:t,other:l,detail:m,lights:L}=r,s=d?new Q(new Uint8Array(d.buffer,d.byteOffset,d.length),1024,1):null;s&&(s.magFilter=ee,s.minFilter=te,s.generateMipmaps=!0,s.needsUpdate=!0);const b=new ve(S?"#ff8956":i.id===2?"#62acff":_(i)?"#6ce0ff":i.sky).convertLinearToSRGB(),v={value:new W(1,1,1)},f={value:!1},c={value:S},k=.275+.094*Math.sin(i.seed),E=[],C={value:new W(-.87,.47,.29).normalize()},N=new W(0,0,1),U=de(i);return U.forEach((e,h)=>{const A=U[1-h]??e,M=new X;M.rotation.z=e.ax,M.position.set(e.x,e.y,0),M.scale.setScalar(e.size),w.add(M);const O=new Y(1,u?64:108,u?38:64);if(e.rough){const n=O.attributes.position;for(let D=0;D<n.count;D++){const T=n.getX(D),R=n.getY(D),se=n.getZ(D),V=1+(pe(e,Math.atan2(R,T),i.seed)-1)*Math.min(1,(T*T+R*R)*1.42);n.setXYZ(D,T*V,R*V,se*V)}O.computeVertexNormals()}const z=C.value.clone().applyAxisAngle(N,-e.ax),g={gas:{value:me(i)},cloudsOn:{value:!0},lightsOn:{value:!0},reliefOn:{value:!0},detailed:{value:!!m&&!h},materialMap:{value:m??t},weather:{value:0},density:{value:e.rough||i.kind==="lunar"?0:i.id===2||_(i)?1:.43},keyLight:C,localSun:{value:z},flatness:{value:e.flat},outer:{value:e.ring},bands:{value:s??t},previousDay:{value:h?l:t},previousNight:{value:L},previousDetail:{value:m??t},mixLevel:{value:1},dayMap:{value:h?l:t},lightMap:{value:L},night:{value:!!a},tint:{value:b},ink:c,lunar:f,sea:{value:i.id===2||_(i)},ringed:{value:!!e.ring&&!!s},moon:{value:h===1&&i.form==="moon"},twin:{value:i.form==="twins"},sibling:{value:new W(A.x-e.x,A.y-e.y,A.size).divideScalar(e.size)},spin:{value:e.offset},pitch:{value:.16},ringAngle:{value:k}},F={uniforms:g,b:e,group:M,density:g.density.value,hasRing:g.ringed.value};E.push(F);const G=new j(O,new q({uniforms:g,vertexShader:B,fragmentShader:ye}));if(G.scale.y=e.flat,M.add(G),F.body=G,m&&g.sea.value&&!h){const n=new j(O,new q({uniforms:g,vertexShader:B,fragmentShader:Me,transparent:!0,depthWrite:!1}));n.scale.set(1.006,e.flat*1.006,1.006),n.renderOrder=1,M.add(n),F.clouds=n}if(e.ring&&s){const n=new j(new he(1.08,e.ring,u?128:256,1),new q({vertexShader:B,fragmentShader:be,side:ge,transparent:!0,depthWrite:!1,uniforms:{styleLight:v,bands:{value:s},outer:g.outer,ringAngle:g.ringAngle,localSun:g.localSun,flatness:g.flatness,tint:{value:new W(...h?[.88,.96,1.08]:[1.09,1.035,.94])}}}));n.material.forceSinglePass=!0,n.rotation.x=-Math.acos(k),M.add(n),F.disc=n}if(!e.rough&&i.kind!=="lunar"){const n=new j(new Y(1.047,u?64:108,u?32:48),new q({side:we,depthWrite:!1,transparent:!0,blending:xe,vertexShader:B,uniforms:{keyLight:C,styleLight:v,tint:{value:b}},fragmentShader:`uniform vec3 tint,keyLight,styleLight;varying vec3 axis,toEye;
        void main(){
          vec3 n=normalize(axis);
          float mu=dot(n,keyLight);
          float column=abs(dot(n,normalize(toEye)));
          float height=max(0.,1.047*sqrt(max(0.,1.-column*column))-1.);
          float lit=.025+.9*smoothstep(-.15,.66,mu);
          vec3 color=mix(tint,vec3(1.,.47,.2),.77*exp(-abs(mu)*14.));
          float glow=.66*exp(-height*153.)+.28*exp(-height*54.);
          gl_FragColor=vec4(color*styleLight,lit*glow*smoothstep(0.,.12,column));
        }`}));n.scale.y=e.flat,M.add(n),F.air=n}}),{root:w,parts:E,get width(){return r.width},get bytes(){return r.bytes+(p?.bytes||0)},detach(){const{uniforms:e,b:h}=E[0];return{maps:r.detach(),yaw:e.spin.value-h.offset,tilt:e.pitch.value,weather:e.weather.value,sun:C.value.toArray()}},get blending(){return!!o},sharpen(e,h,A){if(e.day.width<=r.width){K(e);return}p?.dispose(),p=r,r=$(e),o=re(E,r,h,A?0:420)},advance(e){o?.(e)&&(p.dispose(),o=p=null)},update(e,h,A,M=0,O){c.value=O?O==="eclipse":S,f.value=O==="moon",c.value?v.value.set(1.56,.56,.29):f.value?v.value.set(.68,1.03,1.37):v.value.set(1,1,1),A&&C.value.fromArray(A).normalize();for(const{uniforms:z,b:g,density:F,air:G,disc:n,clouds:D,body:T,hasRing:R}of E)T.material.wireframe=y.wire,G&&(G.visible=y.air&&!y.wire),n&&(n.visible=y.rings,n.material.wireframe=y.wire),D&&(D.visible=y.weather&&!y.wire),z.ringed.value=R&&y.rings,z.density.value=y.air?F:0,z.cloudsOn.value=y.weather,z.lightsOn.value=y.lights,z.reliefOn.value=y.relief,A&&z.localSun.value.copy(C.value).applyAxisAngle(N,-g.ax),z.spin.value=e+g.offset,z.pitch.value=h,z.weather.value=M},dispose(){w.removeFromParent(),w.traverse(e=>{e.geometry?.dispose(),e.material?.dispose()}),r.dispose(),p?.dispose(),s?.dispose()}}}function Ce(i,x,S,u,w,d){const a=new J({canvas:i,antialias:!0,alpha:!0}),r=H(a.getContext()),p=fe(.68,r?.8:1);let o=0,t=0;function l(){const b=performance.now(),v=p(o?b-o:0);o=b;const f=Math.round(Math.min(1480,Math.max(456,i.clientWidth*devicePixelRatio*1.1))*v);f!==t&&(t=f,a.setSize(f,f,!1))}l();const m=new ae,L=new ie(-1.2,1.2,1.2,-1.2,.1,10);L.position.z=4;const s=oe(S,x,u,r);return m.add(s.root),{sharpen(b,v){s.sharpen(b,performance.now(),v)},get blending(){return s.blending},paint(b,v,f){l(),s.advance(o),s.update(b,v,w,f,d?.current),a.render(m,L),I(i,a.info.render,performance.now(),s.width)},dispose(){s.dispose(),a.dispose(),i.isConnected||a.forceContextLoss()}}}function Ge(i,x,S){const u=new J({canvas:i,antialias:!0,alpha:!0}),w=new ae,d=new ie(-1,1,1,-1,.2,3e4),a=new Map,r=matchMedia("(prefers-reduced-motion: reduce)"),p=H(u.getContext());function o(t){a.get(t).dispose(),a.delete(t)}return{transfer(t){const l=a.get(t);l&&ce.store(t,x,l.detach())},has:t=>a.has(t),width:t=>a.get(t)?.width??0,blending:t=>a.get(t)?.blending,add(t,l){const m=a.get(t.id);if(m){m.sharpen(l,performance.now(),r.matches);return}a.size>=6&&o(a.keys().next().value);const L=oe(t,l,x,p);w.add(L.root),a.set(t.id,L)},resize(t,l,m,L){u.setSize(t*m,l*m,!1),d.left=-t/2,d.right=t/2,d.top=l/2,d.bottom=-l/2,d.updateProjectionMatrix()},draw(t,l,m,L,s,b){const v=performance.now();let f=0;for(const c of a.values())c.root.visible=!1,c.advance(v);for(const c of t){const k=a.get(c.id);!k||!c.gpu||(a.delete(c.id),a.set(c.id,k),k.root.visible=!0,f=Math.max(f,k.width),k.root.position.set(c.x-l*.5,m*.5-c.y,-1e4-c.d),k.root.scale.setScalar(c.r),k.update((c.id===2?.13:.02)-c.phase-s*.007,.16-c.elevation,b,-s*62e-5,S?.current))}le(a,(p||l<760?112:192)*1024**2),u.render(w,d),I(i,u.info.render,performance.now(),f)},dispose(){for(const t of a.values())t.dispose();a.clear(),u.dispose(),i.isConnected||u.forceContextLoss()}}}export{oe as buildSystem,Ge as flightView,Ce as orbitView};
