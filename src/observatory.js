import {vertex,fragment,dustVertex,dustFragment,grainMap} from './afterglow.js'
import {viewAt} from './orbit-shot.js'
import {softwareGL} from './quality.js'

async function load(name){
  const image=new Image()
  image.decoding='async'
  image.src='./maps/'+name
  await image.decode()
  return image
}

export async function observatory(canvas,gl){
  const soft=softwareGL(gl)

  const textures=[],programs=[]
  // Don't queue more full-screen work behind a slow mobile GPU. A zero
  // timeout polls once, allowing the page and input overlay to keep going.
  let fence
  function ready(){
    if(!fence)return true
    if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return false
    gl.deleteSync(fence)
    fence=null
    return true
  }
  function dispose(){
    if(fence)gl.deleteSync(fence)
    fence=null
    releaseSky()
    textures.forEach(t=>gl.deleteTexture(t))
    programs.forEach(p=>gl.deleteProgram(p))
  }
  function compile(v,f){
    const program=gl.createProgram()
    programs.push(program)
    for(const [source,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,source)
      gl.compileShader(shader)
      gl.attachShader(program,shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    return program
  }
  function bind(program){
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    const loc=name=>gl.getUniformLocation(program,name)
    const orbit=loc('orbit'),lens=loc('lens'),time=loc('time'),viewport=loc('viewport')
    const clock=loc('clock'),shell=loc('shell'),end=loc('end'),flower=loc('flower')
    const size=loc('particleScale')
    return (view,scale)=>{
      gl.useProgram(program)
      if(size!=null)gl.uniform1f(size,scale)
      gl.uniform4fv(orbit,view.orbit)
      gl.uniform3fv(lens,view.lens)
      gl.uniform1f(time,view.time)
      gl.uniform1f(clock,view.clock)
      gl.uniform1f(shell,view.shell)
      gl.uniform1f(end,view.end)
      gl.uniform3fv(flower,view.flower)
      gl.uniform2f(viewport,canvas.width,canvas.height)
    }
  }
  // The distant light depends on the camera, not the animation clock. After
  // two identical views, retain one full-size, unfiltered color buffer. Keep
  // the moving filaments and every particle live over it on each frame.
  let buffer,color,stored=false,noCache=false,previous
  function releaseSky(){
    if(buffer)gl.deleteFramebuffer(buffer)
    if(color)gl.deleteRenderbuffer(color)
    buffer=color=null
    stored=false
  }
  function allocateSky(){
    buffer=gl.createFramebuffer()
    color=gl.createRenderbuffer()
    if(buffer&&color){
      gl.bindFramebuffer(gl.FRAMEBUFFER,buffer)
      gl.bindRenderbuffer(gl.RENDERBUFFER,color)
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.RGBA8,canvas.width,canvas.height)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,color)
      gl.bindRenderbuffer(gl.RENDERBUFFER,null)
      const complete=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      if(complete)return
    }
    releaseSky()
    noCache=true
  }
  function surfacePass(view,aspect,panning){
    const {time,orbit,lens,shell}=view
    const same=previous&&previous.time===time&&previous.aspect===aspect&&
      previous.orbit[0]===orbit[0]&&previous.orbit[1]===orbit[1]
    previous={time,aspect,orbit}
    if(!same||panning||noCache){
      stored=false
      return paint(view)
    }
    if(!buffer)allocateSky()
    if(!buffer)return paint(view)
    const w=canvas.width,h=canvas.height
    if(!stored){
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,buffer)
      paint(view)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null)
    }
    // Initialize the discarded drawing buffer before the first blit of a
    // new presentation. Otherwise a lazy clear can erase the cached sky.
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,buffer)
    gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT,gl.NEAREST)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null)
    // Only umbra's r < 1 branch samples the clock. Recompute its whole
    // bounding box with a guard pixel, using the original fragment shader.
    if(stored&&shell>0){
      const radius=Math.ceil(lens[2]*h)+1
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(Math.floor(lens[0]*w)-radius,Math.floor((1-lens[1])*h)-radius,2*radius,2*radius)
      paint(view)
      gl.disable(gl.SCISSOR_TEST)
    }
    stored=true
  }
  function paint(view){
    trace(view,1)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  let trace,particles
  try{
    const parallel=gl.getExtension('KHR_parallel_shader_compile')
    const surface=compile(vertex,fragment),dust=compile(dustVertex,dustFragment)
    // Overlap shader linking with the map download and decode. Querying
    // uniforms or using a program too early blocks the watch animation.
    const photo=await load('milky-way.webp')
    if(parallel){
      const complete=program=>gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR)
      while(!gl.isContextLost()&&(!complete(surface)||!complete(dust))){
        await new Promise(requestAnimationFrame)
      }
    }
    gl.useProgram(surface)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
    for(const [unit,name] of ['sky','grain'].entries()){
      const texture=gl.createTexture()
      textures.push(texture)
      gl.activeTexture(gl.TEXTURE0+unit)
      gl.bindTexture(gl.TEXTURE_2D,texture)
      if(name==='sky')gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo)
      else{
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,grainMap())
      }
      // Explicit shader LODs are 0.23 (sky) and 0 (noise). Only the sky
      // samples a second level. Never build the unused smaller mipmaps.
      if(name==='sky'){
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,1)
        gl.generateMipmap(gl.TEXTURE_2D)
      }
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,name==='sky'?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)
      gl.uniform1i(gl.getUniformLocation(surface,name),unit)
    }
    trace=bind(surface)
    particles=bind(dust)
    if(gl.getError()!==gl.NO_ERROR)throw Error('Could not prepare the star field')
  }catch(error){dispose();throw error}

  // Keep the pixel grid, particle IDs and grain size constant from touch
  // down to release. A changing URL bar can settle before we resize.
  function draw(time,width,height,x,y,clock,panning=false){
    const view=viewAt(time,width/height,x,y,clock)
    const mobile=width<=1024
    const maxPixels=soft?624000:mobile?960000:2073600
    const dpr=Math.min(devicePixelRatio,mobile?1.5:2,Math.sqrt(maxPixels/(width*height)))
    const w=Math.round(width*dpr),h=Math.round(height*dpr)
    const toolbar=panning&&mobile&&Math.abs(canvas.height-h)<h*.15&&Math.abs(canvas.width-w)<w*.08
    if(!toolbar&&(canvas.width!==w||canvas.height!==h)){
      if(canvas.width!==w)canvas.width=w
      if(canvas.height!==h)canvas.height=h
      releaseSky()
      previous=null
      gl.viewport(0,0,w,h)
    }
    surfacePass(view,width/height,panning)
    // Spend less on vertex processing on phones. The sample pattern is
    // chosen by device class, never by scroll speed or by the touch layer.
    const total=soft?56000:96000
    const count=mobile?total/2:total
    particles(view,mobile?1.12:1)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE)
    gl.drawArrays(gl.POINTS,0,count)
    gl.disable(gl.BLEND)
    if(gl.isContextLost())throw Error('Graphics context lost')
    if((mobile||soft)&&!fence)fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    return view
  }
  return {draw,dispose,soft,ready}
}
