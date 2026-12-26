import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {governor} from '../src/quality.js'

test('repeat stalls trigger adaptation while isolated spikes and suspensions do not',()=>{
  const adjust=governor(.5)
  for(const dt of [620,16,0,16,625])assert.equal(adjust(dt),1)
  assert.ok(adjust(625)<1)
  for(let i=0;i<10;i++)adjust(600)
  assert.equal(adjust(0),.5)
  for(let i=0;i<225;i++)adjust(16)
  assert.ok(adjust(0)>.5)
})
test('Blender distance model retains expressive rig, cloth, colours and a bounded triangle count',async()=>{
  const bytes=readFileSync('public/expedition-low.glb')
  const {scene}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
  let faces=0,skin=0
  scene.traverse(o=>{
    if(!o.isMesh)return
    assert.ok(o.material.vertexColors)
    assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
    if(o.material.name==='Porcelain')skin+=o.geometry.index.count/3
    faces+=o.geometry.index.count/3
  })
  assert.ok(skin>1700)
  assert.ok(faces>10000&&faces<30000, String(faces))
  for(const n of ['Mouth','BrowL','BrowR'])assert.equal(scene.getObjectByName(n).morphTargetDictionary.Wistful,0)
  for(const n of ['Head','EyeL','EyeR','Coat','BootL','BootR','ArmL','ArmR','KneeL','KneeR','ElbowL','ElbowR','Ribbon','Lining'])assert.ok(scene.getObjectByName(n),n)
})
