import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {works,workURL,lookup,workIndex} from '../src/collection.js'

test('Independent work pages have stable unique links and real local media',()=>{
  const ids=new Set(works.map(piece=>piece.id))
  assert.equal(ids.size,works.length)
  for(const id of ['town','orbit','orvyn','book','bloom'])assert(ids.has(id))
  const html=workIndex()
  for(const item of works){
    assert.equal(lookup(new URLSearchParams(workURL(item.id)).get('work')),item)
    const target=item.id==='book'?'':' target="_blank" rel="noopener"'
    assert(html.includes('href="'+workURL(item.id)+'"'+target+'>'))
    assert(existsSync('public/'+item.cover))
    if(item.image)assert(existsSync('public/'+item.image))
    if(item.film)assert(existsSync('public/films/'+item.film+'.mp4'))
    assert(item.alt&&item.title&&item.medium&&item.text.length)
  }
  assert(!lookup('catalogue-missing'))
  assert(!html.includes('<video'))
})

test('Adding more entries extends one accessible list without altering the homepage route',()=>{
  const extended=Array.from({length:24},(_,i)=>({...works[0],id:'art-'+i}))
  const index=workIndex(extended)
  assert.equal(index.match(/target="_blank"/g).length,24)
  assert.equal(index.indexOf('<details')>index.indexOf('?work=art-4'),true)
  assert.equal(index.indexOf('<details')<index.indexOf('?work=art-5'),true)
  assert(index.includes('More work (19)'))
  assert(!workIndex(extended.slice(0,3)).includes('<details'))
})
