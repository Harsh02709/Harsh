// Bake the engraved dial once. Run from the root with @napi-rs/canvas
// installed, as for tools/vista.mjs. The app needs no canvas dependency.
import {createRequire} from 'node:module'
import {writeFileSync} from 'node:fs'
const {createCanvas,GlobalFonts,Path2D}=createRequire(import.meta.url)('@napi-rs/canvas')
GlobalFonts.registerFromPath('public/type/buenard.woff2','Dial')
const sheet=createCanvas(1100,1430),c=sheet.getContext('2d')
const pi=Math.PI,tau=pi*2
let seed=6027
const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
c.translate(550,880)
const around=(count,f)=>{
  for(let i=0;i<count;i++){
    c.save()
    c.rotate(i*tau/count)
    f(i)
    c.restore()
  }
}
function disc(x,y,r,color,stroke,width=1){
  c.beginPath();c.arc(x,y,r,0,tau)
  if(color){c.fillStyle=color;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function path(d,color,width=0){
  if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke(new Path2D(d))}
  else{c.fillStyle=color;c.fill(new Path2D(d))}
}
function shade(g,list){
  list.forEach((color,i)=>g.addColorStop(i/(list.length-1),color))
  return g
}
const linear=(x,y,w,h,list)=>shade(c.createLinearGradient(x,y,w,h),list)
const glow=(x,y,r,list)=>shade(c.createRadialGradient(x,y,0,x,y,r),list)
const ring=(r,col,w=1)=>disc(0,0,r,null,col,w)
const metal=['#516174','#feffff','#d3deee','#3f4e5c','#0a0f16','#6a7680','#fffbee','#b19978','#27303a','#fcffff','#727a89']
const brass=['#64442c','#ffdda4','#fff5d8','#ba8c58','#5f3a21','#c69457','#fff5c5','#744a2b']
const silver=linear(-388,-341,368,413,metal)
const gold=linear(-347,-387,280,414,brass)
const frost='#f5f7f3'
const ink='#050a12'
const glyphs='0123456789*:.+~/=-*'
function flecks(n,r,w,colors,size=3,glyph=false){
  for(let i=0;i<n;i++){
    const a=rand()*tau,b=r+(rand()+rand()-1)*w
    const x=Math.cos(a)*b,y=Math.sin(a)*b,s=.45+rand()**4*size
    c.fillStyle=colors[i%colors.length]
    if(glyph&&i%7===0){
      c.font=(6+rand()*6)+'px monospace'
      c.fillText(glyphs[Math.floor(rand()*glyphs.length)],x,y)
    }else c.fillRect(x,y,s,s)
  }
}
function shine(x,y,r,color){
  disc(x,y,r,glow(x,y,r,['#ffffff',color+'88',color+'26',color+'00']))
  c.save();c.translate(x,y)
  path('M-61 0Q-3 -2 0 -36Q2 -2 61 0Q1 2 0 35Q-2 2 -61 0','#fffff6')
  c.restore()
}
// Pocket bow, knurled winding crown and two shoulder screws.
c.save();c.translate(0,-716)
for(const [r,w,col] of [[118,28,'#111722'],[119,24,silver],[118,14,linear(119,0,-119,6,metal)],[128,2,frost],[109,2,gold]])ring(r,col,w)
flecks(950,119,14,['#ffffff88','#28304099','#030712aa'])
c.restore()
function lathe(y,w,h,tone=metal){
  c.fillStyle=linear(-w/2,0,w/2,0,tone)
  c.beginPath();c.roundRect(-w/2,y,w,h,h*.44);c.fill();c.strokeStyle='#050c15';c.lineWidth=1.2;c.stroke()
}
lathe(-642,68,132)
lathe(-654,96,14,brass)
for(let i=0;i<76;i++){
  const w=110+37*Math.sin(i*pi/76)
  c.fillStyle=linear(-w/2,0,w/2,0,metal)
  c.fillRect(-w/2,-638+i,w,1.5)
}
for(let i=-18;i<=18;i++){
  const x=i*3
  path('M'+x+' -638 Q'+x*1.51+' -604 '+x+' -562',i%2?'#000a':'#ffffff96',2)
}
lathe(-568,112,13,brass);lathe(-554,85,20);lathe(-538,123,26);lathe(-518,172,20,brass)
// Fluted rim with alternating silver bevels, shadow cuts and inlaid wire.
disc(0,0,514,ink)
for(const [r,w,material] of [[512,7,silver],[505,10,'#232935'],[497,10,gold],[485,25,silver],[471,6,'#050710'],[466,7,gold],[455,16,'#15202c'],[447,5,silver],[441,5,'#f2eee1'],[436,7,'#030810']])ring(r,material,w)
around(360,i=>{
  c.fillStyle=i%5?'#0a162596':'#ffffffc9';c.fillRect(-1.7,-509,3.3,10)
  c.fillStyle='#fff9';c.fillRect(-1.1,-489,2.2,10)
  disc(0,-456,2.6,linear(0,-459,0,-453,['#ffffff','#373c49']))
})
const ice=['#f4faff9d','#c7e2ffbc','#2d395792','#feefcc82','#ffffff33']
flecks(15000,487,36,ice,3.6,true)
flecks(4500,444,10,ice,3,true)
disc(0,0,432,glow(-135,-185,715,['#344252','#101829','#04080e','#141b27']))
// Etched sunburst under an enamel chapter ring.
around(720,i=>{
  c.fillStyle=i%2?'#d1dfef17':'#0007'
  c.fillRect(-.8,-431,1.6,105)
})
for(const r of [425,398,391,330,323,319,308])ring(r,r===319?gold:silver,r===319?4:1.6)
around(120,i=>{
  const major=i%10===0
  c.fillStyle=major?'#ffdea5':frost
  c.fillRect(major?-3:-1,-425,major?6:2,major?27:i%2?9:16)
  if(major){disc(0,-314,7,ink,gold,2);disc(-1,-315,2.6,'#dbf6ff')}
})
const hours='XII I II III IV V VI VII VIII IX X XI'.split(' ')
around(12,i=>{
  c.textAlign='center';c.textBaseline='middle'
  c.font='500 59px Dial,serif'
  c.fillStyle='#000b';c.fillText(hours[i],1,-356)
  c.fillStyle=linear(0,-390,0,-335,['#bdc9db','#fffdf1','#e1d2b7'])
  c.fillText(hours[i],0,-360)
})
flecks(2400,413,23,ice,2,true)
disc(0,0,304,glow(-42,-155,417,['#1e3651','#0a1120','#040710']))
for(let i=0;i<1700;i++){
  const a=rand()*tau,r=303*Math.sqrt(rand())
  disc(Math.sin(a)*r,Math.cos(a)*r,.27+rand()**9*2.75,ice[i%5])
}
function star(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s)
  path('M-10 0Q0 -1 0 -16Q1 0 10 0Q0 1 0 16Q-1 0 -10 0','#fff3d2');c.restore()
}
for(const [x,y] of [[-122,-174],[-80,-223],[86,-146],[123,-201],[17,-71],[-160,-100],[185,-85]])star(x,y,rand()+.5)
// A moon aperture above the central pinion.
c.save();c.translate(0,-168)
for(const [r,w,col] of [[101,1,gold],[92,2,silver],[87,1,gold]])ring(r,col,w)
around(48,i=>{c.fillStyle='#e5cda1';c.fillRect(-1,-100,2,i%6?4:9)})
disc(0,0,64,glow(-35,-27,110,['#fffdf1','#efcc89','#a56737']))
for(let i=0;i<950;i++){
  const a=rand()*tau,r=61*Math.sqrt(rand())
  disc(Math.sin(a)*r,Math.cos(a)*r,rand()**3*5,'#68412024')
}
disc(25,-18,61,glow(8,-5,90,['#141c2b','#1f3448']))
star(25,-24,1.4);star(58,-43,.5);star(52,6,.64)
c.restore()
// Cut a window for the running train and fit an engraved bridge.
path('M-292 -22 Q-175 -117 -101 -12 Q0 64 101 -12 Q176 -117 292 -22 A293 293 0 0 1 -292 -22Z','#03060c')
function train(x,y,r,teeth,n){
  c.save();c.translate(x,y)
  const tone=linear(-r,-r,r,r,n%2?metal:brass)
  disc(0,0,r,'#060b11',tone,r*.085)
  around(teeth,()=>{c.fillStyle=tone;c.fillRect(-r*1.48/teeth,-1.116*r,r*2.96/teeth,r*.143)})
  ring(r*.89,tone,2)
  around(7,()=>{path('M-7 0Q-13 -'+r*.63+' -4 -'+r*.95+'L8 -'+r*.93+'Q-1 -'+r*.58+' 10 0Z',tone)})
  disc(0,0,r*.26,tone,ink,2)
  disc(0,0,r*.13,ink,tone,3)
  disc(-1,-1,r*.07,'#ae8461')
  c.restore()
}
for(const [i,values] of [[-197,32,82,32],[-105,135,51,23],[205,35,75,32],[124,124,43,20],[38,77,62,27],[-40,39,27,14],[-206,142,26,13],[192,148,31,14]].entries())train(...values,i)
for(const sign of [-1,1]){
  c.save();c.scale(sign,1)
  const bridge='M83 245Q98 147 182 141Q239 132 259 50Q276 1 303 -2'
  path(bridge,ink,25);path(bridge,silver,19);path(bridge,'#081321',9);path(bridge,gold,3)
  disc(182,141,19,silver,ink,4);disc(182,141,9,ink,gold,3)
  c.restore()
}
disc(0,166,111,'#04060e',gold,6)
disc(0,166,103,null,silver,2)
flecks(1250,308,13,ice,2,true)
shine(-349,-333,126,'#aad9ff');shine(399,263,58,'#ffce8f')
writeFileSync('public/folio/escapement.webp',sheet.toBuffer('image/webp',78))
