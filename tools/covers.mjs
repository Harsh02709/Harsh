// Project artwork. Render the actual binary system and terrain field used
// in Hollow, plus a title illustration for the horror game.
import {createRequire} from 'node:module'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {worlds,rng,initEngine} from '../src/worlds.js'
import {configureAtlas,stamp} from '../src/planet.js'
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
const W=1080,H=540,cv=createCanvas(W,H),ctx=cv.getContext('2d')
const engine=await initEngine(readFileSync('public/sky.wasm'))
configureAtlas(()=>createCanvas(1,1),file=>loadImage('public/'+file))
mkdirSync('public/covers',{recursive:true})
const write=name=>writeFileSync('public/covers/'+name+'.webp',cv.toBuffer('image/webp',89))
const r=rng(590)
function glow(x,y,radius,a,b){
  const grad=ctx.createRadialGradient(x,y,0,x,y,radius)
  grad.addColorStop(0,a);grad.addColorStop(1,b)
  ctx.fillStyle=grad;ctx.fillRect(0,0,W,H)
}
function base(bg){
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)
}
const cosmos=await loadImage('public/cinema/cosmos.webp')
base('#040713')
ctx.globalAlpha=.68;ctx.drawImage(cosmos,0,0,W,H);ctx.globalAlpha=1
glow(425,178,490,'#ffb17b61','#07122500')
ctx.drawImage(await stamp(worlds[16],false,960),84,-173,912,912)
write('gemini')

base('#060c16')
glow(454,266,530,'#435775','#080e1c00')
ctx.strokeStyle='#c1d8ff29';ctx.lineWidth=1
for(let i=0;i<27;i++){
  ctx.beginPath();ctx.ellipse(540,288,234+i*17,234+i*17,0,0,Math.PI*2);ctx.stroke()
}
for(let i=0;i<700;i++){
  ctx.fillStyle='rgba(220,233,255,'+r()*.73+')'
  ctx.fillRect(W*r(),H*r(),2,2)
}
ctx.drawImage(await loadImage('public/moth.webp'),227,-28,626,626)
write('traveller')

base('#060d19')
glow(604,239,550,'#327884','#050f1f00')
const elevations=new Uint8Array(engine.memory.buffer,engine.terrain(11,512),512*256)
for(let j=0;j<152;j+=2){
  const points=[]
  for(let i=0;i<356;i++){
    const X=(i-165)*(3.45+.009*j)+j*.43
    const e=elevations[(j+40)*512+i+112]/255
    const groove=Math.sin(i*.033+j*.018+2.12)*.5+.55
    const y=177+j*3.99-e**2*333-groove*85+18*Math.sin(j*.085-i*.023)
    points.push([X,y])
  }
  ctx.beginPath()
  for(const p of points)ctx.lineTo(...p)
  ctx.lineTo(W+100,H+400);ctx.lineTo(-100,H+400);ctx.closePath()
  ctx.fillStyle='#041623';ctx.fill()
  ctx.strokeStyle=j%8===0?'#9de5cf':'#63cacc8a';ctx.lineWidth=j%8===0?1.85:1;ctx.stroke()
}
write('terrain')

base('#0c0a0c')
glow(580,296,600,'#f35936','#3d101a00')
glow(520,307,230,'#ffb776','#ea573800')
ctx.fillStyle='#ffddab'
ctx.beginPath();ctx.arc(580,254,87,0,Math.PI*2);ctx.fill()
const line=(x,y,x2,y2,w,c)=>{
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()
}
function pine(x,y,h,c){
  line(x,y,x,y-h,2,c)
  for(let j=0;j<21;j++){
    const t=j/21,u=y-h+t*h*.83
    const a=(.03+.18*t)*h*(.25+.75*r())
    line(x,u,x+a,u+a*.69,.035*h,c)
    line(x,u,x-a*r(),u+a*.73,.035*h,c)
  }
}
for(let k=0;k<4;k++){
  const c=['#61302b65','#36202795','#190f17d9','#09090d'][k]
  for(let x=0;x<W;x+=3){
    const y=300+k*72+37*Math.sin(x*.009+k)+34*Math.sin(x*.013+3*k)
    line(x,y,x,H+100,4,c)
    pine(x,y+7,18+r()*83,c)
  }
}
for(const x of [240,475,742]){
  const y=(x===475?185:276)
  line(x,y,x-9,543,10,'#0b080e')
  for(let j=0;j<2;j++)line(x-45,y+j*29,x+45,y+j*29,6,'#120b10')
  for(const s of [-1,1]){
    ctx.strokeStyle='#150e16';ctx.lineWidth=2.2
    ctx.beginPath();ctx.moveTo(x+s*33,y)
    ctx.quadraticCurveTo(x+120,394,x+(x===240?235:267)+s*33,x===240?185:276);ctx.stroke()
  }
}
pine(60,559,547,'#07060a');pine(1000,555,491,'#07060a')
const pixels=ctx.getImageData(0,0,W,H)
for(let i=0;i<pixels.data.length;i+=4){
  const grain=(r()-.5)*22
  for(let channel=0;channel<3;channel++)pixels.data[i+channel]+=grain
}
ctx.putImageData(pixels,0,0)
write('relay')
