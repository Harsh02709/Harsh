import {rng,clamp} from './worlds.js'

// Coordinates are in metres. Keep the same terrain on a return visit or
// quality change. Fine rock grain lives in the material, not the height grid.
function rock(x,y,seed){
  const ix=Math.floor(x),iy=Math.floor(y)
  let a=x-ix,b=y-iy
  a*=a*(3-2*a);b*=b*(3-2*b)
  function sample(i,j){
    const k=Math.imul(i,1597334677)^Math.imul(j,3812015801)^seed
    const h=Math.imul(k^(k>>>16),2246822519)
    return (h^(h>>>13))/2147483648
  }
  return (sample(ix,iy)*(1-a)+sample(ix+1,iy)*a)*(1-b)+(sample(ix,iy+1)*(1-a)+sample(ix+1,iy+1)*a)*b
}

export function makeBasin(seed,eclipse){
  const random=rng(seed^0xc4a7)
  const craters=Array.from({length:20},()=>[random()*36-16,4+random()*22,.45+random()**2*3.2])
  craters.push([1.4,6.3,1.46],[-2.8,4.9,1.1],[4.7,13,2.7])
  function height(x,d){
    const r=rock(x*.135,d*.16,seed)
    const grain=rock(x*1.44,d*1.8,seed)*.06+rock(x*4.18,d*4.39,seed)*.022
    const cut=rock(x*.49+r*.75,d*.39,seed)*.32+grain
    const range=clamp((d-20)*.084,0,1)
    const ridge=range*(1-Math.abs(r))*(1-Math.abs(cut)*1.48)
    if(eclipse){
      // A deep, open channel between sharply folded basalt shores.
      const shore=clamp((Math.abs(x-d*.14)-d*.43+1.45*r)*.68,0,1)
      return -1.26+shore*(1.32+cut+.6*r)+ridge*8.7+range*(2+4*cut)
    }
    let ground=.39*r+cut*.67+ridge*4.5+range*(1.27+1.1*r)
    if(d<32)for(const [a,b,radius] of craters){
      const dx=x-a,dz=d-b
      if(Math.abs(dx)>radius*1.5||Math.abs(dz)>radius*1.5)continue
      const t=Math.sqrt(dx*dx+dz*dz)/radius
      ground+=radius*(.136*Math.exp(-37*(t-1)**2)-.186*Math.max(0,1-t*t))
    }
    return ground
  }
  return height
}

export function terrainData(seed,eclipse,compact){
  const height=makeBasin(seed,eclipse)
  // Perspective distribution concentrates triangles near the camera.
  const nx=compact?108:212,nz=compact?108:174,total=(nx+1)*(nz+1)
  const positions=new Float32Array(total*3),baked=new Float32Array(total)
  const indices=new Uint16Array(nx*nz*6)
  let idx=0
  for(let row=0;row<=nz;row++){
    const d=1+58*(row/nz)**2
    for(let col=0;col<=nx;col++){
      const u=col/nx*2-1,x=u*(.41+.59*u*u)*(d*1.82+1.6)
      const p=row*(nx+1)+col,h=height(x,d)
      positions[p*3]=x;positions[p*3+1]=h;positions[p*3+2]=-d
      if(row<nz&&col<nx){
        const next=p+nx+1
        indices[idx++]=p;indices[idx++]=p+1;indices[idx++]=next
        indices[idx++]=p+1;indices[idx++]=next+1;indices[idx++]=next
      }
    }
  }
  // Bake contact shadows from a grazing key light. Sample the actual mesh,
  // so a lower-resolution device never pays to trace a second heightfield.
  for(let row=0;row<=nz;row++)for(let col=0;col<=nx;col++){
    const p=row*(nx+1)+col
    let shade=0
    for(let step=1;step<=16&&col+step<=nx;step*=2){
      const q=p+step+Math.min(nz-row,step>>1)*(nx+1)
      const dx=positions[q*3]-positions[p*3],dz=positions[q*3+2]-positions[p*3+2]
      shade=Math.max(shade,(positions[q*3+1]-positions[p*3+1])/Math.sqrt(dx*dx+dz*dz))
    }
    baked[p]=1-.91*clamp((shade-.16)*3.2,0,1)
  }
  return {positions,indices,baked,height}
}

// Same ephemeris drives sky, ground and character. At maximum coverage the
// occluder is slightly wider than the sun, leaving the outer corona visible.
export function phaseAt(seconds,eclipse){
  if(!eclipse)return {offset:0,sun:1,rise:1-Math.exp(-.47*seconds)}
  const offset=.32*Math.sin(seconds*.255-.52)
  return {offset,sun:.16+.84*clamp((Math.abs(offset)-.037)*3.54,0,1),rise:1}
}
