import test from 'node:test'
import assert from 'node:assert/strict'
import {lookup,workIndex,workURL} from '../src/collection.js'

test('The renamed novel keeps the existing permalink, cover and premise',()=>{
  const book=lookup('book')
  assert.equal(book.title,'Emptyness of the Darkness')
  assert.equal(workURL(book.id),'?work=book')
  assert(workIndex().includes(book.title))
  assert.equal(book.image,'./folio/wanderer.webp')
  assert.equal(book.text.length,1)
})
