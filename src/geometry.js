import {rng} from './worlds.js'

// Geometry is given in screen-space world units. A camera sees [-1.2,1.2].
// Each body has a real depth profile. Ring planes and shadows are intersected
// with that profile in the planet renderer, including in the low-power path.
export function bodies(world){
  const {form,seed,id}=world,r=rng(seed^0x2eb12)
  const tilt=(r()-.5)*.86
  const spec=(x,y,size,ax,flat=1,ring=0,rough=0,offset=0)=>({x,y,size,ax,flat,ring,rough,offset})
  if(id===5)return [spec(0,0,.546,.38,.923,2.14)]
  switch(form){
    case 'twins': {
      const side=id===16?1:r()<.5?-1:1
      const slope=.28+r()*.26
      return [spec(-.318*side,.106,.452,slope*side,.928,1.94),
        spec(.377*side,-.133,.374,-side*(.41+r()*.49),.912,2.13,0,.49)]
    }
    case 'contact':return [spec(-.348,.10,.656,tilt,.86,0,.078),spec(.448,-.141,.493,-tilt,.904,0,.082,.26)]
    case 'oblate':return [spec(0,0,1.04,tilt+.26,.59+.22*r())]
    case 'shard':return [spec(0,0,.88,tilt,.64+.29*r(),0,.194)]
    case 'polar':return [spec(0,0,.62,1.1+r()*.46,.985,1.87)]
    case 'ringed':return [spec(0,0,.57,tilt+.22,.91,2.02)]
    case 'moon':return [spec(-.122,-.043,.822,tilt),spec(.793,.53,.175+r()*.104,-tilt,.959,0,.025,.35)]
    default:return [spec(0,0,1,.16)]
  }
}
export function silhouette(body,angle,seed){
  const p=seed%19
  return 1+body.rough*(.45*Math.sin(3*angle+p)+.27*Math.cos(5*angle+p*3)+.15*Math.cos(8*angle+p)+.09*Math.sin(16*angle+p)+.04*Math.sin(33*angle+p))
}
export function walkerPath(world){
  const b=bodies(world)[0],c=Math.cos(b.ax),s=Math.sin(b.ax)
  const xy=value=>(50+value*100/2.4).toFixed(3)+'%'
  const steps=110,vertices=[]
  for(let i=0;i<steps;i++){
    const a=i*Math.PI*2/steps,r=b.size*silhouette(b,a,world.seed)
    const x=r*Math.cos(a),y=r*Math.sin(a)*b.flat
    vertices.push(xy(b.x+x*c-y*s)+' '+xy(-b.y-x*s-y*c))
  }
  return 'polygon('+vertices.join(',')+')'
}

