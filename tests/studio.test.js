import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {projects,experiments} from '../src/showcase.js'
import {worlds} from '../src/worlds.js'
import {catalogue,projectSky} from '../src/radiance.js'

test('each project opens with its own cover, actions and isolated thumbnail styles',async t=>{
  // Load the real JSX with the same module resolution as the app, without a port.
  const vite=await createServer({
    configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false,watch:null},
    optimizeDeps:{noDiscovery:true,include:[]}
  })
  t.after(()=>vite.close())
  const {Projects}=await vite.ssrLoadModule('/src/Projects.jsx')
  for(const items of [experiments,projects]){
    const lab=items===experiments
    const list=renderToStaticMarkup(createElement(Projects,{lab}))
    assert.equal(list.match(/class="project-thumb"/g)?.length,items.length)
    assert.doesNotMatch(list,/class="[^"]*\b(?:moth|terrain)\b/)
    for(const [initial,p] of items.entries()){
      assert.ok(list.includes('class="project-thumb" data-cover="'+p.art+'"'))
      assert.ok(list.includes('<strong>'+p.name+'</strong>'))
      const detail=renderToStaticMarkup(createElement(Projects,{lab,initial}))
      assert.ok(detail.includes('class="project-browser reading"'))
      assert.ok(detail.includes('class="project-image" data-cover="'+p.art+'"'))
      assert.ok(detail.includes(p.summary))
      assert.ok(detail.includes('All projects')&&detail.includes('Next project')&&detail.includes('Previous project'))
      const action=p.action??{moth:'Meet Moth',world:'Try a new seed',earth:'Orbit Earth',twins:'Visit Gemini Drift'}[p.demo]
      assert.ok(action&&detail.includes(action),p.name)
      const path=detail.match(/class="project-image"[^>]*><img src="([^"]+)"/)?.[1]
      assert.ok(path?.startsWith('./'),p.name)
      const img=readFileSync('public/'+path)
      assert.equal(img.toString('ascii',8,12),'WEBP')
      assert.equal(img.readUInt32LE(4)+8,img.length)
    }
  }
})

test('all destinations have stable, finite positions throughout the globe transition',()=>{
  const sky=catalogue(worlds.length*11)
  assert.deepEqual(sky,catalogue(worlds.length*11))
  assert.equal(sky.filter((_,i)=>i%11===0).length,worlds.length)
  for(const p of sky){
    assert.ok(Math.abs(Math.hypot(p.x,p.y,p.z)-1)<1e-6)
    for(const blend of [0,.25,.5,.75,1]){
      const coords=projectSky(p,1.6*blend,-.23-.31*blend,blend)
      assert.ok(coords.every(n=>Number.isFinite(n)&&Math.abs(n)<2))
    }
  }
})
