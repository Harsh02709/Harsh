import {vertex,fragment,dustVertex,dustFragment} from './umbra.js'
import {poseAt} from './footsteps.js'
import {governor,softwareGL} from './quality.js'

export {runningTime} from './footsteps.js'

// Only the novel ever imports these programs. Two draws, no textures or
// frame downloads. Releasing the context matters on a phone with Orbit open.
export function apparition(canvas){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false})
  if(!gl)throw Error('WebGL 2 unavailable')
  const programs=[]
  function dispose(){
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
    const time=loc('time'),stepLength=loc('stepLength'),viewport=loc('viewport'),stock=loc('stock')
    const camera=loc('camera'),gait=loc('gait'),look=loc('look'),eyes=loc('eyes')
    return (pose,count)=>{
      gl.useProgram(program)
      gl.uniform1f(time,pose.time)
      gl.uniform1f(stepLength,pose.stepLength)
      gl.uniform1f(stock,108000/count)
      gl.uniform2f(viewport,canvas.width,canvas.height)
      gl.uniform4fv(camera,pose.camera)
      gl.uniform4fv(gait,pose.gait)
      gl.uniform4fv(look,pose.look)
      gl.uniform4fv(eyes,pose.eyes)
    }
  }
  let light,dust
  try{
    const back=compile(vertex,fragment),boy=compile(dustVertex,dustFragment)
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
    const count=Math.round(grains*quality),pose=poseAt(time,w/h)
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
