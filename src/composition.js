// Off-axis lens. The foot and the centre of attraction remain separate on
// narrow screens. Share the exact blocking with the no-WebGL projection.
export const reliefWidth=321,reliefDepth=193,aperture=.84,station=-6*.218
export const depthAt=v=>3.15*Math.exp(4.65*v)
export function blocking(w,h){
  const portrait=w<=760&&h>w
  const short=portrait&&h<695
  const foot=portrait?(short?.477:.529):.816
  const anchor=portrait?.715:.746
  const disc=portrait?Math.min(w*1.52,h*(short?.512:.584)):Math.min(.815*w,1.125*h)
  const axis=portrait?.486:.717
  const focus=portrait?(short?.263:.274):.343
  const size=h*(portrait?.161:.248)
  return {portrait,foot,anchor,disc,axis,focus,size}
}
// Reconstruct the polar grid from the two-byte, little-endian displacement.
// Its near cells carry much more detail per metre than those on the horizon.
export function elevations(bytes,step=1){
  const view=new DataView(bytes)
  if(view.byteLength!==reliefWidth*reliefDepth*2)throw new RangeError('Invalid lunar height field')
  const positions=[],uv=[],index=[],row=1+(reliefWidth-1)/step
  for(let j=0;j<reliefDepth;j+=step){
    const v=j/(reliefDepth-1),d=depthAt(v)
    for(let i=0;i<reliefWidth;i+=step){
      const u=i/(reliefWidth-1),k=positions.length/3
      positions.push(3.15*d*(u-.5),d*(view.getUint16(2*(j*reliefWidth+i),true)/65535-.5),-d)
      uv.push(u,v)
      if(i&&j)index.push(k-row-1,k-row,k,k-row-1,k,k-1)
    }
  }
  return {positions,uv,index}
}
export function divePose(elapsed){
  const ease=x=>x*x*(3-2*x)
  const rise=Math.min(1,Math.max(0,elapsed/1.58))
  const pull=rise**2.38
  return {pan:ease(rise),zoom:1+5.4*pull,travel:pull*17,launch:ease(Math.min(1,rise*1.65))}
}

// Keep the horizon, focus and button hit targets aligned with both cameras.
export function tidalView(w,h){
  const frame=blocking(w,h),phone=frame.portrait
  const radius=phone?Math.min(w*.348,h*.191):Math.min(w*.232,h*.315)
  return {...frame,disc:radius/.190625,axis:phone?.495:.717,
    focus:phone?(h<695?.263:.283):.393,
    anchor:phone?.716:.79,size:phone?Math.min(w*.456,h*.207):Math.min(w*.273,h*.361)}
}
