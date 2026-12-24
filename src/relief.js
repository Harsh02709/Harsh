import * as T from 'three'

// Displace a perspective grid from the inverse distance exported by the terrain
// tracer. Rays outside the grid are hidden by a small overscan on every side.
export function relief(canvas,base,depth,name,origin,still){
  const renderer=new T.WebGLRenderer({canvas,alpha:true})
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,20),scene=new T.Scene()
  camera.position.z=5
  const colorMap=new T.Texture(base),heightMap=new T.Texture(depth)
  heightMap.needsUpdate=colorMap.needsUpdate=true
  const small=innerWidth<720
  const plane=new T.PlaneGeometry(2,2,small?172:288,small?96:162)
  const crop=new T.Vector2(1,1),eye=new T.Vector2(),target=new T.Vector2()
  const material=new T.ShaderMaterial({
    uniforms:{colorMap:{value:colorMap},heightMap:{value:heightMap},origin:{value:origin},
      crop:{value:crop},eye:{value:eye},clock:{value:0},gas:{value:name==='halo'}},
    vertexShader:`
      uniform vec2 eye,crop;
      uniform sampler2D heightMap;
      uniform float origin;
      varying vec2 st;
      void main(){
        st=uv*crop+(1.-crop)*vec2(origin,.5);
        float depth=texture2D(heightMap,st).r;
        vec2 offset=eye*(.004+.029*depth);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy*1.045+offset,depth,1.);
      }`,
    fragmentShader:`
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
      }`
  })
  scene.add(new T.Mesh(plane,material))
  let frame,last=0
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    const ratio=Math.min(devicePixelRatio,1.35,1900/Math.max(w,h))
    renderer.setSize(w*ratio,h*ratio,false)
    const aspect=w/h*9/16
    crop.set(Math.min(1,aspect),Math.min(1,1/aspect))
  }
  const point=e=>target.set(1-2*e.clientX/innerWidth,2*e.clientY/innerHeight-1)
  function draw(now){
    frame=requestAnimationFrame(draw)
    if(document.hidden||still.matches||now-last<33||document.querySelector('dialog[open]'))return
    last=now;eye.lerp(target,.12);material.uniforms.clock.value=now*.001
    renderer.render(scene,camera)
  }
  const ro=new ResizeObserver(resize)
  ro.observe(canvas);resize()
  window.addEventListener('pointermove',point,{passive:true})
  frame=requestAnimationFrame(draw)
  return ()=>{
    cancelAnimationFrame(frame);ro.disconnect()
    window.removeEventListener('pointermove',point)
    plane.dispose();material.dispose();colorMap.dispose();heightMap.dispose();renderer.dispose()
    if(!canvas.isConnected)renderer.forceContextLoss()
  }
}
