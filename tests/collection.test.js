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
    assert(html.includes('href="'+workURL(item.id)+'" target="_blank" rel="noopener">'))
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

test('The eye links straight to the original novel cover and premise',()=>{
  const book=lookup('book')
  assert.equal(book.title,'Emptyness of the Darkness')
  assert.equal(workURL(book.id),'?work=book')
  assert.equal(book.image,'./folio/wanderer.webp')
  assert.equal(book.text.length,1)
  assert.equal(book.cover,'./folio/iris.webp')
  const html=workIndex()
  assert.equal(html.match(/<canvas/g)?.length,works.length)
  assert.equal(html.match(/class="work-link novel"/g)?.length,1)
  const [link]=html.match(/<a class="work-link novel"[^]*?<\/a>/)
  assert(link.replace(/<[^>]+>/g,'').includes(book.title))
  assert(link.includes('<canvas aria-hidden="true">'))
  assert(!/<audio|<video|film with sound/i.test(link))
  for(const item of works){
    const row=workIndex([item])
    assert(row.includes('<span>'+item.title+'</span>'))
    assert(row.includes('<canvas aria-hidden="true">'))
    assert(row.includes('src="'+item.cover+'"'))
    assert.equal(row.includes('work-link novel'),item===book)
  }
})
