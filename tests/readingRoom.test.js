import test from 'node:test'
import assert from 'node:assert/strict'
import {screeningCopy} from '../src/readingRoom.js'

for(const [w,h,orientation] of [[390,844,'tall'],[1366,768,'wide']]){
  test('Film fallback selects only the '+orientation+' cut and keeps the same sound controls',t=>{
    const before=globalThis.document
    t.after(()=>{
      if(before===undefined)delete globalThis.document
      else globalThis.document=before
    })
    let playing=false,ready=false,ended=false
    const media={
      setAttribute(){},removeAttribute(key){delete this[key]},
      play(){playing=true;this.onplaying();return Promise.resolve()},
      pause(){playing=false},load(){}
    }
    globalThis.document={hidden:false,createElement:tag=>{assert.equal(tag,'video');return media}}
    const canvas={clientWidth:w,clientHeight:h,getAttribute(){},replaceWith(node){assert.equal(node,media)}}
    const label={},toggle={querySelector:()=>label}
    const film=screeningCopy(canvas,toggle,{
      ready(){ready=true},
      complete(){ended=true},
      failed(){assert.fail('unexpected playback error')}
    })
    t.after(film.dispose)
    film.visibility()
    assert(ready&&playing&&media.muted&&media.playsInline)
    assert.equal(media.src,'./films/absence-'+orientation+'.mp4')
    media.currentTime=3.6
    toggle.onclick()
    assert.equal(media.currentTime,0)
    assert(!media.muted)
    media.currentTime=2.7
    toggle.onclick()
    assert(media.muted)
    assert.equal(media.currentTime,2.7)
    document.hidden=true
    film.visibility()
    assert(!playing)
    document.hidden=false
    film.visibility()
    assert(playing)
    media.onended()
    assert(ended)
    film.dispose()
    assert(!playing&&!media.src)
  })
}
