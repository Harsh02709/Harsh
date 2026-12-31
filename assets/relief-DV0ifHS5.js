import{W as F}from"./three-renderer-CWog7S5t.js";import{bJ as L,cO as q,b$ as b,av as A,g as c,ak as O,an as P}from"./three-core-B_aTZWFh.js";function G(t,S,D,W,z,C){const i=new F({canvas:t,alpha:!0}),l=new L(-1,1,1,-1,.1,20),p=new q;l.position.z=5;const o=new b(S),n=new b(D);n.needsUpdate=o.needsUpdate=!0;const d=innerWidth<720,m=new A(2,2,d?172:288,d?96:162),h=new c(1,1),v=new c,u=new c,r=new O({uniforms:{colorMap:{value:o},heightMap:{value:n},origin:{value:z},crop:{value:h},eye:{value:v},clock:{value:0},gas:{value:W==="halo"}},vertexShader:`
      uniform vec2 eye,crop;
      uniform sampler2D heightMap;
      uniform float origin;
      varying vec2 st;
      void main(){
        st=uv*crop+(1.-crop)*vec2(origin,.5);
        float depth=texture2D(heightMap,st).r;
        vec2 offset=eye*(.004+.029*depth);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy*1.045+offset,depth,1.);
      }`,fragmentShader:`
      uniform sampler2D colorMap,heightMap;
      uniform float clock;
      uniform bool gas;
      varying vec2 st;
      void main(){
        vec2 v=texture2D(heightMap,st).rg;
        float ripple=sin(1870.*st.y+3.1*clock+1.8*sin(st.x*62.+clock));
        float wind=cos(865.*st.y-2.3*clock+sin(110.*st.x));
        vec2 shift=vec2(ripple+wind,wind*.6)*v.y*(.00026+.00068*v.x);
        if(gas)shift=vec2(.008*sin(.35*clock+st.y*5.),.00024*wind)*v.y;
        vec3 c=texture2D(colorMap,st+shift).rgb;
        gl_FragColor=vec4(c*(1.+.037*wind*v.y),1.);
      }`});p.add(new P(m,r));let a,f=0;function g(){const e=t.clientWidth,s=t.clientHeight,y=Math.min(devicePixelRatio,1.35,1900/Math.max(e,s));i.setSize(e*y,s*y,!1);const k=e/s*9/16;h.set(Math.min(1,k),Math.min(1,1/k))}const w=e=>u.set(1-2*e.clientX/innerWidth,2*e.clientY/innerHeight-1);function M(e){a=requestAnimationFrame(M),!(document.hidden||C.matches||e-f<33||document.querySelector("dialog[open]"))&&(f=e,v.lerp(u,.12),r.uniforms.clock.value=e*.001,i.render(p,l))}const x=new ResizeObserver(g);return x.observe(t),g(),window.addEventListener("pointermove",w,{passive:!0}),a=requestAnimationFrame(M),()=>{cancelAnimationFrame(a),x.disconnect(),window.removeEventListener("pointermove",w),m.dispose(),r.dispose(),o.dispose(),n.dispose(),i.dispose(),t.isConnected||i.forceContextLoss()}}export{G as relief};
