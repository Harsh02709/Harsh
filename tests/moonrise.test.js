import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {seeds} from '../src/bloom.js'
import {sectionTime,stops,viewAt} from '../src/orbit-shot.js'
import {flightPath,guidePose} from '../src/guide.js'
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

test('The butterfly ranges from the top to the bottom even if the visitor never scrolls',()=>{
  for(const portrait of [false,true]){
    let last=flightPath(0,portrait),left=1,right=0,low=0
    assert(last.y<.115)
    for(let i=1;i<60*82;i++){
      const g=flightPath(i/60,portrait)
      assert(g.x>.065&&g.x<.94&&g.y>.05&&g.y<.94&&g.scale>.5)
      assert(Math.hypot(g.x-last.x,g.y-last.y)<.014)
      left=Math.min(left,g.x)
      right=Math.max(right,g.x)
      low=Math.max(low,g.y)
      last=g
    }
    assert(left<.13&&right>.85&&low>.86)
  }
})

test('Section centres line up with camera marks, including direct links and reverse scroll',()=>{
  const offsets=stops.map((_,i)=>i*725+(i?600:0))
  for(const i of [0,1,2,3,2,1,0,3]){
    assert.equal(sectionTime(offsets,offsets[i]),[0,3,9,10][i])
  }
  assert.equal(sectionTime(offsets,-50),0)
  assert.equal(sectionTime(offsets,offsets.at(-1)+128),10)
  assert.equal(sectionTime(offsets,offsets[1]/2),1.5)
})

test('A continuous shell, galaxy, butterfly and flower at each aspect ratio',()=>{
  for(const [w,h] of [[320,568],[360,810],[390,844],[430,932],[768,1024],[844,390],[1366,768],[1920,1080],[2560,1080]]){
    let last=viewAt(0,w/h)
    assert(last.lens[2]*h<w/2)
    for(let i=1;i<=2000;i++){
      const state=viewAt(i/200,w/h)
      assert(state.lens[2]>0)
      for(const key of ['lens','orbit','flower']){
        assert(state[key].every((v,j)=>Math.abs(v-last[key][j])<.025))
      }
      assert(state.shell<=last.shell&&state.shell>=0)
      assert(state.flower[2]>0)
      assert(state.end>=last.end&&state.end<=1)
      last=state
    }
    for(const t of [0,3,9,10])assert.equal(viewAt(t,w/h).orbit[3],0)
    assert.equal(viewAt(6,w/h).orbit[3],1)
    assert.equal(viewAt(0,w/h).shell,1)
    assert.equal(viewAt(3,w/h).shell,0)
    assert.equal(viewAt(6,w/h).end,0)
    assert.equal(last.end,1)
    assert.deepEqual(viewAt(-1,w/h),viewAt(0,w/h))
    assert.deepEqual(viewAt(19,w/h),viewAt(10,w/h))
  }
})

test('All seven orbital lanes clear the viewport at the limits of a drag',()=>{
  for(const aspect of [.37,.46,.56,.75,1.2,1.21,1.4,1.78,2.4]){
    for(const x of [-1.6,0,1.6]){
      for(const y of [-1,0,1]){
        const [cx,cy,r]=viewAt(0,aspect,x,y).lens
        // Project the outermost lane at maximum opening with room for
        // the radial scatter and the height of the dust above its plane.
        const outer=1.13+6*.079+.033
        const lean=.5+.105*x
        const a=Math.cos(lean),b=Math.sin(lean)
        const spread=Math.sin(.355+.118*y+.018)
        const extent=(u,v)=>r*(outer*Math.hypot(u,v*spread)+.009)
        assert(extent(a,b)<Math.min(cx,1-cx)*aspect)
        assert(extent(b,a)<Math.min(cy,1-cy))
      }
    }
  }
})

test('Every first frame remains usable without GPU support',()=>{
  for(const name of ['thread-tall','thread-square','thread-wide','after-wings','thread-bloom']){
    const image=readFileSync('public/folio/'+name+'.webp')
    assert.equal(image.toString('ascii',8,12),'WEBP')
    assert(image.length<225000)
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

test('The guide meets the wings and follows the bloom in both scroll directions',()=>{
  for(const aspect of [.45,.75,1,1.28,1.78,2.37]){
    for(const clock of [0,7,13,55]){
      const pose=t=>guidePose(clock,aspect,viewAt(t,aspect))
      assert.deepEqual(pose(0),flightPath(clock,aspect<=1))
      assert.deepEqual(pose(6),{x:.5,y:.5,scale:0})
      const end=pose(10),[x,y,radius]=viewAt(10,aspect).flower
      assert(Math.abs(end.x-x)*aspect<.62*radius&&end.y<y&&end.y>.1)
      const forward=Array.from({length:501},(_,i)=>pose(i/50))
      for(let i=500;i>0;i--){
        const a=pose(i/50),b=forward[i-1]
        assert.deepEqual(a,forward[i])
        assert(Math.hypot(a.x-b.x,a.y-b.y)<.054)
      }
    }
  }
})
