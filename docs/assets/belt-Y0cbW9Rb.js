import{f as se}from"./Explore-BSpwFHN-.js";import{W as le}from"./three-renderer-CWog7S5t.js";import{buildSystem as ce}from"./system-73BbaMSv.js";import{a as W,B as de,b as re}from"./main-y4uk7kb4.js";import{s as me,g as ue}from"./quality-xfqZVdJA.js";import{cO as fe,P as pe,V as L,M as he,ag as oe,al as ve,d1 as ge,ak as I,bs as we,cw as ye,d2 as be,d4 as xe,ci as Me,an as ie,ck as Se,a1 as Ae,cL as ke,B as ze}from"./three-core-B_aTZWFh.js";import"./index-B97Te5Uk.js";import"./instruments-CdRfmTPk.js";import"./pilot-BYmU6jdl.js";const ne=`
  uniform vec3 ringSun,shadowRay;
  uniform mat3 oblate;
  float sunlight(vec3 centre){
    vec3 p=oblate*centre;
    float along=max(0.,dot(-p,shadowRay));
    vec3 nearest=p+along*shadowRay;
    return smoothstep(.936,1.071,dot(nearest,nearest));
  }`;function We(o,c,u){const l=new he().copy(o.matrixWorld).invert(),e=u.clone().transformDirection(l),a=new oe().setFromMatrix4(o.matrix);return a.premultiply(new oe().set(1,0,0,0,1/c,0,0,0,1)),{ringSun:{value:e},oblate:{value:a},shadowRay:{value:e.clone().applyMatrix3(a).normalize()}}}function Le(o,c,u){const l=new Se().load("./cinema/cosmos.webp",()=>{e.visible=!0,u()});l.wrapS=Ae;const e=new ie(new ke(1,48,28),new I({uniforms:{sky:{value:l},sun:{value:c}},side:ze,depthWrite:!1,vertexShader:`varying vec2 st;varying vec3 direction;
      void main(){
        st=uv;direction=position;
        vec3 ray=mat3(viewMatrix)*position;
        gl_Position=projectionMatrix*vec4(ray,1.);
        gl_Position.z=gl_Position.w;
      }`,fragmentShader:`uniform sampler2D sky;uniform vec3 sun;
      varying vec2 st;varying vec3 direction;
      void main(){
        vec3 field=texture2D(sky,st).rgb;
        vec3 p=normalize(direction)-sun;
        float d=dot(p,p);
        vec3 corona=vec3(1.,.58,.29)*(.00039/(.0001+d)+.004/(.017+d));
        vec3 light=vec3(1.,.92,.8)*(1.-smoothstep(.000038,.000068,d));
        gl_FragColor=vec4(field*vec3(.58,.69,.91)+corona+light,1.);
      }`}));return e.frustumCulled=!1,e.visible=!1,e.renderOrder=12,o.add(e),()=>{e.geometry.dispose(),e.material.dispose(),l.dispose()}}function Pe(o,c,u,l,e){const a=re(o),i=[];for(let m=0;m<(e?28e3:innerWidth<700?36e3:74e3);m++){const n=a();Math.abs(n-.634)<.006||Math.abs(n-.845)<.004||u[Math.floor(n*1024)*4+3]<a()*235||i.push(1.08+n*(c-1.08),a()*Math.PI*2,(a()-.5)*.036*a())}const f=new ve;f.setAttribute("position",new ge(i,3));const p=new I({transparent:!0,depthWrite:!1,blending:we,uniforms:{time:{value:0},...l},vertexShader:ne+`uniform float time;varying float alpha;
    void main(){
      float r=position.x,a=position.y+time*.23*inversesqrt(r*r*r);
      vec3 centre=vec3(r*cos(a),r*sin(a),position.z);
      vec4 p=modelViewMatrix*vec4(centre,1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(.46/max(.001,-p.z),.65,5.);
      alpha=(.09+.91*sunlight(centre))*(1.-smoothstep(.31,1.09,-p.z))*smoothstep(.005,.045,-p.z)*(.35+.27*cos(position.y*873.));
    }`,fragmentShader:`varying float alpha;
      void main(){gl_FragColor=vec4(.96,.86,.69,alpha*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));}`}),r=new ye(f,p);return r.frustumCulled=!1,r}function Ce(o,c,u,l,e,a){const i=re(o^9381),f=[];for(let s=0;s<(a?920:2100);s++){const h=i();Math.abs(h-.634)<.008||Math.abs(h-.845)<.006||u[4*Math.floor(h*1024)+3]<i()*235||f.push(1.08+h*(c-1.08),i()*6.283,(i()-.5)*.091,8e-4+.0051*i()**4)}const p=new be(1,0),r=new xe;r.setAttribute("position",p.attributes.position),r.setAttribute("normal",p.attributes.normal),r.setAttribute("orbit",new Me(new Float32Array(f),4)),r.instanceCount=f.length/4;const m=new I({uniforms:{time:l,...e},vertexShader:ne+`
      attribute vec4 orbit;
      uniform float time;
      varying vec3 lit;
      void main(){
        float r=orbit.x,a=orbit.y+time*.23*inversesqrt(r*r*r);
        vec3 centre=vec3(cos(a)*r,sin(a)*r,orbit.z);
        float theta=orbit.y*18.+(.38+orbit.w*110.)*time;
        mat2 spin=mat2(cos(theta),sin(theta),-sin(theta),cos(theta));
        vec3 p=position*vec3(1.,.56,.83);
        p*=.91+.19*sin(dot(position,vec3(21.,13.,7.))+orbit.y*43.);
        p.xz=spin*p.xz;
        vec3 n=normalize(normal/vec3(1.,.56,.83));
        n.xz=spin*n.xz;
        float light=sunlight(centre)*max(0.,dot(n,ringSun));
        float frost=pow(max(0.,dot(n,normalize(ringSun+vec3(.25,.93,.12)))),8.);
        vec4 eye=modelViewMatrix*vec4(centre+p*orbit.w,1.);
        gl_Position=projectionMatrix*eye;
        lit=(vec3(.11,.15,.21)+vec3(.86,.83,.76)*light*(1.+.6*frost))*(.72+.21*cos(orbit.y*37.));
      }`,fragmentShader:"varying vec3 lit;void main(){gl_FragColor=vec4(lit,1.);}"}),n=new ie(r,m);return n.frustumCulled=!1,n}function Ke(o,c,u,l,e,a){const i=new le({canvas:o,alpha:!0,antialias:!0}),f=new fe,p=me(i.getContext()),r=ce(c,l,u,p),m=r.parts[0],n=m.disc;if(!n)throw r.dispose(),i.dispose(),Error("Missing ring profile");f.add(r.root);const s=new pe(68,1,.0012,30),h=new L,K=new L,V=new L(-.87,.47,.29).normalize(),P=V.clone(),j=new L(0,0,1);n.updateWorldMatrix(!0,!1),j.transformDirection(n.matrixWorld);const O=We(n,m.b.flat,P),C=Pe(c.seed,m.b.ring,l.profile,O,p);n.add(C,Ce(c.seed,m.b.ring,l.profile,C.material.uniforms.time,O,p));const X=ue(.57,p?.73:1),g=new Set,Y=matchMedia("(prefers-reduced-motion: reduce)");let R,v,N,U,H,b=1.82,w=0,x=e.lift,A=e.radius,_=X(0),y;const T=se(u,{width:()=>r.width,blending:()=>r.blending,add(t,d){r.sharpen(d,performance.now(),Y.matches||e.paused),v=null}},o.clientWidth<760),ae=Le(f,P,()=>{v=null}),D=()=>{v=null;const t=o.clientWidth,d=o.clientHeight;if(!t||!d)return;const M=_*Math.min(1.6,devicePixelRatio,Math.sqrt(17e5/(t*d)));i.setSize(t*M,d*M,!1),s.aspect=t/d,s.fov=t<d?84:66,s.updateProjectionMatrix()};function Z(t){t.target.closest("input,button")||!/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(t.code)||(t.preventDefault(),g.add(t.code))}const $=t=>g.delete(t.code),q=()=>{g.clear(),y=null};o.onpointerdown=t=>{o.setPointerCapture(t.pointerId),y=[t.clientX,t.clientY]},o.onpointermove=t=>{y&&(e.angle+=(y[0]-t.clientX)*.006,e.lift=W(e.lift+(y[1]-t.clientY)*.0018,-.4,.4),y=[t.clientX,t.clientY])},o.onlostpointercapture=q;const k=(t,d)=>Number(g.has(t))-Number(g.has(d));let B;const J=t=>{R=requestAnimationFrame(J);const d=t-(H??t);if(H=t,document.hidden||document.querySelector("dialog[open]")||(r.width<2048&&T.load(c.id,420),r.blending&&(r.advance(t),v=null),B!==a?.current&&(B=a?.current,v=null),e.paused&&v===e.radius&&N===e.lift&&U===e.angle&&!g.size&&Math.abs(e.lift-x)<2e-4&&Math.abs(e.radius-A)<2e-4&&Math.abs(1.82+w*.122+e.angle-b)<2e-4))return;const M=X(d);M!==_&&(_=M,D());const S=Math.min(.075,d*.001),E=Y.matches?1:1-Math.exp(-S*5);e.paused||(w+=S),e.angle+=S*(k("KeyD","KeyA")+k("ArrowRight","ArrowLeft")),e.lift=W(e.lift+S*.31*k("ArrowUp","ArrowDown"),-.4,.4),e.radius=W(e.radius+S*.32*k("KeyS","KeyW"),.04,.98);const F=o.parentElement.querySelector("input");F&&document.activeElement!==F&&(F.value=Math.round(e.radius*100));const ee=1.82+w*.122+e.angle;e.bank=W(ee-b,-1,1),e.thrust=e.paused?0:.54,b+=(ee-b)*E,x+=(e.lift-x)*E,A+=(e.radius-A)*E,de(e.bank,e.thrust);const z=b,G=1.08+(m.b.ring-1.08)*A,te=s.aspect<1?.22:.53;h.set(G*Math.cos(z),G*Math.sin(z),x),K.set(h.x-Math.cos(z-te),h.y-Math.sin(z-te),x*(1-1/G)-.1),s.position.copy(h.applyMatrix4(n.matrixWorld)),s.up.copy(j),s.lookAt(K.applyMatrix4(n.matrixWorld)),s.rotateZ(-.095-e.bank*.11),s.updateMatrixWorld(),r.update(w*.004,.16,null,-87e-5*w,B),m.uniforms.keyLight.value.copy(V.copy(P).transformDirection(s.matrixWorldInverse)),C.material.uniforms.time.value=w,i.render(f,s),v=e.radius,U=e.angle,N=e.lift};window.addEventListener("keydown",Z),window.addEventListener("keyup",$),window.addEventListener("blur",q);const Q=new ResizeObserver(D);return Q.observe(o),D(),R=requestAnimationFrame(J),()=>{window.removeEventListener("keydown",Z),window.removeEventListener("keyup",$),window.removeEventListener("blur",q),o.onpointerdown=o.onpointermove=o.onlostpointercapture=null,Q.disconnect(),cancelAnimationFrame(R),ae(),T.dispose(),r.dispose(),i.dispose(),o.isConnected||i.forceContextLoss()}}export{Ke as mountBelt};
