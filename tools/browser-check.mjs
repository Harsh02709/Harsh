// Optional production-build smoke tests. Use an installed Playwright and
// Chromium. Every route runs in a non-persistent context on loopback.
import {preview} from 'vite'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')

async function run(url,fallback){
  const browser=await chromium.launch({
    executablePath:process.env.ORBIT_CHROMIUM||undefined,
    args:fallback?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader']
  })
  const errors=[]
  async function create(mobile=false,motion='reduce'){
    const p=await browser.newPage({
      viewport:mobile?{width:390,height:844}:{width:1320,height:800},
      deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,reducedMotion:motion
    })
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-400))})
    p.setDefaultTimeout(20000)
    return p
  }
  const wide=async p=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url())
  const lose=loc=>loc.evaluate(c=>c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  try{
    const desktop=await create()
    await desktop.goto(url)
    const button=name=>desktop.getByRole('button',{name,exact:true}).first()
    const cv=await desktop.locator('header .cv').getAttribute('href')
    const pdf=await desktop.request.get(new URL(cv,url).href)
    assert.equal((await pdf.body()).subarray(0,4).toString(),'%PDF')
    await button('View projects').click()
    await desktop.locator('.project-index button',{hasText:'Orvyn'}).click()
    await desktop.waitForURL('**/#projects/orvyn')
    await button('Enter scene').click()
    if(!fallback){
      await button('Next stage').click()
      await button('Exit scene').click()
    }else await desktop.getByText(/3D unavailable/).waitFor()
    await desktop.locator('.project-index button').first().click()
    await desktop.locator('.info-panel .tabs button',{hasText:'Contact'}).click()
    await desktop.waitForURL('**/#contact')
    await desktop.keyboard.press('Escape')
    await desktop.locator('.info-panel').waitFor({state:'detached'})
    await desktop.locator('header .classic-switch').click()
    await desktop.locator('.classic h1').waitFor()
    await desktop.goBack()
    await button('Explore space').click()
    await desktop.waitForURL('**/#fly/2')
    assert.equal(await desktop.locator('.transit').count(),0)
    await desktop.locator('.target button').waitFor()
    if(!fallback){
      await desktop.waitForFunction(()=>document.querySelector('.near-field')?.width>400)
      await lose(desktop.locator('.near-field'))
      await desktop.locator('.near-field[hidden]').waitFor({state:'attached'})
    }
    await desktop.locator('.target button').click()
    await desktop.waitForURL('**/#world/2')
    await desktop.waitForFunction(()=>document.querySelector('.sphere')&&!document.querySelector('.planet-preview'))
    if(!fallback)await lose(desktop.locator('.sphere'))
    await desktop.waitForFunction(()=>document.querySelector('.sphere')?.getContext('2d')&&!document.querySelector('.planet-preview'))
    await button('Next planet').click()
    await desktop.waitForURL('**/#world/3')
    await desktop.goBack()
    await desktop.waitForURL('**/#world/2')
    await button('Land here').click()
    await desktop.locator('.scenic-switch').click()
    const count=fallback?9:18
    await desktop.waitForFunction(n=>document.querySelectorAll('.sky-list [aria-current]').length===n,count)
    assert.match(await desktop.locator('.sky-list').textContent(),/Meteor shower/)
    console.log('Recruiter, history, flight, orbit and sky checked with '+count+' events')
    await desktop.close()
    if(fallback)return

    const touch=await create(true,'no-preference')
    await touch.goto(url+'#fly/2')
    await touch.locator('.target button').waitFor()
    const cdp=await touch.context().newCDPSession(touch)
    const centre=async selector=>{
      const {x,y,width,height}=await touch.locator(selector).boundingBox()
      return {x:x+width/2,y:y+height/2}
    }
    const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    const stick={...await centre('.stick'),id:1},boost={...await centre('.boost'),id:2}
    await send('touchStart',stick)
    stick.y-=32;stick.x+=17
    await send('touchMove',stick)
    await send('touchStart',stick,boost)
    await touch.waitForFunction(()=>document.querySelector('.stick.held')&&
      +document.querySelector('.pilot').style.getPropertyValue('--thrust')>.5)
    await send('touchEnd')
    await touch.locator('.stick.held').waitFor({state:'detached'})
    await wide(touch)
    await touch.getByLabel('Reset flight').tap()
    await touch.getByText('Star map',{exact:true}).tap()
    await touch.locator('.result').first().waitFor()
    assert.equal(await touch.locator('.result').count(),256)
    await touch.locator('.chart-switch').tap()
    await touch.waitForSelector('.target-ring[style]')
    await touch.locator('.atlas-tabs button').nth(1).tap()
    assert.equal(await touch.locator('.result').count(),6)
    await touch.getByLabel('Search destinations').fill('Saturn')
    await touch.locator('.chart-route').tap()
    await touch.waitForURL('**/#world/5')
    await touch.waitForFunction(()=>document.querySelector('.sphere')&&!document.querySelector('.planet-preview'))
    await touch.waitForTimeout(840)
    const {x,y}=await centre('.sphere')
    await send('touchStart',{x:x-28,y,id:1},{x:x+28,y,id:2})
    await send('touchMove',{x:x-41,y,id:1},{x:x+41,y,id:2})
    await send('touchEnd')
    await touch.waitForFunction(()=>+document.querySelector('.planet-wrap').style.getPropertyValue('--zoom')>1.1)
    await touch.locator('.enter-rings').tap()
    await touch.getByLabel('Rise through rings').tap()
    await touch.getByLabel('Pause ring flight').tap()
    await touch.getByLabel('Resume ring flight').tap()
    await wide(touch)
    await lose(touch.locator('.belt>canvas'))
    await touch.getByText(/Ring flight needs WebGL/).waitFor()
    await touch.locator('.return-space').tap()
    await touch.waitForURL('**/#world/5')
    console.log('Touch steering, simultaneous boost, map, pinch zoom and ring controls checked')
  }finally{
    await browser.close()
    assert.deepEqual(errors,[])
  }
}

const server=await preview({preview:{host:'127.0.0.1',port:4173}})
try{
  const url=server.resolvedUrls.local[0]
  await run(url,true)
  await run(url,false)
}finally{await server.close()}
