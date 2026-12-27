// World coordinates are metres relative to the waterline. The route follows
// the same river cut at every resolution, including on orientation changes.
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,t)=>a+(b-a)*t
const channel=d=>4.2*Math.sin(d*.068)-2.1*Math.sin(d*.121)

export function passage(progress,aspect,portrait){
  const p=clamp(progress),arc=Math.PI*p
  const distance=98*p
  const end=ease((p-.82)/.18)
  const lift=Math.sin(arc)**2
  const altitude=1.9+12*lift+1.4*Math.sin(arc*4)
  const horizon=(portrait?.49:.714)-.17*lift+(portrait?.033:-.06)*end
  const x=(portrait?.5:.692)+.13*Math.sin(arc*3)-.4*lift+(portrait?.11:.04)*end
  const y=(portrait?.263:.393)-.17*lift+.035*Math.sin(arc*4)-(portrait?.026:.078)*end
  const r=Math.min(portrait?.208:.333,(portrait?.355:.24)*aspect)*(1+.64*lift-.46*end)
  return {
    eye:[channel(distance),altitude,-distance],
    disc:[x,y,r],horizon,
    amber:.16+.71*ease((p-.56)/.44),
    phase:p
  }
}

export function grainTable(){
  const bytes=new Uint8Array(256*256)
  let s=4793
  for(let i=0;i<bytes.length;i++){
    s^=s<<13;s^=s>>>17;s^=s<<5
    bytes[i]=s>>>24
  }
  return bytes
}

export function shoreline(segments=232){
  const field=grainTable()
  function noise(x,z){
    const a=Math.floor(x),b=Math.floor(z)
    const u=ease(x-a),v=ease(z-b)
    const i=a&255,j=(a+1)&255,k=(b&255)*256,l=((b+1)&255)*256
    return mix(mix(field[k+i],field[k+j],u),mix(field[l+i],field[l+j],u),v)/255
  }
  function crags(x,z){
    let value=0,gain=.58,weight=1
    for(let i=0;i<7;i++){
      const fold=1-Math.abs(noise(x,z)*2-1)
      value+=fold*fold*gain*weight
      weight=clamp(fold*fold*2.1)
      gain*=.51
      const a=1.74*x+1.18*z
      z=1.74*z-1.18*x;x=a
    }
    return value
  }
  const row=segments+1
  const points=new Float32Array(row*row*3)
  const index=new Uint16Array(segments*segments*6)
  let cursor=0
  for(let j=0;j<=segments;j++){
    const d=212*j/segments,bend=channel(d)
    for(let i=0;i<=segments;i++){
      const k=j*row+i,s=i/segments*2-1
      const x=s*(47+94*s*s)
      const side=Math.abs(x-bend)
      const shore=7+5*noise(x*.08,d*.11)
      const foothills=ease((side-shore+2)/23)
      const ridge=crags(x*.054+19,d*.052)
      const snow=crags(x*.029-3,d*.031)
      const high=8+ridge*19+snow*12
      const wall=ease((d-119)/60)
      const y=high*(.62+.48*noise(x*.033,d*.02))*Math.max(.76*foothills,.49*wall)-2.55
      points.set([x,y,-d],k*3)
      if(i<segments&&j<segments){
        index.set([k,k+1,k+row,k+row,k+1,k+row+1],cursor)
        cursor+=6
      }
    }
  }
  return {points,index}
}
