import test from 'node:test'
import assert from 'node:assert/strict'
import {readRoute,routeHash} from '../src/routes.js'
import {worlds} from '../src/worlds.js'
import {survey} from '../src/field.js'
import {bodies} from '../src/geometry.js'
import {logEvent,skyCycle} from '../src/phenomena.js'
import {projectedRadius} from '../src/flight.js'
import {buildSystem} from '../src/system.js'
import {layers,defaults,recordFrame,readFrame} from '../src/instruments.js'

test('only systems with a disc accept a ring flight bookmark',()=>{
  for(const world of worlds){
    const hash=routeHash({scene:'rings',id:world.id})
    const route=readRoute('#'+hash,null)
    assert.equal(route.id,world.id)
    assert.equal(route.scene,bodies(world)[0].ring?'rings':'space')
  }
})
test('a near approach spans the horizon without any non-finite projection',()=>{
  assert.ok(projectedRadius(1,1.23,680)>680)
  assert.equal(projectedRadius(1,-1,680),0)
  for(let d=0;d<230;d+=.1)assert.ok(Number.isFinite(projectedRadius(26,d,680)))
})
test('recorded statistics reflect renderer submissions and reset on pause or canvas change',()=>{
  const canvas={width:800,height:450}
  const draws={calls:5,triangles:4280}
  for(let i=0;i<=40;i++)recordFrame(canvas,draws,i*20)
  assert.deepEqual(readFrame(800),{width:800,height:450,hardware:true,calls:5,triangles:4280,ms:20,fps:50})
  assert.equal(readFrame(2900).fps,null)
  recordFrame({width:320,height:640},null,2910)
  assert.equal(readFrame(2920).hardware,false)
  assert.equal(readFrame(2920).ms,null)
})
test('Earth weather is independent of surface rotation and can be isolated',()=>{
  const system=buildSystem(worlds[2],{day:{width:2,height:1},material:new Uint8Array(8),night:{}},false)
  try{
    const {body,clouds,uniforms,air}=system.parts[0]
    assert.ok(clouds.scale.x>body.scale.x&&clouds.scale.x<1.018)
    system.update(.17,.22,null,.047)
    assert.equal(clouds.material.uniforms.weather.value,.047)
    assert.equal(uniforms.spin.value,.17)
    assert.equal(uniforms.keyLight,clouds.material.uniforms.keyLight)
    layers.weather=false;layers.lights=false
    system.update(.19,.23,null,.047)
    assert.equal(clouds.visible,false)
    assert.equal(uniforms.cloudsOn.value,false)
    assert.equal(uniforms.lightsOn.value,false)
    assert.equal(air.visible,true)
    layers.wire=true;system.update(.19,.23)
    assert.equal(body.material.wireframe,true)
    assert.equal(air.visible,false)
  }finally{Object.assign(layers,defaults);system.dispose()}
})
test('station skies have distinct events, no storms in vacuum and idempotent first sightings',()=>{
  for(const world of worlds){
    const site=survey(world),cycle=skyCycle(world,site)
    assert.equal(cycle.length,new Set(cycle).size)
    assert.ok(cycle.length>=2)
    if(site.weather==='Vacuum')assert.ok(!cycle.includes('Lightning')&&!cycle.includes('Aurora'))
  }
  const first=logEvent(null,2,'Comet',145)
  assert.equal(logEvent(first,2,'Comet',263),first)
  assert.deepEqual(logEvent(first,5,'Comet',359),{'2/Comet':145,'5/Comet':359})
})
