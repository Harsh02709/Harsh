// A single shader compilation is not representative. Repeated very long
// frames, however, need a response even if a full window would take seconds.
export function governor(floor=.58,initial=1){
  let quality=initial,frames=0,elapsed=0,headroom=0,stalls=0
  return dt=>{
    if(!Number.isFinite(dt)||dt<=0)return quality
    if(dt>150){
      if(++stalls<2)return quality
      quality=Math.max(floor,quality*.72)
      stalls=frames=elapsed=headroom=0
      return quality
    }
    stalls=0
    elapsed+=dt;frames++
    const mean=elapsed/frames
    const urgent=mean>56&&frames>=4&&elapsed>=320
    if(!urgent&&elapsed<1180)return quality
    if(mean>35){quality=Math.max(floor,quality-(urgent?.21:.14));headroom=0}
    else if(mean<21){if(++headroom>=3){quality=Math.min(1,quality+.07);headroom=0}}
    else headroom=0
    frames=elapsed=0
    return quality
  }
}

// This is only an initial budget. Unknown renderers adapt from measurements.
// Don't store or transmit the graphics identifier.
export function softwareGL(gl){
  const ext=gl?.getExtension('WEBGL_debug_renderer_info')
  return !!ext&&/SwiftShader|llvmpipe|softpipe|software rasterizer/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
}

// A driver may never report a finished link after context loss. Both
// homepage canvases have artwork to show if asynchronous linking fails.
export async function waitForPrograms(gl,programs){
  const parallel=gl.getExtension('KHR_parallel_shader_compile')
  const deadline=performance.now()+4000
  let now=0
  while(!gl.isContextLost()){
    if(!parallel||programs.every(p=>gl.getProgramParameter(p,parallel.COMPLETION_STATUS_KHR)))return
    if(now>=deadline)throw Error('Shader link timeout')
    now=await new Promise(requestAnimationFrame)
  }
  throw Error('Graphics context lost')
}
