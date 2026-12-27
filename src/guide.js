// The guide has its own clock, independent of the scroll position. A closed
// cubic path gives the same position and tangent on either side of the loop.
const waypoints=[
  [.42,.079,.79],[.63,.238,1.09],[.85,.179,.76],[.788,.43,.92],
  [.51,.61,1.04],[.24,.36,.69],[.105,.578,.87],[.38,.85,1.21],
  [.71,.75,.65],[.898,.88,.99],[.811,.582,.82],[.58,.412,1.09],
  [.33,.535,.89],[.135,.259,.7],[.218,.153,.93]
]
export function flightPath(seconds,portrait=false){
  const t=seconds*.397+.117*Math.sin(seconds*1.31)
  const i=Math.floor(t),u=t-i,n=waypoints.length
  const axis=k=>{
    const [a,b,c,d]=[-1,0,1,2].map(j=>waypoints[(i+j+n)%n][k])
    return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
  }
  return {
    x:axis(0)+.021*Math.sin(seconds*2.09),
    y:axis(1)+(portrait?.023:0)+.016*Math.sin(3*seconds)+.008*Math.sin(1.54*seconds),
    scale:axis(2)+.06*Math.sin(seconds*2.27)
  }
}

export function butterfly(root){
  const guide=root.querySelector('.blue-guide')
  const canvas=guide.querySelector('canvas')
  let model,bank=0,lastX,checked=-1,behind=false,near=1
  function fold(){
    model?.dispose()
    model=null
    guide.classList.remove('wings')
  }
  canvas.addEventListener('webglcontextlost',fold)
  async function open(){
    try{
      const {portrait}=await import('./luna.js')
      model=portrait(canvas,'#8edcff',false,true)
    }catch{fold()}
  }
  // Holding open sky attracts the guide. Damping, rather than snapping
  // to the finger, lets it glide back to its own path on release.
  let drawX,drawY,lastT=0
  function draw(t,width,height,tilt,target){
    const path=flightPath(t,width<=height)
    const dt=t-lastT
    lastT=t
    const follow=1-Math.exp(-dt*(target?3.6:5.1))
    const reach=(a,b,v)=>Math.max(a,Math.min(b,v))
    const u=target?reach(.08,.92,target.x/width+.04*Math.sin(t*4)):path.x
    const v=target?reach(.085,.92,(target.y-48)/height+.021*Math.sin(t*6)):path.y
    drawX=drawX===undefined?u:drawX+(u-drawX)*follow
    drawY=drawY===undefined?v:drawY+(v-drawY)*follow
    const x=drawX*width,y=drawY*height
    if(t-checked>.13){
      checked=t
      const el=document.elementFromPoint?.(x,y)
      behind=!!el?.closest('a,button,header,h1,h2,p,small,.result,#flower,.links,.actions')
      guide.classList.toggle('behind',behind)
    }
    const direction=Math.tanh((x-(lastX??x))*180/width)
    bank+=(direction-bank)*.19
    lastX=x
    near+=((behind?.63:1)-near)*.2
    const angle=bank*38+10*Math.sin(t*1.8)-tilt*11
    guide.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+angle+'deg) scale('+path.scale*near+')'
    guide.classList.add('flying')
    if(model){
      try{
        model.frame(t*2.27+.24*Math.sin(t*3.),bank,.49*Math.cos(t*2.2),Math.abs(bank))
        guide.classList.add('wings')
      }catch{fold()}
    }
  }
  return {open,draw}
}
