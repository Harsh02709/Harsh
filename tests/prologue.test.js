import test from 'node:test'
import assert from 'node:assert/strict'
import {poseAt,runningTime} from '../src/footsteps.js'
import {lookup,workIndex,workURL} from '../src/collection.js'

test('The renamed novel keeps the existing permalink, cover and premise',()=>{
  const book=lookup('book')
  assert.equal(book.title,'Emptyness of the Darkness')
  assert.equal(workURL(book.id),'?work=book')
  assert(workIndex().includes(book.title))
  assert.equal(book.image,'./folio/wanderer.webp')
  assert.equal(book.text.length,1)
})

test('The boy crosses the frame only once and fades to black before the book',()=>{
  for(const aspect of [320/568,390/844,430/932,768/1024,1366/768,2560/1080]){
    let lastX=-Infinity
    for(let frame=0;frame<=Math.ceil(runningTime*30);frame++){
      const t=frame/30,pose=poseAt(t,aspect)
      const [x,,scale,exposure]=pose.camera
      assert(Object.values(pose).flat().every(Number.isFinite))
      assert(exposure>=0&&exposure<=1&&scale>0)
      if(!frame||t>=runningTime)assert.equal(exposure,0)
      // The lens can pan to the right iris while his feet are at rest.
      if(pose.gait[1]>0){
        assert(x>=lastX)
        lastX=x
      }
      if(!frame)assert((x+.35)*scale<-aspect/2)
      if(t>=runningTime)assert((x-.35)*scale>aspect/2)
    }
    assert(poseAt(5.5,aspect).camera[2]>poseAt(7.42,aspect).camera[2])
  }
})

test('The gaze searches, blinks, holds still and falls before he turns away',()=>{
  const at=t=>poseAt(t,1)
  assert(at(2.8).eyes[0]<0&&at(3.6).eyes[0]>0)
  assert(at(4.7).eyes[1]>0)
  assert.equal(at(5.91).eyes[0],0)
  assert.equal(at(6.31).eyes[2],0)
  assert(at(7.65).eyes[1]<0)
  assert.equal(at(7.65).eyes[3],1)
  assert.equal(at(7.65).gait[1],0)
  assert.equal(at(9.6).eyes[3],0)
  assert.equal(at(9.6).gait[1],1)
})
