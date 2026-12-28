import {vertex,fragment,dustVertex,dustFragment,grainMap} from './afterglow.js'
import {viewAt} from './orbit-shot.js'
import {softwareGL,governor} from './quality.js'

async function load(name){
  const image=new Image()
  image.decoding='async'
  image.src='./maps/'+name
  await image.decode()
  return image
}

export async function observatory(canvas,gl){
  const photo=await load('milky-way.webp')
  const soft=softwareGL(gl)
  const adapt=governor(.56,soft?.7:1)
  const maxPixels=soft?624000:2073600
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
  let trace,particles
  try{
    const surface=compile(vertex,fragment),dust=compile(dustVertex,dustFragment)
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
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
      gl.uniform1i(gl.getUniformLocation(surface,name),unit)
    }
    trace=bind(surface)
    particles=bind(dust)
    if(gl.getError()!==gl.NO_ERROR)throw Error('Could not prepare the star field')
  }catch(error){dispose();throw error}

  let last=0,quality=soft?.7:1
  function draw(time,width,height,x,y,now,moving,clock,busy=false){
    const view=viewAt(time,width/height,x,y,clock)
    // Let the governor see repeated stalls during a swipe. The old 140 ms
    // cutoff hid every frame that could trigger its emergency downscale.
    if(moving&&last)quality=adapt(now-last)
    last=moving?now:0
    // During a drag, reserve more of the frame for the live trail.
    const scale=busy?.48:moving?quality:1
    const dpr=Math.min(devicePixelRatio,2,Math.sqrt(maxPixels/(width*height)))*scale
    const w=Math.round(width*dpr),h=Math.round(height*dpr)
    // Mobile toolbar changes can otherwise reallocate two WebGL buffers
    // every frame. Pixel caps can also change width as the toolbar moves.
    const resize=busy&&canvas.width&&canvas.height
      ?Math.abs(canvas.width-w)>w*.08||Math.abs(canvas.height-h)>h*.08
      :canvas.width!==w||canvas.height!==h
    if(resize){
      if(canvas.width!==w)canvas.width=w
      if(canvas.height!==h)canvas.height=h
      gl.viewport(0,0,w,h)
    }
    trace(view,1)
    gl.drawArrays(gl.TRIANGLES,0,3)
    // Use the same stable seed prefix and conserve the luminous area
    // of the point sprites as we thin the field during fast movement.
    const total=soft?56000:96000
    const count=busy?(soft?12000:20000):total
    particles(view,Math.sqrt(total/count))
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE)
    gl.drawArrays(gl.POINTS,0,count)
    gl.disable(gl.BLEND)
    if(gl.isContextLost())throw Error('Graphics context lost')
    if(width<=1024&&!fence)fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    return view
  }
  return {draw,dispose,soft,ready}
}
