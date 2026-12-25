import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {skyIslands,treeShape,inhabitants} from '../src/grove.js'
import {worlds} from '../src/worlds.js'
import {habitats} from '../src/ecology.js'

test('all six recorded habitats own animated instanced wildlife',()=>{
  for(const world of worlds){
    const scene=new T.Scene()
    const life=inhabitants(scene,world,{clock:{value:0}})
    assert.equal(!!life,habitats.includes(world.id))
    if(!life)continue
    assert.ok(life.flock.isInstancedMesh)
    assert.ok(life.flock.instanceMatrix.array.every(Number.isFinite))
  }
})
test('Serein can be scrubbed back to the exact same shelf positions',()=>{
  const scene=new T.Scene(),u={clock:{value:0}}
  const sample=skyIslands(scene,u,worlds[20].seed)
  const snapshot=t=>{sample(t);return scene.children.map(o=>o.position.y)}
  const start=snapshot(0)
  assert.notDeepEqual(snapshot(6),start)
  assert.deepEqual(snapshot(0),start)
  for(const broad of [true,false]){
    const {position,pigment}=treeShape(broad).attributes
    assert.equal(pigment.count,position.count)
    assert.ok(position.count<=165&&position.array.every(Number.isFinite))
  }
})
