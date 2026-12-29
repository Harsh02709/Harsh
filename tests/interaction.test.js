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
