import {vertex,fragment,iceVertex,iceFragment} from './cassini.js'
import {viewAt} from './orbit-shot.js'
import {softwareGL,governor} from './quality.js'

const maps={sky:'milky-way.webp',gas:'saturn.webp',storms:'jupiter.webp',ice:'rings.png'}

async function load(name){
  const image=new Image()
  image.decoding='async'
  image.src='./maps/'+name
  await image.decode()
  return image
}

export async function observatory(canvas,gl){
  const photos=await Promise.all(Object.values(maps).map(load))
  const soft=softwareGL(gl)
  const adapt=governor(.56,soft?.7:1)
  const maxPixels=soft?624000:2073600
  const textures=[],programs=[]
  function dispose(){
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
    return view=>{
      gl.useProgram(program)
      gl.uniform4fv(orbit,view.orbit)
      gl.uniform3fv(lens,view.lens)
      gl.uniform1f(time,view.time)
      gl.uniform2f(viewport,canvas.width,canvas.height)
    }
  }
  let trace,shards
  try{
    const surface=compile(vertex,fragment),dust=compile(iceVertex,iceFragment)
    gl.useProgram(surface)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true)
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
    Object.keys(maps).forEach((name,unit)=>{
      const texture=gl.createTexture()
      textures.push(texture)
      gl.activeTexture(gl.TEXTURE0+unit)
      gl.bindTexture(gl.TEXTURE_2D,texture)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photos[unit])
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
      gl.uniform1i(gl.getUniformLocation(surface,name),unit)
    })
    trace=bind(surface)
    shards=bind(dust)
    if(gl.getError()!==gl.NO_ERROR)throw Error('Could not prepare the ring maps')
  }catch(error){dispose();throw error}

  let last=0,quality=soft?.7:1
  function draw(time,width,height,x,y,now,moving){
    const view=viewAt(time,width/height,x,y)
    if(moving&&last&&now-last<140)quality=adapt(now-last)
    last=moving?now:0
    const dpr=Math.min(devicePixelRatio,2,Math.sqrt(maxPixels/(width*height)))*(moving?quality:1)
    const w=Math.round(width*dpr),h=Math.round(height*dpr)
    if(canvas.width!==w||canvas.height!==h){
      canvas.width=w;canvas.height=h
      gl.viewport(0,0,w,h)
    }
    trace(view)
    gl.drawArrays(gl.TRIANGLES,0,3)
    if(view.orbit[0]<3.6){
      shards(view)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE,gl.ONE)
      gl.drawArrays(gl.POINTS,0,soft?18000:56000)
      gl.disable(gl.BLEND)
    }
    if(gl.isContextLost())throw Error('Graphics context lost')
  }
  return {draw,dispose,soft}
}
