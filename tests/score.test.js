import test from 'node:test'
import assert from 'node:assert/strict'
import {score} from '../src/score.js'

function player(t){
  const label={},toggle={querySelector:()=>label}
  const tracks=[]
  class Audio {
    constructor(src){this.src=src;this.currentTime=0;tracks.push(this)}
    async play(){this.paused=false}
    pause(){this.paused=true}
    removeAttribute(name){this[name]=null}
    load(){this.loaded=true}
  }
  const page={hidden:false}
  const audioBefore=globalThis.Audio,documentBefore=globalThis.document
  globalThis.Audio=Audio
  globalThis.document=page
  t.after(()=>{
    if(audioBefore===undefined)delete globalThis.Audio
    else globalThis.Audio=audioBefore
    if(documentBefore===undefined)delete globalThis.document
    else globalThis.document=documentBefore
  })
  return {cue:score(toggle),toggle,tracks,page}
}

test('No soundtrack before a gesture, restart on the downbeat and stay in sync while muted',t=>{
  const {cue,toggle,tracks,page}=player(t)
  assert.equal(cue.clock(2.3,16),2.3)
  assert.equal(tracks.length,0)
  toggle.onclick()
  assert.equal(cue.clock(2.32,20),0)
  const [audio]=tracks
  assert.equal(audio.src,'./films/absence.mp3')
  audio.currentTime=3.59
  toggle.onclick()
  assert(audio.muted)
  assert.equal(cue.clock(1,110),3.59)
  page.hidden=true
  cue.visibility()
  assert(audio.paused)
  page.hidden=false
  cue.visibility()
  assert(!audio.paused)
  toggle.onclick()
  assert(!audio.muted)
  assert.equal(tracks.length,1)
  cue.stop()
  assert(audio.paused&&audio.loaded&&!audio.src)
  cue.stop()
})

test('A network stall cannot trap the reader or restart the sound on tab restore',t=>{
  const {cue,tracks,toggle}=player(t)
  toggle.onclick()
  const [audio]=tracks
  audio.currentTime=3.1
  assert.equal(cue.clock(.01,10),3.1)
  assert.equal(cue.clock(3.2,100),3.1)
  assert.equal(cue.clock(3.25,1400),3.25)
  assert(toggle.disabled)
  cue.visibility()
  assert(audio.paused)
})

test('A failed soundtrack releases the media element and the visual clock keeps moving',t=>{
  const {cue,tracks,toggle}=player(t)
  toggle.onclick()
  tracks[0].onerror()
  assert(toggle.disabled)
  assert(tracks[0].paused&&!tracks[0].src)
  assert.equal(cue.clock(2.82,12),2.82)
})
