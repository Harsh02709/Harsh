// Re-render the twelve fallback frames from the existing GLB and keep one atlas.
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
const dir=mkdtempSync(join(tmpdir(),'moth-'))
try{
  execFileSync('blender',['-t','5','-b','--factory-startup','--python-exit-code','1','--python','art/flight.py'],{
    env:{...process.env,MOTH_FRAMES:dir},stdio:'inherit'
  })
  const grid=createCanvas(4*320,3*320),ctx=grid.getContext('2d')
  for(let i=0;i<12;i++){
    const image=await loadImage(join(dir,'glide-'+String(i).padStart(2,'0')+'.webp'))
    ctx.drawImage(image,i%4*320,Math.floor(i/4)*320,320,320)
  }
  writeFileSync('public/cinema/glide.webp',grid.toBuffer('image/webp',91))
}finally{rmSync(dir,{recursive:true,force:true})}
