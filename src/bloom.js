// Each point is a glyph, projected twice from the same petal surface.
// A second instanced pass mirrors the positions below a rippling waterline.
const vertex=`#version 300 es
in vec4 seed;
uniform float time,angle,aperture,ratio,pixels;
out vec3 tint;
out float glyph,light;
void main(){
  float s=seed.x,v=seed.y,b=seed.z,layer=seed.w;
  float theta=angle+b;
  float t=time+.34*sin(3.*theta);
  float unfurl=.46+aperture*1.16-.255*layer+.04*sin(t+theta);
  float curl=s*(.4+.28*cos(s*3.14))+.17*v*v;
  float bend=unfurl+curl-.68*(1.-s);
  float r=.079+.068*layer+s*(1.06-.15*layer)*sin(bend);
  float w=v*(.35-.033*layer)*pow(max(0.,sin(s*3.14159)),.68);
  vec3 p=vec3(r*cos(theta)-w*sin(theta),
    .14+s*(.46+.57*cos(bend))+.14*layer+.14*v*v*sin(3.14159*s),
    r*sin(theta)+w*cos(theta));
  p.y+=.044*sin(7.*s+theta+.5*time)*s;
  float edge=smoothstep(.77,1.,abs(v));
  tint=mix(vec3(1.,.39,.09),vec3(.12,.65,.93),smoothstep(.07,.74,s));
  tint=mix(tint,vec3(.81,1.,.97),edge*.76+smoothstep(.82,1.,s)*.24);
  light=.28+.39*edge+.11*cos(s*11.+time+4.*b);
  if(layer<0.){
    // Stamens follow individual arcs. The outer seeds float in a larger volume.
    float h=layer< -1. ? 1.22+.31*sin(b+t*.3) : .42*s;
    p=vec3(h*cos(theta),.14+.78*s+v*.14,h*sin(theta));
    p.y+=.09*sin(theta+time);
    tint=vec3(1.,.61,.21);
    light=layer< -1. ? .15+.36*pow(.5+.5*cos(b*29.+t),3.) : .82;
  }
  if(gl_InstanceID==1){
    p.y*= -.52;
    p.x+=sin(174.*p.y+time*1.85+sin(81.*p.x+time))*(.006-.044*p.y);
    light*=.26*max(0.,1.+p.y*1.8)*(.7+.4*sin(p.y*86.+time));
  }
  float y=p.y-.41;
  float depth=3.64-p.z*.966-y*.259;
  float size=.865*min(ratio,1.)*3.14/depth;
  gl_Position=vec4(size*p.x/ratio,size*(y*.966-p.z*.259),0.,1.);
  gl_PointSize=clamp(pixels*(.69+edge*.25+.27*s)/depth,3.,28.);
  glyph=mod(floor(s*52.+v*63.+b*71.),10.);
}`
const fragment=`#version 300 es
precision highp float;
uniform sampler2D letters;
in vec3 tint;
in float glyph,light;
out vec4 frag;
void main(){
  vec2 q=gl_PointCoord;
  float ink=texture(letters,vec2((q.x+glyph)*.1,q.y)).a;
  float halo=max(0.,1.-length(q-.5)*2.);
  frag=vec4(tint*light*(ink+halo*halo*.122),1.);
}`

export function seeds(){
  let state=137
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const points=[]
  for(let layer=0;layer<4;layer++){
    const count=9-layer
    for(let n=0;n<count;n++){
      const theta=2*Math.PI*(n/count+.057*layer)
      for(let i=0;i<36;i++)for(let j=-5;j<=5;j++){
        const u=(i+.2+random()*.6)/36
        points.push(u,j*.194+(random()-.5)*.046,theta,layer)
      }
    }
  }
  for(let n=0;n<440;n++)points.push(random(),random()*2-1,random()*6.283,n<170?-1:-2)
  return new Float32Array(points)
}

export function createBloom(canvas,controls,lost){
  const gl=canvas.getContext('webgl2')
  if(!gl||gl.isContextLost())throw Error('No WebGL 2')
  const program=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,source);gl.compileShader(shader)
    gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program);throw Error('Unable to link Night Bloom')
  }
  gl.useProgram(program)
  const data=seeds(),buf=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
  const attr=gl.getAttribLocation(program,'seed')
  gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0)
  const sheet=document.createElement('canvas')
  sheet.width=480;sheet.height=48
  const ctx=sheet.getContext('2d')
  ctx.textAlign='center';ctx.font='bold 40px monospace'
  Array.from('NIGHTBLOOM').forEach((letter,i)=>ctx.fillText(letter,24+i*48,38))
  const texture=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,texture)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheet)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE)
  gl.clearColor(.017,.043,.075,1)
  const at=key=>gl.getUniformLocation(program,key)
  const u=['time','angle','aperture','ratio','pixels'].map(at)
  let yaw=0,open=.49,time=0,last=0,id=0,active=false,playing=false,drag
  function draw(){
    gl.clear(gl.COLOR_BUFFER_BIT)
    const values=[time,yaw+.12*time,open+.095*Math.sin(time*.67),canvas.width/canvas.height,Math.min(canvas.width,canvas.height)*.055]
    values.forEach((v,i)=>gl.uniform1f(u[i],v))
    gl.drawArraysInstanced(gl.POINTS,0,data.length/4,2)
  }
  function resize(){
    const scale=Math.min(2,devicePixelRatio,1200/Math.max(1,canvas.clientWidth))
    canvas.width=Math.max(1,Math.round(canvas.clientWidth*scale))
    canvas.height=Math.max(1,Math.round(canvas.clientHeight*scale))
    gl.viewport(0,0,canvas.width,canvas.height);draw()
  }
  function advance(now){
    if(!active||!playing)return
    if(now-last>=32){
      time+=Math.min(.064,(now-last)*.001)
      last=now;draw()
    }
    id=requestAnimationFrame(advance)
  }
  function adjust(key){
    if(key==='Home'){yaw=time=0;open=.49}
    if(key==='ArrowRight')yaw+=.23
    if(key==='ArrowLeft')yaw-=.23
    if(key==='ArrowUp')open=Math.min(.96,open+.09)
    if(key==='ArrowDown')open=Math.max(.03,open-.09)
    draw()
  }
  const keys=['ArrowLeft','ArrowDown','ArrowUp','ArrowRight']
  const events=new AbortController(),options={signal:events.signal}
  controls.querySelectorAll('button').forEach((el,i)=>el.addEventListener('click',()=>adjust(keys[i]),options))
  canvas.addEventListener('keydown',e=>{
    if(!keys.includes(e.key)&&e.key!=='Home')return
    e.preventDefault();adjust(e.key)
  },options)
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    canvas.setPointerCapture(e.pointerId)
    drag=[e.clientX,e.clientY,yaw,open,e.pointerId]
  },options)
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag[4]!==e.pointerId)return
    yaw=drag[2]+(e.clientX-drag[0])*5/canvas.clientWidth
    open=Math.max(.03,Math.min(.96,drag[3]-(e.clientY-drag[1])/canvas.clientHeight))
    draw()
  },options)
  canvas.addEventListener('lostpointercapture',()=>{drag=null},options)
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost()},options)
  const observer=new ResizeObserver(resize)
  observer.observe(canvas);resize()
  return {
    run(shown,motion){
      active=shown;playing=motion
      cancelAnimationFrame(id)
      if(shown&&motion){last=performance.now();id=requestAnimationFrame(advance)}
    },
    dispose(){
      cancelAnimationFrame(id);events.abort();observer.disconnect()
      gl.deleteProgram(program);gl.deleteBuffer(buf);gl.deleteTexture(texture)
    }
  }
}
