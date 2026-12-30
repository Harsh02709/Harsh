import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSystem} from '../src/system.js'
import {worlds} from '../src/worlds.js'

test('Three lighting styles switch in a live orbit without replacing the planet or maps',()=>{
  const model=buildSystem(worlds[16],{day:{width:512,height:256},profile:new Uint8Array(4096)},false)
  const {body,disc,uniforms:u}=model.parts[0]
  const map=u.dayMap.value
  for(const style of ['moon','eclipse','vista']){
    model.update(.22,.44,null,-.08,style)
    assert.equal(u.lunar.value,style==='moon')
    assert.equal(u.ink.value,style==='eclipse')
    assert.equal(disc.material.uniforms.styleLight.value.x,style==='moon'?.68:style==='eclipse'?1.56:1)
    assert.equal(u.dayMap.value,map)
    assert.equal(model.parts[0].body,body)
    assert.equal(u.pitch.value,.44)
    assert.equal(u.weather.value,-.08)
  }
  model.dispose()
})
