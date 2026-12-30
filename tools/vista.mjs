import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
const {createCanvas,loadImage,ImageData}=createRequire(import.meta.url)('@napi-rs/canvas')
const lens=process.argv[2]==='horizon'
const cwd=mkdtempSync(join(tmpdir(),'vista-'))
try{
  for(const name of ['milky-way','moon','rings','jupiter']){
    const image=await loadImage('public/maps/'+name+(name==='rings'?'.png':'.webp'))
    const ctx=createCanvas(image.width,image.height).getContext('2d')
    ctx.drawImage(image,0,0)
    writeFileSync(join(cwd,name),ctx.getImageData(0,0,image.width,image.height).data)
  }
  execFileSync('g++',['-O3','-std=c++17','-fopenmp',resolve(lens?'art/horizon.cpp':'art/vista.cpp'),'-o','bake'],{cwd})
  execFileSync('./bake',process.argv.slice(2),{cwd})
  for(const [name,w,h] of lens?[['horizon',2240,1600]]:[['vista',2560,1440],['cosmos',3200,1600]]){
    const cv=createCanvas(w,h)
    cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(readFileSync(join(cwd,name))),w,h),0,0)
    writeFileSync('public/cinema/'+name+'.webp',cv.toBuffer('image/webp',lens?93:name==='cosmos'?80:87))
    if(process.argv.length>2)break
  }
}finally{rmSync(cwd,{recursive:true,force:true})}
