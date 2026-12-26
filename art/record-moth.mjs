// Run from the repository root with Playwright installed.
import {createRequire} from 'node:module'
import {createServer} from 'vite'
import {writeFile,mkdir} from 'node:fs/promises'
const {chromium}=createRequire(import.meta.url)('playwright')
const dir=process.argv[2]||'/tmp/moth'
await mkdir(dir,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5194,strictPort:true}})
await server.listen()
const browser=await chromium.launch({executablePath:process.env.ORBIT_CHROMIUM||undefined,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({reducedMotion:'reduce'})
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(-900))})
  await page.goto('http://127.0.0.1:5194/')
  await page.evaluate(async()=>{
    const {portrait}=await import('/src/luna.js')
    const canvas=document.createElement('canvas')
    const model=portrait(canvas,'#95cef9',true)
    window.draw=t=>{
      model.frame(t,0,0,0,true)
      return canvas.toDataURL().split(',')[1]
    }
  })
  for(let n=0;n<192;n++){
    const png=await page.evaluate(t=>window.draw(t),n/24)
    await writeFile(dir+'/'+n+'.png',Buffer.from(png,'base64'))
  }
}finally{await browser.close();await server.close()}
