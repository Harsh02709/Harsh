// Compare two production directories in separate private browser runs. Count
// the primary WebGL canvas's default framebuffer clears. This measures render
// submissions, not GPU presentation, input latency or physical device speed.
import {preview} from 'vite'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
const {chromium}=createRequire(import.meta.url)('playwright')
const scenes={
  'land/2':'.scope canvas:last-child',
  'fly/2':'.near-field',
  'bloom':'#flower canvas',
  'world/16':'.sphere',
  'rings/5':'.belt>canvas'
}

const server=await preview({build:{outDir:resolve(process.argv[2]||'dist')},preview:{host:'127.0.0.1',port:4188}})
const browser=await chromium.launch({
  executablePath:process.env.ORBIT_CHROMIUM||undefined,
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']
})
try{
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  page.on('pageerror',err=>{console.error(err);process.exitCode=1})
  console.log('Chromium',browser.version())
  await page.addInitScript(()=>{
    const proto=WebGL2RenderingContext.prototype
    const bind=proto.bindFramebuffer,clear=proto.clear,targets=new WeakMap()
    const frames=window.orbitFrames=[]
    proto.bindFramebuffer=function(type,target){
      if(type!==this.READ_FRAMEBUFFER)targets.set(this,target)
      return bind.call(this,type,target)
    }
    proto.clear=function(...args){
      if(!targets.get(this)&&this.canvas===window.measuringCanvas)frames.push(performance.now())
      return clear.apply(this,args)
    }
  })
  const filter=process.argv.slice(3)
  for(const [route,selector] of Object.entries(scenes)){
    if(filter.length&&!filter.includes(route))continue
    await page.goto(server.resolvedUrls.local[0]+'#'+route)
    if(route==='land/2')await page.locator('.scenic-switch').evaluate(e=>e.click())
    if(route==='bloom')await page.getByRole('button',{name:'Open sculpture'}).click()
    await page.waitForTimeout(4500)
    await page.locator(selector).evaluate(c=>{window.measuringCanvas=c;window.orbitFrames.length=0})
    await page.waitForTimeout(8000)
    const sample=await page.evaluate(()=>{
      const a=window.orbitFrames,c=window.measuringCanvas
      const ms=a.slice(1).map((t,i)=>t-a[i]).sort((x,y)=>x-y)
      if(!ms.length||!c.isConnected)throw Error('Missing or replaced WebGL target at '+location.hash)
      return {n:a.length,width:c.width,height:c.height,
        fps:Math.round(10000*ms.length/(a.at(-1)-a[0]))/10,
        median:Math.round(ms[Math.floor(ms.length*.5)]),p95:Math.round(ms[Math.floor(ms.length*.95)])}
    })
    console.log(JSON.stringify({scene:route,...sample}))
    await page.goto('about:blank')
  }
}finally{await browser.close();await server.close()}
