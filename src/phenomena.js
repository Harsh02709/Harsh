import {clamp,rng} from './worlds.js'

// Each station has a repeating schedule. Advancing time for a sighting only
// shifts that observer's clock. Vacuum worlds have no storms or auroras.
export function skyCycle(world,site){
  const list=['Comet','Meteor shower']
  if(site.plate!=='tides')list.push('Eclipse')
  if(site.weather!=='Vacuum'&&world.kind!=='lunar')list.push('Aurora','Lightning')
  const first=world.id===2?'Aurora':list.includes(site.event)?site.event:list[world.seed%list.length]
  return [first,...list.filter(k=>k!==first)]
}
export function logEvent(log,id,event,now){
  const key=id+'/'+event
  if(log&&typeof log==='object'&&!Array.isArray(log)){
    if(Number.isFinite(log[key]))return log
    return {...log,[key]:now}
  }
  return {[key]:now}
}

function glow(c,x,y,r,hue,amount){
  const light=c.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,hue);light.addColorStop(1,'#00000000')
  c.globalAlpha=amount;c.fillStyle=light;c.fillRect(x-r,y-r,r*2,r*2)
}
export function paintSky(c,w,h,event,seconds,seed,still){
  const time=still?9:seconds,random=rng(seed)
  const x0=w*(.56+.19*random()),y0=h*(.2+.075*random())
  const size=Math.min(w,h),power=still?1:clamp(Math.min(seconds,22-seconds)*1.25,0,1)
  if(!power)return
  c.save()
  c.globalCompositeOperation='screen'
  if(event==='Aurora'){
    for(let band=0;band<2;band++){
      for(let i=0;i<132;i++){
        const u=i/132,x=w*u,t=time*.21+band*2+random()*.036
        const top=h*(.16+.038*band+.055*Math.cos(7*u+t)+.018*Math.sin(17*u-t)+.007*Math.sin(42*u+t))
        const length=h*(.13+.075*Math.sin(8*u-t*.4)+random()*.032)
        const g=c.createLinearGradient(x,top-length,x,top)
        g.addColorStop(0,'#623eac00');g.addColorStop(.46,'#4864c652');g.addColorStop(.86,band?'#61e4f699':'#69f4bcdf');g.addColorStop(1,'#2db78400')
        c.fillStyle=g;c.globalAlpha=power*(.08+.12*random())*Math.sin(Math.PI*u)
        c.fillRect(x,top-length,w/56,length)
      }
    }
  }else if(event==='Meteor shower'){
    for(let j=0;j<14;j++){
      const age=still?.44+random()*.12:(time*.27+random())%1
      const x=w*(random()-.2*age),y=h*(random()*.19+age*.19),tail=size*(.04+.09*random())
      c.globalAlpha=power*Math.sin(age*Math.PI)**9
      const g=c.createLinearGradient(x,y,x+tail,y-tail*.62)
      g.addColorStop(0,'#fffbe3');g.addColorStop(1,'#85abff00')
      c.strokeStyle=g;c.lineWidth=1+random();c.beginPath();c.moveTo(x,y);c.lineTo(x+tail,y-tail*.62);c.stroke()
    }
  }else if(event==='Comet'){
    const x=x0-w*.24*(time/22),y=y0-size*.043*Math.sin(time*.12)
    const len=size*.38
    for(let j=0;j<45;j++){
      const a=random(),g=c.createLinearGradient(x,y,x+len,y-len*.4)
      g.addColorStop(0,j%3?'#b9e2ff':'#ffeece');g.addColorStop(1,'#a5bfff00')
      c.globalAlpha=power*(.035+a*.018);c.strokeStyle=g;c.lineWidth=1+a*2
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+len*.4,y-len*(.18+.04*a),x+len,y-len*(.22+.29*a));c.stroke()
    }
    glow(c,x,y,size*.056,'#7eafff',power*.67);glow(c,x,y,size*.011,'#fff',power)
  }else if(event==='Eclipse'){
    const r=size*.041
    c.globalCompositeOperation='source-over'
    c.fillStyle='#071024';c.globalAlpha=.43*power;c.fillRect(0,0,w,h)
    c.globalCompositeOperation='screen'
    glow(c,x0,y0,r*4,'#e6a760',power*.82)
    glow(c,x0,y0,r*1.4,'#fff',power)
    c.globalAlpha=power;c.fillStyle='#fff6cc';c.beginPath();c.arc(x0,y0,r,0,Math.PI*2);c.fill()
    c.globalCompositeOperation='source-over'
    c.fillStyle='#080e19';c.beginPath();c.arc(x0+r*(time-11)*.136,y0-r*.05,r*1.016,0,Math.PI*2);c.fill()
  }else{
    const intensity=power*(still?.76:Math.exp(-(((time+1.25)%5-2.5)**2)/.14))
    const x=x0+size*.079*Math.sin(Math.floor((time+1.25)/5)*9)
    glow(c,x,y0,size*.18,'#adbbff',intensity*.59)
    c.globalAlpha=intensity*.83;c.strokeStyle='#cee3ff'
    let u=x,v=y0-size*.093
    c.beginPath();c.moveTo(u,v)
    for(let i=0;i<19;i++){
      u+=size*.038*(random()-.46);v+=size*.009
      c.lineTo(u,v)
      if(i%6===2){c.lineTo(u-size*.019,v+size*.014);c.lineTo(u-size*.028,v+size*.031);c.moveTo(u,v)}
    }
    c.stroke()
  }
  c.restore()
}
