import test from 'node:test'
import assert from 'node:assert/strict'
import {listenForSound,mixPhase} from '../src/audio.js'

test('blocked autoplay resumes on input without doubling tracks, hiding and muting stop playback',async t=>{
  const media=[]
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{hidden:false})
  let blocked=true
  globalThis.Audio=class{
    constructor(url){this.url=url;media.push(this);this.paused=true}
    pause(){this.paused=true}
    async play(){if(blocked)throw Error('autoplay');this.paused=false}
  }
  t.after(()=>{delete globalThis.document;delete globalThis.window;delete globalThis.Audio})
  mixPhase('fly')
  const stop=listenForSound()
  await Promise.resolve()
  assert.equal(media.length,2)
  assert(media.every(m=>m.paused))
  blocked=false
  window.dispatchEvent(new Event('pointerup'))
  assert(media.every(m=>!m.paused))
  mixPhase('land')
  assert.equal(media.length,3)
  document.hidden=true;document.dispatchEvent(new Event('visibilitychange'))
  assert(media.every(m=>m.paused))
  document.hidden=false;document.dispatchEvent(new Event('visibilitychange'))
  assert(media.every(m=>!m.paused))
  stop()
  window.dispatchEvent(new Event('click'))
  assert(media.every(m=>m.paused))
  assert.equal(media.length,3)
})
