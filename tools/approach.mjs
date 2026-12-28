// node tools/approach.mjs from the repo root. Bakes the loading screen once.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join} from 'node:path'
const cwd=mkdtempSync(join(tmpdir(),'approach-'))
function run(command,...args){execFileSync(command,args,{cwd,stdio:'inherit'})}
try{
  // The shared offline math and texture library in vista.cpp opens four maps.
  for(const name of ['jupiter','milky-way','moon','rings']){
    const path=resolve('public/maps/'+name+(name==='rings'?'.png':'.webp'))
    run('convert',path,'-depth','8','rgba:'+name)
  }
  run('g++','-O3','-ffast-math','-fopenmp','-std=c++17',resolve('art/corona.cpp'),'-o','render')
  run('./render')
  for(const [name,size,q] of [['corona','2048x2048','87'],['transit','448x448','82'],['deep-field','1600x1120','65']]){
    run('ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',size,'-i',name,
      '-frames:v','1','-quality',q,resolve('public/folio/'+name+'.webp'))
  }
}finally{rmSync(cwd,{recursive:true,force:true})}
