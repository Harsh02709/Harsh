import {clamp,rng} from './worlds.js'

// Project the panorama onto the sky around an imagined circular throat.
// Units are fractions of the aperture radius. Rays approaching the limb
// wind farther around the sky before escaping to the observer.
const tau=2*Math.PI
export function lensUV(x,y){
  const r=Math.hypot(x,y), gap=Math.abs(r-1)
  const a=Math.atan2(y,x)
  const bend=-.29*Math.log(.012+gap/(r+1))
  const angle=a+bend
  const v=.5+.34*Math.sin(angle)*Math.sin(1.87*bend+.38)+.07*Math.cos(3*a+bend)
  return [(1.51+(a+1.75*bend)/tau)%1,v]
}

// Inverse distance gives the defocused foreground the fastest apparent
// motion. Near-plane clipping keeps every endpoint finite.
export function projectTrail(seedAngle,z,spin,k){
  const focus=1/Math.max(.065,z)
  const a=seedAngle+spin+.58*z+.14*z*z
  const d=(.76+.255*focus)*k
  return [d*Math.cos(a),d*Math.sin(a)]
}

export function streams(seed,count){
  const random=rng(seed)
  return Array.from({length:count},()=>{
    const a=random()*tau
    return {angle:a+.095*Math.sin(a*11),z:random(),length:.015+.135*random()**3,
      speed:.73+.55*random(),radius:.97+.66*random()**2,weight:.14+random()**3*1.1}
  })
}

// Cache the expensive lens instead of sampling the entire sky every frame.
// This remains usable without WebGL. The square texture reaches 3.4 radii.
export function makeLens(panorama,size){
  const sheet=document.createElement('canvas')
  sheet.width=2048;sheet.height=1024
  const c=sheet.getContext('2d')
  c.drawImage(panorama,0,0,2048,1024)
  const sky=c.getImageData(0,0,2048,1024).data
  sheet.width=sheet.height=size
  const data=c.createImageData(size,size),out=data.data
  const r=rng(1038),step=6.8/size
  for(let i=0;i<size;i++)for(let j=0;j<size;j++){
    const x=(j+.5)*step-3.4,y=(i+.5)*step-3.4
    const d=Math.sqrt(x*x+y*y)
    if(d>3.4||d<.64)continue
    const [u,v]=lensUV(x,y),index=4*((v*1024|0)*2048+(u*2048|0))
    const gap=Math.abs(d-1),a=Math.atan2(y,x)
    const film=clamp((d-.64)*2.78,0,1)*clamp((3.4-d)*.78,0,1)
    const warm=.5+.48*Math.sin(a+.46)
    const accretion=(.5+sky[index+1]/70)*(.84+r()*.34)
    const glow=(.4+.6*Math.cos(2*a-.5)**2)*accretion
    const filament=.6+.4*Math.sin(7*Math.log(.005+gap)+3*a+1.7*Math.sin(4*a))
    const rim=1/(1+9200*gap*gap)
    const halo=(.14+.45*filament)/(1+gap*gap*46)
    const light=glow*halo+rim*1.4
    const gain=.8+1.45/(1+4*gap)
    const idx=4*(i*size+j)
    out[idx]=sky[index]*gain+light*(94+201*warm)
    out[idx+1]=sky[index+1]*gain+light*(197-23*warm)
    out[idx+2]=sky[index+2]*gain+light*(315-211*warm)
    out[idx+3]=film*255
  }
  c.putImageData(data,0,0)
  return sheet
}

// A streamline winds around a gently bending axis. Lens distance and tube
// radius share units so the same projection works in portrait and landscape.
export function vein(angle,z,travel,phase,radius){
  const wave=phase+z*2.19-travel*3.21
  const a=angle+travel*1.04+.66*z+.17*Math.sin(wave)
  const r=radius*(1+.074*Math.cos(wave+3*a))
  const x=r*Math.cos(a)+.116*Math.sin(1.4*z+travel*5)
  const y=r*Math.sin(a)+.099*Math.sin(1.18*z-travel*4)
  const perspective=1/Math.max(.14,z)
  return [x*perspective,y*perspective]
}

// Form trails by integrating an exposure from the near point towards the
// back of the cylinder. A second, downsampled layer scatters their light.
export function filaments(ctx,glow,radius,travel,intensity,lanes){
  if(intensity<=0)return
  const g=glow.getContext('2d')
  const size=glow.width
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,size,size)
  g.setTransform(size*.5,0,0,size*.5,size*.5,size*.5)
  g.globalCompositeOperation='lighter'
  g.lineCap='round'
  ctx.save()
  ctx.scale(radius,radius)
  const colors=['#aceaff','#3c94ff','#ffe1ae','#ff8740','#e6f2ff']
  for(let j=0;j<lanes;j++){
    const phase=j*2.39996
    const base=phase+.31*Math.sin(j*72.7)
    const tint=colors[j%colors.length]
    // Thin offshoots bunch and separate along the main strand.
    for(let strand=0;strand<5;strand++){
      const a=base+.013*strand**1.45
      const distance=.253+.04*Math.sin(j*19.79)+.009*strand
      const z0=.18+((j*.3819+strand*.027+10-travel*2.9)%1)*1.52
      const len=(.51+.34*Math.sin(7.31*j+strand*5.13))
      const path=new Path2D()
      let opacity=0
      for(let i=0;i<=24;i++){
        const z=z0+i*len/24
        const [x,y]=vein(a,z,travel,phase+.047*strand,distance)
        if(!i)path.moveTo(x,y)
        else path.lineTo(x,y)
        opacity+=Math.min(1,(z-.18)*5)*Math.max(0,1-z*.5)/25
      }
      const strength=opacity*intensity*(strand?.41:.84)
      ctx.strokeStyle=tint;ctx.globalAlpha=strength
      ctx.lineWidth=(strand?.44:1.03)/radius
      ctx.stroke(path)
      if(!strand){
        g.strokeStyle=tint;g.globalAlpha=strength*.27;g.lineWidth=.014
        g.stroke(path)
        g.globalAlpha=strength*.065;g.lineWidth=.049;g.stroke(path)
      }
    }
  }
  ctx.globalAlpha=1
  ctx.drawImage(glow,-1,-1,2,2)
  ctx.restore()
}
