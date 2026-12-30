import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {openJournal} from '../studies/orvyn/audit.mjs'

function setup(t){
  const journal=openJournal()
  t.after(()=>journal.close())
  journal.register('brief','A')
  return journal
}
test('a hundred deliveries yield a single stored access event',t=>{
  const j=setup(t)
  for(let i=0;i<100;i++)assert.deepEqual(j.record('brief','A','r1','opened'),{sequence:1,created:i===0})
  assert.equal(j.history('brief','A').length,1)
})
test('conflicting retries and unknown copies fail without changing history',t=>{
  const j=setup(t)
  j.record('brief','A','r1','opened')
  assert.throws(()=>j.record('brief','A','r1','downloaded'),/already used/)
  assert.throws(()=>j.record('brief','B','r1','opened'),/FOREIGN KEY/)
  assert.throws(()=>j.record('brief','A','r2','fake'),/CHECK/)
  assert.equal(j.history('brief','A').length,1)
})
test('recipient copies and documents have independent histories',t=>{
  const j=setup(t)
  j.register('report','A')
  j.register('brief','B')
  j.record('brief','A','r1','opened')
  j.record('brief','B','r1','downloaded')
  j.record('report','A','r1','downloaded')
  assert.deepEqual(j.history('brief','A').map(row=>row.action),['opened'])
  assert.equal(j.history('report','A')[0].sequence,3)
  assert.equal(j.history('brief','B')[0].sequence,2)
})
test('cursor pagination is stable when a newer event arrives',t=>{
  const j=setup(t)
  for(let i=1;i<=6;i++)j.record('brief','A',String(i),'opened')
  const first=j.history('brief','A',undefined,3)
  j.record('brief','A','7','opened')
  const next=j.history('brief','A',first.at(-1).sequence,3)
  assert.deepEqual([...first,...next].map(row=>row.sequence),[6,5,4,3,2,1])
  assert.throws(()=>j.history('brief','A',2,101),RangeError)
})
test('a file-backed history survives reopening the database',t=>{
  const folder=mkdtempSync(join(tmpdir(),'journal-')),file=join(folder,'example.db')
  t.after(()=>rmSync(folder,{recursive:true,force:true}))
  const one=openJournal(file)
  try{
    one.register('brief','A')
    one.record('brief','A','r1','opened')
  }finally{one.close()}
  const two=openJournal(file)
  try{assert.equal(two.history('brief','A')[0].action,'opened')}finally{two.close()}
})
