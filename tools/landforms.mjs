import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
const {createCanvas,loadImage,ImageData}=createRequire(import.meta.url)('@napi-rs/canvas')
const cwd=mkdtempSync(join(tmpdir(),'terrain-'))
const storms=process.argv[2]==='storms'
const width=storms?2048:Number(process.argv[2]||1920)
const height=storms?1024:width*9/16
const out=process.argv[3]||(storms?'public/maps':'public/surfaces')
mkdirSync(out,{recursive:true})
try{
  for(const name of ['milky-way','moon','rings','jupiter']){
    const image=await loadImage('public/maps/'+name+(name==='rings'?'.png':'.webp'))
    const ctx=createCanvas(image.width,image.height).getContext('2d')
    ctx.drawImage(image,0,0)
    writeFileSync(join(cwd,name),ctx.getImageData(0,0,image.width,image.height).data)
  }
  execFileSync('g++',['-O3','-std=c++17','-fopenmp',resolve(storms?'art/storms.cpp':'art/landforms.cpp'),'-o','bake'],{cwd})
  const names=execFileSync('./bake',[String(width),...process.argv.slice(4)],{cwd,encoding:'utf8'}).trim().split('\n')
  for(const name of names){
    const cv=createCanvas(width,height)
    cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(readFileSync(join(cwd,name))),cv.width,cv.height),0,0)
    writeFileSync(join(out,name+'.webp'),cv.toBuffer('image/webp',89))
    if(storms)continue
    const depth=createCanvas(width/4,width*9/64)
    cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(readFileSync(join(cwd,name+'-z'))),cv.width,cv.height),0,0)
    depth.getContext('2d').drawImage(cv,0,0,depth.width,depth.height)
    writeFileSync(join(out,name+'-z.webp'),depth.toBuffer('image/webp',94))
  }
}finally{rmSync(cwd,{recursive:true,force:true})}
