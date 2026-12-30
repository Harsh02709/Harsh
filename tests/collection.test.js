import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {works,archive,workURL,lookup,workIndex} from '../src/collection.js'

test('Independent work pages have stable unique links and real local media',()=>{
  const ids=new Set(works.map(piece=>piece.id))
  assert.equal(ids.size,works.length)
  assert.deepEqual([...ids],['town','book','yutios','checkit','hollow','planit'])
  assert.deepEqual(archive.map(x=>x.title),['Orvyn','CareOBrain','Life4.54B'])
  assert.equal(lookup('orbit').title,'Hollow')
  assert(!lookup('bloom'))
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

test('Archive follows the six main works, with no links to private code or studies',()=>{
  const html=workIndex()
  assert.equal(html.match(/target="_blank"/g).length,7)
  assert.ok(html.indexOf('?play#lab')>html.indexOf('?work=planit'))
  assert.ok(html.includes('Project Archive'))
  for(const item of archive){
    assert(!html.includes(workURL(item.id)))
    assert.equal(lookup(item.id),item)
    assert(existsSync('public/'+item.cover))
  }
  assert(!JSON.stringify([...works,...archive]).includes('github.com/Harsh02709/Harsh'))
  assert.equal(lookup('life454b').links.length,0)
  assert.match(lookup('town').summary,/Previously known as Intergalacto-1/)
  assert.equal(workIndex([...works,...archive]).match(/<canvas/g).length,9)
})

test('The eye links straight to the original novel cover and premise',()=>{
  const book=lookup('book')
  assert.equal(book.title,'Emptyness of the Darkness')
  assert.equal(workURL(book.id),'?work=book')
  assert.equal(book.image,'./folio/wanderer.webp')
  assert.equal(book.text.length,1)
  assert.equal(book.cover,'./folio/iris.webp')
  const html=workIndex()
  assert.equal(html.match(/<canvas/g)?.length,works.length+1)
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
