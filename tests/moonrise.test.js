import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {seeds} from '../src/bloom.js'
import {passage,shoreline} from '../src/shore.js'
import {flightPath} from '../src/guide.js'
import {luna} from '../src/luna.js'

test('Night Bloom reproduces four petal layers, stamens and airborne letters',()=>{
  const data=seeds()
  assert.deepEqual(data,seeds())
  assert.equal(data.length/4,12320)
  const layers=new Set()
  for(let i=0;i<data.length;i+=4){
    assert(data[i]>=0&&data[i]<=1)
    assert(Math.abs(data[i+1])<=1)
    assert(Number.isFinite(data[i+2]))
    layers.add(data[i+3])
  }
  assert.deepEqual([...layers],[0,1,2,3,-1,-2])
})

test('The Moonrise butterfly has four hinged surfaces and two steering ribbons that loop at eight seconds',()=>{
  const moth=luna(),parts=moth.body.children
  const wings=parts.filter(part=>part.material.isShaderMaterial)
  assert.equal(wings.length,4)
  const tails=parts.filter(part=>part.geometry.attributes.position.count===66)
  assert.equal(tails.length,2)
  const state=()=>tails.flatMap(part=>[...part.geometry.attributes.position.array])
  const rest=state()
  moth.advance(0,1,1)
  assert.notDeepEqual(state(),rest)
  moth.advance(8)
  assert(state().every((x,i)=>Math.abs(x-rest[i])<1e-6))
  moth.dispose()
})

test('both Moonrise cuts have posters and progressive MP4 metadata',()=>{
  for(const name of ['moonrise','lake']){
    const bytes=readFileSync('public/films/'+name+'.mp4')
    assert(bytes.indexOf('moov')>0&&bytes.indexOf('moov')<bytes.indexOf('mdat'))
    assert.equal(readFileSync('public/folio/'+name+'.webp').toString('ascii',8,12),'WEBP')
  }
})

test('The Moonrise camera stays above the lake and the butterfly reaches Contact on both layouts',()=>{
  for(const [width,height] of [[320,568],[390,844],[768,1024],[1366,768],[1920,1080]]){
    const portrait=width<height,aspect=width/height
    let z=0
    for(let i=0;i<=1000;i++){
      const p=i/1000
      const view=passage(p,aspect,portrait)
      assert(view.eye[1]>0&&view.eye[2]<=z)
      z=view.eye[2]
      assert(view.horizon>0&&view.horizon<1&&view.disc[2]>0)
      const g=flightPath(p,portrait,19*p)
      assert(g.x>.06&&g.x<.94&&g.y>.12&&g.y<.68&&g.scale>.5)
    }
    assert.equal(z,-98)
    assert.deepEqual(passage(-1,aspect,portrait),passage(0,aspect,portrait))
    assert.deepEqual(passage(2,aspect,portrait),passage(1,aspect,portrait))
    assert(flightPath(1,portrait,0).y<.5)
  }
})

test('Both mountain detail levels have finite vertices, shorelines and valid triangle indices',()=>{
  for(const n of [144,232]){
    const {points,index}=shoreline(n)
    assert.equal(index.length,n*n*6)
    assert.equal(points.length,3*(n+1)**2)
    assert(index.every(i=>i<points.length/3))
    assert(points.every(Number.isFinite))
    assert(points.some((x,i)=>i%3===1&&x>0))
    assert(points.some((x,i)=>i%3===1&&x<0))
  }
})

test('Blue wings are local to the homepage and preserve the original film palette',()=>{
  for(const blue of [true,false]){
    const guide=blue?luna('#8edcff',true):luna()
    const wings=guide.body.children.filter(part=>part.material.isShaderMaterial)
    assert.equal(wings.length,4)
    assert(wings.every(part=>part.material.uniforms.blue.value===blue))
    guide.dispose()
  }
})
