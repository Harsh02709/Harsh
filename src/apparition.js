import {vertex,fragment,dustVertex,dustFragment} from './umbra.js'
import {poseAt} from './pressure.js'
import {governor,softwareGL} from './quality.js'

export {runningTime} from './pressure.js'

// Decode before acquiring a context. An early skip must never allocate one.
export async function masks(){
  const image=new Image()
  image.src=new URL('./ink.svg',import.meta.url).href
  await image.decode()
  return image
}

// Two draws and one static atlas. No frame or audio downloads on the home page.
export function apparition(canvas,image){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false})
  if(!gl)throw Error('WebGL 2 unavailable')
  const programs=[]
  const texture=gl.createTexture()
  function dispose(){
    if(texture)gl.deleteTexture(texture)
    programs.forEach(program=>gl.deleteProgram(program))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  function compile(vs,fs){
    const program=gl.createProgram()
    programs.push(program)
    for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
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
    const time=loc('time'),viewport=loc('viewport'),stock=loc('stock')
    const camera=loc('camera'),head=loc('head'),action=loc('action'),story=loc('story')
    return (pose,count)=>{
      gl.useProgram(program)
      gl.uniform1f(time,pose.time)
      gl.uniform1f(stock,108000/(pose.story[0]?count:count/.15))
      gl.uniform2f(viewport,canvas.width,canvas.height)
      gl.uniform4fv(camera,pose.camera)
      gl.uniform4fv(head,pose.head)
      gl.uniform4fv(action,pose.action)
      gl.uniform4fv(story,pose.story)
    }
  }
  let light,dust
  try{
    const back=compile(vertex,fragment),boy=compile(dustVertex,dustFragment)
    if(!texture)throw Error('Ink texture unavailable')
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
    if(gl.getError()!==gl.NO_ERROR)throw Error('Ink upload failed')
    light=bind(back)
    dust=bind(boy)
  }catch(error){dispose();throw error}

  const software=softwareGL(gl)
  const adapt=governor(.56)
  const maxPixels=software?608000:2520000
  const grains=software?64000:144000
  function draw(time,dt){
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(!width||!height||gl.isContextLost())throw Error('Stage unavailable')
    const quality=adapt(dt)
    const dpr=Math.min(devicePixelRatio,2.25,Math.sqrt(maxPixels/(width*height)))*quality
    const w=Math.round(width*dpr),h=Math.round(height*dpr)
    if(canvas.width!==w||canvas.height!==h){
      canvas.width=w;canvas.height=h
      gl.viewport(0,0,w,h)
    }
    const pose=poseAt(time,w/h)
    const count=Math.round(grains*quality*(pose.story[0]?1:.15))
    light(pose,count)
    gl.drawArrays(gl.TRIANGLES,0,3)
    dust(pose,count)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE)
    gl.drawArrays(gl.POINTS,0,count)
    gl.disable(gl.BLEND)
  }
  return {draw,dispose}
}
