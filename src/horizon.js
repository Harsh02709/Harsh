import {clamp,rng} from './worlds.js'

// Local coordinates in the valley. Camera looks down the -Z axis, water is Y=0.
// The same height function anchors vegetation, ice and the visible mesh.
export function relief(seed,site){
  const rand=rng(seed^0x183c6)
  const noise=new Float32Array(256*256)
  for(let i=0;i<noise.length;i++)noise[i]=rand()
  function at(x,z){
    let a=Math.floor(x),b=Math.floor(z)
    x-=a;z-=b;x*=x*(3-2*x);z*=z*(3-2*z)
    const i=a&255,j=(a+1)&255,k=(b&255)<<8,l=((b+1)&255)<<8
    return (noise[i+k]*(1-x)+noise[j+k]*x)*(1-z)+(noise[i+l]*(1-x)+noise[j+l]*x)*z
  }
  const ridge=(x,z)=>{
    let gain=1,weight=1,y=0
    for(let octave=0;octave<7;octave++){
      const n=1-Math.abs(2*at(x,z)-1)
      const v=n*n*weight
      y+=v*gain
      weight=Math.min(1,.34+v*1.75)
      gain*=.509
      const r=x*1.75+z*1.14
      z=z*1.75-x*1.14;x=r
    }
    return y
  }
  const height=(x,z)=>{
    const d=-z
    const cut=7+Math.min(48,d*.235)+at(z*.065,1)*6
    const coast=clamp((Math.abs(x)-cut)*.155,0,1)
    const far=clamp((d-64)/31,0,1)
    const mass=ridge(x*.034+23,z*.038+11)
    const peaks=.63+.62*at(x*.041,d*.03)
    const cliffs=coast*(.24+mass)*(.47+.64*peaks)*(.082*d+1.1)
    const saddle=.53+.47*clamp(Math.abs(x+.045*d)/(.31*d+1),0,1)
    const wall=far*(4+mass*(site.ice?11.7:10))*peaks
    // The lens moves from the outcrop to the waterline, then up through
    // the pass. Keep the first 25 units open in every biome.
    const channel=clamp((Math.abs(x)+Math.max(0,d-27)*.44-3)/8,0,1)
    const flank=clamp((Math.abs(x)-6-.091*d)/10,0,1)
    const basin=clamp((d-51)*.024,0,1)
    const warp=at(.026*x+1.36*peaks,.042*z+mass*.29)
    const lift=flank*(.72+.28*coast)
    const massif=Math.max(wall,cliffs)*saddle
    let y=massif
    switch(site.terrain){
      case 'ocean':
        y=(Math.max(.0,warp-.43)*mass*31+.56)*Math.max(lift,.52*basin)
        break
      case 'forest':{
        // Rounded towers and steep, jointed limestone walls.
        const pillar=clamp((warp-.34)*3.9,0,1)
        y=Math.max(lift,basin*.86)*(pillar**.55*(6+11*peaks)+mass*2.43)
        break
      }
      case 'lava':case 'basalt':{
        const x0=site.terrain==='lava'?-23:34
        const vent=clamp(1-Math.abs(Math.hypot(x-x0,d-91)-7)/39,0,1)
        const strata=Math.floor(warp*8)*.83+mass*1.8
        y=vent**1.46*(22+mass*3.7)+Math.max(.51*basin,lift)*strata
        break
      }
      case 'halo':
        y=(.94+3.1*mass+6*warp)*Math.max(lift*.85,.68*basin)
        break
      case 'mare':{
        const scar=Math.hypot(x-7,d-63)/34
        y=2.1+massif*.32+mass*.71+2.8*Math.exp(-(((scar-1)*11)**2))-1.2*clamp(1-scar,0,1)
        break
      }
      case 'salt':case 'dunes':case 'tundra':{
        const swale=.5+.5*Math.sin(x*.097+z*.253+4*at(.036*x,.032*z))
        const sand=site.terrain==='salt'?.14:1
        y=1.57+swale**1.72*(1.1+warp*4.5)*sand+(.52*mass+.38*massif)*Math.max(basin,lift)
        break
      }
      case 'opal':
        y=(mass**2.5*7+8*warp)*Math.max(lift,.78*basin)
        break
      case 'ice':
        y=(2+6*Math.floor(3*warp)*.42+4*mass)*Math.max(lift,basin)+massif*.24
        break
      default:
        y=massif*.83+Math.max(lift,basin)*mass*2.
    }
    return y*channel-1.45
  }
  return height
}

export function framing(w,h,lens,mode){
  const aspect=w/h,phone=aspect<.85
  const fov=2*Math.atan(Math.tan((phone?29:24)*Math.PI/180)/lens.zoom)
  const pitch=(phone?.106:.084)+lens.y*.86+(lens.rise??Number(mode===2))*.115
  const yaw=lens.x*(phone?1.14:1.61)
  const near=lens.travel??Number(mode!==0),rise=lens.rise??Number(mode===2)
  const altitude=4.5-3.38*near+10.4*rise
  const z=-12*near-11*rise
  return {aspect,fov,pitch,yaw,altitude,z}
}
