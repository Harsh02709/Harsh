import test from 'node:test'
import assert from 'node:assert/strict'
import {terrainData,phaseAt,makeBasin} from '../src/basin.js'
for(const eclipse of [false,true])test((eclipse?'Eclipse':'Earthrise')+' terrain is seeded, bounded and consistent across device sizes',()=>{
  const a=terrainData(76,eclipse,true),b=terrainData(76,eclipse,false)
  assert(a.positions.length<b.positions.length)
  for(const grid of [a,b]){
    assert(grid.positions.every(Number.isFinite))
    assert(grid.baked.every(x=>x>=.089&&x<=1))
    assert(grid.baked.some(x=>x<.4))
    assert(grid.indices.every(i=>i<grid.positions.length/3))
  }
  assert.equal(a.height(4,22),b.height(4,22))
  assert.notEqual(a.height(-11,42),makeBasin(77,eclipse)(-11,42))
  if(eclipse){
    assert(a.height(1,7)<0)
    assert(a.height(4,35)>0)
  }else assert(a.height(1.4,6.3)<a.height(2.86,6.3))
})
test('The moving silhouette covers and uncovers the sun, Earth rises and stays above the ridge',()=>{
  const total=phaseAt(.52/.255,true)
  assert(total.sun<.2&&Math.abs(total.offset)<.001)
  assert(phaseAt(8,true).sun>.9&&phaseAt(0,true).sun>.4)
  assert.equal(phaseAt(0,false).rise,0)
  assert(phaseAt(8,false).rise>.96)
})
