// Render the fixed camera once on non-WebGL devices. Cast the same orthographic
// rays as the moving scene, sampling the day, night, cloud and ring sources.
const clip=v=>Math.min(1,Math.max(0,v))
async function pixels(base,name,w,h){
  const img=await createImageBitmap(await (await fetch(new URL('./maps/'+name,base))).blob())
  const ctx=new OffscreenCanvas(w,h).getContext('2d')
  ctx.drawImage(img,0,0,w,h);img.close()
  return ctx.getImageData(0,0,w,h).data
}
self.onmessage=async({data:{base,size}})=>{
  const [day,cloud,port,ice]=await Promise.all(['earth.webp','clouds.webp','nightmap.webp','rings.png'].map(
    file=>pixels(base,file,2048,file==='rings.png'?1:1024)))
  const w=5*size,h=3*size,canvas=new OffscreenCanvas(w,h)
  const ctx=canvas.getContext('2d'),frame=ctx.createImageData(w,h),out=frame.data
  const c=Math.cos(.43),s=Math.sin(.43)
  const ring=r=>{
    const f=(r-1.26)/1.08
    if(f<=0||f>=1)return 0
    return (.09+.87*ice[(f*2048|0)*4+3]/255)*clip((1-f)*36)*clip(f*40)*
      clip((Math.abs(f-.615)-.004)*220)*clip((Math.abs(f-.811)-.002)*350)*(.91+.085*Math.cos(371*r))
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const X=(x-w*.5)/size,Y=(h*.5-y)/size,i=(y*w+x)*4
    const a=X*c+Y*s,b=Y*c-X*s,r=Math.sqrt(a*a+b*b)
    const z=Math.sqrt(Math.max(0,1-r*r)),mu=-.43*a+.89*b+.15*z
    const halo=(.2+.8*clip(mu+.48))*Math.exp(-Math.abs(r-1)*30)
    let red=36,green=145,blue=255,alpha=.81*halo
    if(r<1){
      const u=.659+Math.atan2(a,z*.9766-b*.215)*.159155
      const v=.5-Math.asin(Math.min(1,Math.max(-1,b*.9766+z*.215)))*.31831
      const row=Math.min(1023,v*1024|0)*2048
      const k=(row+((u*2048|0)&2047))*4
      const m=(row+(((u+.075)*2048|0)&2047))*4
      const air=clip((cloud[m]-14)/202)
      const ocean=clip((day[k+2]-day[k]-2)/27)
      const shadow=-(b*.9766+z*.215)/.901
      const cover=shadow>0?ring(Math.sqrt((a-.43*shadow)**2+(b+.89*shadow)**2+(z+.15*shadow)**2)):0
      const lambert=Math.sqrt(Math.max(0,mu+.06))*clip((mu+.075)*3.4)*(1-cover*.8)
      const spec=180*ocean*Math.pow(Math.max(0,(-.43*a+.89*b+1.15*z)/1.517),83)
      const scatter=(.32*(1-z)**2+1.3*(1-z)**7)*(.4+.7*clip(mu+.6))+Math.exp(-245*(1-r))
      const night=clip((.12-mu)*3.1)*(1-air*.79)
      const lit=(1-air)*(1-.49*(cloud[m-16400]||0)/255)
      red=2+((day[k]*(.69-.51*ocean)+spec+5)*lit+air*294)*(.014+lambert)+night*port[k]*1.4+scatter*63
      green=5+((day[k+1]*.91+23+spec*.89)*lit+air*298)*(.03+lambert)+night*port[k+1]+scatter*170
      blue=13+((day[k+2]+32+48*ocean+spec*.75)*lit+air*311)*(.083+lambert)+night*port[k+2]*.77+scatter*255
      alpha=1
    }
    const rz=-b*.9766/.215
    if(r>=1||rz>z){
      const d=Math.sqrt(r*r+rz*rz)
      const opacity=ring(d)
      if(opacity){
        const dot=-.43*a+.89*b+.15*rz
        const shade=dot<0?clip((d*d-dot*dot-.9)*5):1
        const light=(.18+.91*shade)*(.8+.2*Math.abs(Math.sin(4233*a+1234*d)))
        const total=alpha*(1-opacity)+opacity,blend=opacity/total
        const warm=clip((1-a)*.46)
        red+=(light*(102+215*warm)-red)*blend
        green+=(light*(162+86*warm)-green)*blend
        blue+=(light*(255-42*warm)-blue)*blend
        alpha=total
      }
    }
    out[i]=red;out[i+1]=green;out[i+2]=blue;out[i+3]=255*alpha
  }
  ctx.putImageData(frame,0,0)
  ctx.globalCompositeOperation='lighter'
  ctx.translate(w*.5-.783*size,h*.5-.624*size)
  for(const [scale,radius] of [[1,.69],[.013,1.21]]){
    ctx.save();ctx.scale(size,size*scale)
    const glow=ctx.createRadialGradient(0,0,0,0,0,radius)
    for(const [pos,color] of [[0,'#ffffff'],[.036,'#fff9e6'],[.09,'#ffd491'],[.19,'#ff883581'],[.52,'#ff73251e'],[1,'#ef4b0600']])glow.addColorStop(pos,color)
    ctx.fillStyle=glow;ctx.fillRect(-radius,-radius,radius*2,radius*2);ctx.restore()
  }
  const map=canvas.transferToImageBitmap()
  self.postMessage(map,[map])
}
