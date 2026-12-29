// Background lights live behind the visible worlds. Sky coordinates follow
// the camera in flight and a smaller handheld drift when the player is in orbit.
export function backlight(c,style,x,y,r,time){
  if(!style||style==='vista')return
  const total=style==='eclipse',shift=Math.sin(time*.27)
  c.save()
  c.translate(x,y);c.scale(r,r)
  const glow=c.createRadialGradient(0,0,.7,0,0,6)
  const stops=total?['#fff9d9','#ffac59','#fa471e96','#ff431825','#c0201000']:
                    ['#ffffff','#cef2ff','#4ca7ffba','#1d6cff38','#4090ff00']
  ;[0,.06,.09,.29,1].forEach((s,i)=>glow.addColorStop(s,stops[i]))
  c.globalCompositeOperation='lighter'
  c.fillStyle=glow;c.fillRect(-6,-6,12,12)
  const flare=c.createLinearGradient(-6,0,6,0)
  flare.addColorStop(0,'#fff0');flare.addColorStop(.5,total?'#ffe497ad':'#ebfcffcc');flare.addColorStop(1,'#fff0')
  c.fillStyle=flare;c.fillRect(-6,-.014,12,.028)
  if(total){
    c.globalCompositeOperation='source-over'
    c.fillStyle='#0c070d'
    c.beginPath();c.arc(.098*shift,-.028,1,0,Math.PI*2);c.fill()
  }else{
    c.rotate(.25);c.fillRect(-4,-.018,8,.036)
  }
  c.restore()
}

// The CPU projector already filled the alpha mask. Keep the sky transparent.
export function shadeDisc(canvas,style,drift){
  if(!style||style==='vista')return
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
  const eclipse=style==='eclipse'
  c.save()
  c.globalCompositeOperation='source-atop'
  const g=eclipse?c.createRadialGradient(w*(.44+.23*Math.sin(307*drift)),.44*h,0,.5*w,.5*h,.49*w):c.createLinearGradient(0,h,w*.8,0)
  g.addColorStop(0,eclipse?'#0f0612ba':'#03082c78')
  g.addColorStop(.65,eclipse?'#56131a61':'#508bff48')
  g.addColorStop(1,eclipse?'#ff692f73':'#b8eeff88')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.restore()
}
