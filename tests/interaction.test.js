import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {works,lookup} from '../src/collection.js'
import {readRoute,routeHash} from '../src/routes.js'
import {wordAt} from '../src/word-wave.js'

test('legacy portfolio links resolve to Hollow and existing public actions use the canonical route',()=>{
  const portfolio=lookup('hollow')
  assert.equal(lookup('orbit'),portfolio)
  for(const slug of ['memory','orbit','hollow']){
    const route=readRoute('#projects/'+slug)
    assert.equal(route.initial,works.indexOf(portfolio))
    assert.equal(routeHash(route),'projects/hollow')
  }
  assert.ok(portfolio.links.some(([name,href])=>name==='Play Hollow'&&href==='?play#launch/2'))
  assert.doesNotMatch(JSON.stringify(works),/\borbit\b/i)
  assert.doesNotMatch(readFileSync('index.html','utf8'),/\borbit\b/i)
})

test('a water highlight covers only the pressed word, including when the browser suppresses caret lookup',()=>{
  const text={data:'Harsh Khatri',nodeType:3}
  const target={childNodes:[text],contains:child=>child===text}
  text.parentElement=target
  const doc={createRange(){
    let start,end
    return {
      selectNodeContents(){},setStart(n,x){start=x},setEnd(n,x){end=x},
      getBoundingClientRect:()=>({left:0,right:120,top:20,bottom:45}),
      getClientRects:()=>[{left:start*10,right:end*10,top:20,bottom:45}]
    }
  }}
  for(const caret of [undefined,()=>({offsetNode:text})]){
    doc.caretPositionFromPoint=caret
    assert.equal(wordAt(target,44,28,doc)?.word,'Harsh')
    assert.equal(wordAt(target,70,28,doc)?.word,'Khatri')
    assert.equal(wordAt(target,55,28,doc),undefined)
    assert.equal(wordAt(target,30,50,doc),undefined)
  }
})

import {score,fallFrames,fracture,panes} from '../src/fracture.js'

test('Break clears the page before the novel, then allows the whole 160-frame shot to play',()=>{
  assert.ok(score.top+1152<=score.black&&score.black<score.book)
  assert.equal(score.visitor-score.book,3000)
  assert.ok(score.restore-score.visitor>=160000/30&&score.restore+500<=score.done&&score.done<11000)
  assert.equal(typeof fracture,'function')
})

test('Fragments start at rest, kick upwards, accelerate and clear the foreground',()=>{
  const keys=fallFrames(20,1500,-18,400,250)
  assert.equal(keys[0].opacity,1)
  assert.equal(keys.at(-1).opacity,0)
  assert.match(keys[0].transform,/translate3d\(0px,0px,0px\)/)
  assert.match(keys.at(-1).transform,/20px,1500px/)
  const heights=keys.map(key=>Number(key.transform.match(/translate3d\([^,]+,([-0-9.]+)px/)[1]))
  assert.ok(heights[1]<0)
  heights.slice(2).forEach((y,i)=>assert.ok(y-heights[i+1]>heights[i+1]-heights[i]))
})

test('Break tiles cover the sky exactly with no missing or duplicated area',()=>{
  for(const [w,h] of [[320,568],[390,790],[844,390],[1440,900],[2048,1536]]){
    const {cells}=panes(w,h)
    assert.ok(cells.length>24&&cells.length<=40)
    let total=0
    for(const points of cells){
      let area=0
      points.forEach(([x,y],i)=>{
        assert.ok(x>=0&&x<=w&&y>=0&&y<=h)
        const [a,b]=points[(i+1)%points.length]
        area+=x*b-y*a
      })
      assert.ok(area>0)
      total+=area/2
    }
    assert.ok(Math.abs(w*h-total)<1e-5)
  }
})

test('The optional corner shot ships silent, with a lightweight fallback for each playback path',()=>{
  const files=['mp4','webm','webp'].map(ext=>readFileSync('public/folio/seam.'+ext))
  assert.ok(files[0].includes('vide')&&!files[0].includes('soun'))
  assert.ok(files[0].indexOf('moov')<files[0].indexOf('mdat'))
  assert.ok(files[1].includes('V_VP9')&&!files[1].includes('A_OPUS'))
  assert.ok(files[2].includes('WEBP'))
  assert.ok(files[2].length<24000)
  for(const bytes of files)assert.ok(bytes.length<512*1024)
})
