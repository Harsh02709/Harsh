// Smooth in both directions, including when the visitor follows an anchor.
// Keep the first arc on the moon and the last one above the contact details.
export function flightPath(p,portrait,t){
  const theta=2*Math.PI*p
  const start=Math.max(0,1-p*9)**2,end=Math.max(0,1-(1-p)*9)**2
  const mid=1-start-end
  const drift=Math.sin(t*1.29+theta*4)
  const x=start*(portrait?.41:.633)+mid*(.5+.37*Math.cos(3.5*theta-.66))+end*(portrait?.68:.7)
  const y=start*(portrait?.245:.36)+mid*(.43+.18*Math.sin(2.5*theta+.2))+end*(portrait?.33:.417)
  return {
    x:x+.042*drift,
    y:y+.028*Math.sin(2.26*t+theta*5)+.012*Math.cos(theta*9+t),
    scale:.8+mid*.13*Math.cos(theta*7)+.055*drift
  }
}

export function butterfly(root){
  const guide=root.querySelector('.blue-guide')
  const canvas=guide.querySelector('canvas')
  let model,boxes=[],last,bank=0
  function measure(){
    boxes=[...root.querySelectorAll('h1,h2,p,.links,.actions,small,#work a,button,.result, #flower')].map(el=>{
      const {left,right,top,bottom}=el.getBoundingClientRect()
      return {left,right,top:top+scrollY,bottom:bottom+scrollY}
    })
  }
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
  function draw(p,width,height,scroll,t,live){
    const path=flightPath(p,width<=height||width<=760&&height>540,t)
    const x=path.x*width,y=path.y*height
    const behind=boxes.some(b=>x>b.left-16&&x<b.right+16&&y+scroll>b.top-16&&y+scroll<b.bottom+16)
    bank=.76*bank+.24*Math.tanh((x-(last??x))*.16)
    last=x
    const size=path.scale*(behind?.65:1)
    guide.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+(bank*24+10*Math.sin(t*1.8))+'deg) scale('+size+')'
    guide.classList.toggle('beyond',!live&&scroll>height*.78)
    guide.classList.toggle('behind',behind&&(live||scroll>height*.78))
    if(model){
      try{
        model.frame(t*1.71,bank,.4*Math.cos(2*t),Math.abs(bank))
        guide.classList.add('wings')
      }catch{fold()}
    }
  }
  return {measure,open,draw}
}
