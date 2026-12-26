// Optional production-build smoke tests. Use an installed Playwright and
// Chromium. Every route runs in a non-persistent context on loopback.
import {preview} from 'vite'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)('playwright')

const directory=process.env.ORBIT_SCREENSHOTS
async function capture(page,name){
  if(!directory)return
  await mkdir(directory,{recursive:true})
  await page.screenshot({path:join(directory,name+'.jpg'),quality:92,scale:'css'})
}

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
    assert.equal(await desktop.locator('video[src]').count(),0)
    await button('Next film').click()
    assert.equal(await desktop.locator('#start video').getAttribute('data-film'),'eclipse')
    await button('Previous film').click()
    await button('Open sculpture').click()
    if(fallback){
      await desktop.getByText(/needs WebGL 2/).waitFor()
    }else{
      const flower=desktop.locator('#flower canvas')
      await flower.waitFor()
      await flower.press('ArrowRight')
      await flower.press('ArrowUp')
      await capture(desktop,'sculpture')
      await lose(flower)
      await desktop.locator('#flower video').waitFor()
      await desktop.getByText(/needs WebGL 2/).waitFor()
    }
    await desktop.getByRole('link',{name:'View projects'}).click()
    await desktop.locator('.project-index button',{hasText:'Orvyn'}).click()
    await desktop.waitForURL('**/?play#projects/orvyn')
    await button('Enter scene').click()
    if(!fallback){
      await button('Next stage').click()
      await button('Exit scene').click()
    }else await desktop.getByText(/3D unavailable/).waitFor()
    await desktop.locator('.project-index button').first().click()
    await desktop.locator('.info-panel .tabs button',{hasText:'Contact'}).click()
    await desktop.waitForURL('**/?play#contact')
    await desktop.keyboard.press('Escape')
    await desktop.locator('.info-panel').waitFor({state:'detached'})
    await desktop.waitForURL('**/#write')
    await desktop.getByRole('link',{name:'Text portfolio'}).click()
    await desktop.locator('.classic h1').waitFor()
    await button('Explore space').click()
    await desktop.waitForURL('**/?play#fly/2')
    assert.equal(await desktop.locator('.transit').count(),0)
    await desktop.locator('.target button').waitFor()
    if(!fallback){
      await desktop.waitForFunction(()=>document.querySelector('.near-field')?.width>400)
      await lose(desktop.locator('.near-field'))
      await desktop.locator('.near-field[hidden]').waitFor({state:'attached'})
    }
    await desktop.locator('.target button').click()
    await desktop.waitForURL('**/?play#world/2')
    await desktop.waitForFunction(()=>document.querySelector('.sphere')&&!document.querySelector('.planet-preview'))
    if(!fallback)await lose(desktop.locator('.sphere'))
    await desktop.waitForFunction(()=>document.querySelector('.sphere')?.getContext('2d')&&!document.querySelector('.planet-preview'))
    await button('Next planet').click()
    await desktop.waitForURL('**/?play#world/3')
    await desktop.goBack()
    await desktop.waitForURL('**/?play#world/2')
    await button('Land here').click()
    await desktop.locator('.scenic-switch').click()
    const count=fallback?9:18
    await desktop.waitForFunction(n=>document.querySelectorAll('.sky-list [aria-current]').length===n,count)
    assert.match(await desktop.locator('.sky-list').textContent(),/Meteor shower/)
    const names=await desktop.locator('.sky-list [aria-current] span').evaluateAll(items=>items.map(i=>i.firstChild.textContent))
    assert.equal(new Set(names).size,count)
    assert(names.includes('Lunar relay')&&names.includes('Meteor shower'))
    assert.equal(await desktop.locator('.watch-deck,.watch input[type=range],.scenic .lens').count(),0)
    await button('Previous sky event').click()
    await desktop.locator('.sighting h2',{hasText:names.at(-1)}).waitFor()
    await button('Next sky event').click()
    await desktop.locator('.sighting h2',{hasText:names[0]}).waitFor()
    for(const [i,name] of names.entries()){
      await desktop.locator('.watch .catalogue').click()
      await desktop.locator('.sky-list [aria-current]').nth(i).click()
      await desktop.locator('.watch h2',{hasText:name}).waitFor()
      if(directory){
        await desktop.waitForTimeout(i?490:1600)
        await capture(desktop,'sky-'+count+'-'+String(i+1).padStart(2,'0'))
      }
    }
    if(!fallback){
      for(let i=0;i<3;i++)await desktop.locator('.camera-shot').click()
      await desktop.locator('.survey-pad').waitFor()
      await desktop.keyboard.down('w')
      await desktop.waitForTimeout(620)
      await desktop.keyboard.up('w')
      await capture(desktop,'survey')
      await lose(desktop.locator('.scope canvas').last())
      await desktop.waitForFunction(()=>document.querySelectorAll('.sky-list [aria-current]').length===9)
    }
    await desktop.locator('.clean-sky').click()
    await desktop.keyboard.press('Escape')
    await desktop.locator('.watch').waitFor()
    await desktop.keyboard.press('Escape')
    await desktop.locator('.watch').waitFor({state:'hidden'})
    await button('Back to orbit').click()
    await desktop.waitForURL('**/?play#world/2')
    assert.equal(await desktop.locator('header').count(),1)
    await desktop.locator('.pick').click()
    await button('Hide Moth').click()
    await desktop.locator('.no-traveller').waitFor()
    await button('Show Moth').click()
    await desktop.keyboard.press('Escape')
    await desktop.locator('.logo').click()
    await desktop.locator('#start').waitFor()
    await desktop.getByRole('link',{name:'Case study'}).press('Enter')
    await desktop.waitForURL('**/?play#projects/orvyn')
    await desktop.locator('.story-copy h3',{hasText:'Orvyn'}).waitFor()
    await desktop.keyboard.press('Escape')
    await desktop.waitForURL('**/#orvyn')
    await desktop.locator('#orvyn').waitFor()
    await wide(desktop)
    console.log('Recruiter, history, flight, orbit and sky checked with '+count+' events')
    await desktop.close()
    if(fallback)return

    const touch=await create(true,'no-preference')
    await touch.goto(url)
    await touch.locator('#start').waitFor()
    await touch.locator('#start .launch').tap()
    await touch.waitForURL('**/?play#fly/2')
    await touch.locator('.transit.launch .skip').tap()
    await touch.locator('.target button').waitFor()
    if(directory){
      await touch.waitForTimeout(3000)
      await capture(touch,'flight-mobile')
    }
    // Idle controls intentionally disappear. The first tap brings them
    // back without initiating a journey, even if the pilot taps on Earth.
    await touch.locator('.shell.quiet .flyby[aria-pressed=true]').waitFor()
    const land=touch.locator('.auto-land button')
    await land.waitFor()
    assert.equal(await land.textContent(),'Land on Earth')
    assert.equal(await land.evaluate(el=>getComputedStyle(el.parentElement).opacity),'1')
    await touch.touchscreen.tap(190,320)
    await touch.locator('.shell:not(.quiet) .stick').waitFor()
    assert.equal(await touch.locator('.transit').count(),0)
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
    await touch.locator('.flyby[aria-pressed=false]').waitFor()
    await wide(touch)
    const options=touch.getByRole('button',{name:'Flight options'})
    const tools=touch.locator('#flight-tools')
    assert.equal(await tools.isVisible(),false)
    await options.tap()
    assert.equal(await tools.getByRole('button').count(),3)
    await touch.keyboard.press('Escape')
    await tools.waitFor({state:'hidden'})
    await options.tap()
    await touch.getByRole('button',{name:'Reset flight'}).tap()
    await tools.waitFor({state:'hidden'})
    await options.tap()
    await touch.getByText('Star map',{exact:true}).tap()
    await touch.locator('.result').first().waitFor()
    assert.equal(await touch.locator('.result').count(),256)
    await touch.locator('.chart-switch').tap()
    await touch.waitForSelector('.target-ring[style]')
    await capture(touch,'map-mobile')
    await touch.locator('.atlas-tabs button').nth(1).tap()
    assert.equal(await touch.locator('.result').count(),6)
    await touch.getByLabel('Search destinations').fill('Saturn')
    await touch.locator('.chart-route').tap()
    await touch.waitForURL('**/?play#world/5')
    await touch.waitForFunction(()=>document.querySelector('.sphere')&&!document.querySelector('.planet-preview'))
    await touch.waitForTimeout(840)
    const {x,y}=await centre('.sphere')
    await send('touchStart',{x:x-28,y,id:1},{x:x+28,y,id:2})
    await send('touchMove',{x:x-41,y,id:1},{x:x+41,y,id:2})
    await send('touchEnd')
    await touch.waitForFunction(()=>+document.querySelector('.planet-wrap').style.getPropertyValue('--zoom')>1.1)
    await touch.locator('.enter-rings').tap()
    await touch.getByLabel('Rise through rings').tap()
    await capture(touch,'rings-mobile')
    await touch.getByLabel('Pause ring flight').tap()
    await touch.getByLabel('Resume ring flight').tap()
    await wide(touch)
    await lose(touch.locator('.belt>canvas'))
    await touch.getByText(/Ring flight needs WebGL/).waitFor()
    await touch.locator('.return-space').tap()
    await touch.waitForURL('**/?play#world/5')
    await touch.getByRole('button',{name:'Land here'}).tap()
    await touch.getByRole('button',{name:'Skip'}).tap()
    await touch.waitForURL('**/?play#land/5')
    await touch.locator('.scenic-switch').waitFor()
    assert.equal(await touch.locator('.doors button').count(),4)
    await touch.locator('.scenic-switch').tap()
    const sighting=touch.locator('.sighting h2')
    const first=await sighting.textContent()
    await touch.getByLabel('Next sky event').tap()
    assert.notEqual(await sighting.textContent(),first)
    await touch.getByLabel('Previous sky event').tap()
    assert.equal(await sighting.textContent(),first)
    await touch.locator('.scenic-switch').tap()
    await touch.getByRole('button',{name:'Back to orbit'}).tap()
    await touch.waitForURL('**/?play#world/5')
    await touch.emulateMedia({reducedMotion:'reduce'})
    await touch.locator('.logo').tap()
    await touch.getByRole('link',{name:'View projects',exact:true}).first().tap()
    await touch.locator('.project-index button',{hasText:'Orvyn'}).tap()
    await touch.locator('[aria-label="Next project"]').tap()
    await touch.locator('[aria-label="Previous project"]').tap()
    await touch.waitForURL('**/?play#projects/orvyn')
    await capture(touch,'project-mobile')
    await touch.getByText('All projects',{exact:true}).tap()
    await touch.getByLabel('Close panel').tap()
    await touch.waitForURL('**/#work')
    await touch.locator('#work a[href="#bloom"]').tap()
    await touch.locator('.switch').tap()
    const flower=touch.locator('#flower canvas')
    await flower.waitFor()
    const c=await centre('#flower canvas')
    await send('touchStart',{...c,id:1})
    await send('touchMove',{...c,x:c.x+72,id:1})
    await send('touchEnd')
    await touch.getByLabel('Open petals',{exact:true}).tap()
    await capture(touch,'bloom-mobile')
    await touch.setViewportSize({width:844,height:390})
    await wide(touch)
    await touch.setViewportSize({width:390,height:844})
    await touch.locator('.switch').tap()
    await touch.locator('#flower video').waitFor()
    await touch.locator('#orvyn .links a').first().tap()
    await touch.locator('.story-copy h3',{hasText:'Orvyn'}).waitFor()
    await touch.getByLabel('Close panel').tap()
    await touch.waitForURL('**/#orvyn')
    await wide(touch)
    console.log('Touch steering, simultaneous boost, map, pinch zoom, rings, projects, sculpture and return checked')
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
