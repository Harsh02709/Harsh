import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {equip} from '../src/outfit.js'
import {clothTail,finish} from '../src/puppet.js'

const bytes=readFileSync('public/expedition.glb')
async function rig(){
  const data=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
  const {scene}=await new GLTFLoader().parseAsync(data,'')
  return scene
}

test('batched fittings follow the coat and add just one static draw plus powered vents in flight',async()=>{
  for(const flying of [false,true]){
    const coat=(await rig()).getObjectByName('Coat')
    const before=coat.children.length
    const drive=equip(coat,flying)
    const hardware=coat.getObjectByName('Expedition hardware')
    assert.equal(coat.children.length-before,flying?2:1)
    assert.equal(hardware.geometry.groups.length,0)
    for(const attr of Object.values(hardware.geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
    assert.ok(hardware.geometry.index.count/3<2500)
    if(flying){
      const light=coat.getObjectByName('Drive throats').material.color
      drive(0)
      const idle=light.b
      drive(1)
      assert.ok(light.b>idle)
    }else assert.equal(drive,undefined)
  }
})

test('gaze and flow uniforms reach the matching materials on the shipped GLB',async()=>{
  const scene=await rig(),flow=new T.Vector4(),gaze=new T.Vector2()
  const expected=new Map([['Glass','gazeOffset'],['Reflection','gazeOffset'],['Locks','hairFlow']])
  const found=new Set()
  scene.traverse(({material})=>{
    if(!material||!expected.has(material.name))return
    finish(material,new T.Color(),flow,gaze)
    const shader={...T.ShaderLib.standard,uniforms:{}}
    material.onBeforeCompile(shader)
    const name=expected.get(material.name)
    assert.equal(shader.uniforms[name].value,name==='hairFlow'?flow:gaze)
    assert.ok(shader.vertexShader.includes(name))
    assert.ok(material.vertexColors)
    found.add(material.name)
  })
  assert.deepEqual(found,new Set(expected.keys()))
})

test('both scarf hems follow changing wind, stay pinned and tolerate interrupted frames',async()=>{
  const scene=await rig()
  for(const name of ['Ribbon','Lining']){
    const mesh=scene.getObjectByName(name),phase=name==='Ribbon'?0:.29
    const pos=mesh.geometry.attributes.position,rest=pos.clone()
    const update=clothTail(mesh,phase,0)
    update(0,0,false,0,0,0)
    assert.deepEqual(pos.array,rest.array)
    for(let i=0;i<240;i++){
      const bank=Math.sin(i/9)
      update(i/30,i%3?1/30:.05,i>=120,bank,+(i%7===0),bank*1.48,i<60?1.8:-1.8)
    }
    assert.ok(pos.array.every(Number.isFinite))
    for(let i=0;i<pos.count;i++){
      if(rest.getX(i)===0)assert.equal(pos.getZ(i),rest.getZ(i))
    }
    const left=mesh.clone(),right=mesh.clone()
    left.geometry=mesh.geometry.clone()
    right.geometry=mesh.geometry.clone()
    const l=clothTail(left,phase,0),r=clothTail(right,phase,0)
    for(let i=0;i<60;i++){
      l(i/60,1/60,false,0,0,0,-1.7)
      r(i/60,1/60,false,0,0,0,1.7)
    }
    const a=left.geometry.attributes.position,b=right.geometry.attributes.position
    assert.ok(a.array.some((value,i)=>Math.abs(value-b.array[i])>.06))
  }
})
