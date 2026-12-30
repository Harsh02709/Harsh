// A single silent, precomposited shot. No frame processing on the phone.
// Only fetch the selected codec, and only once the footer is close.
const still='./folio/seam.webp'
export const quietScene=()=>matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches
let clip,poster

export function prepareVisitor(){
  if(!poster){
    poster=new Image()
    poster.src=still
    poster.alt=''
  }
  if(clip||quietScene())return
  const video=document.createElement('video')
  const types=[['mp4','video/mp4; codecs="avc1.4D401F"'],['webm','video/webm; codecs="vp9"']]
  const format=types.find(([,type])=>video.canPlayType(type))
  if(!format)return
  video.defaultMuted=true
  video.muted=true
  video.playsInline=true
  video.disablePictureInPicture=true
  video.preload='auto'
  video.src='./folio/seam.'+format[0]
  clip=video
}

export function animateVisitor(stage,quiet,signal,run,elapsed){
  const corner=document.createElement('div')
  corner.className='visitor'
  stage.replaceChildren(corner)
  const video=clip
  let timer
  function stop(){
    clearTimeout(timer)
    if(video){
      video.pause()
      if(video.readyState>0)video.currentTime=0
    }
  }
  signal.addEventListener('abort',stop,{once:true})
  const fallback=()=>{
    if(signal.aborted||!corner.isConnected||corner.firstChild===poster)return
    stop()
    corner.replaceChildren(poster)
    run(poster,[{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.84},{opacity:0}],
      {duration:5300,delay:-elapsed,fill:'both'})
  }
  if(quiet||!video||video.error)return fallback()
  corner.append(video)
  const progress=()=>{if(video.currentTime>.08)clearTimeout(timer)}
  video.addEventListener('timeupdate',progress,{signal})
  video.addEventListener('error',fallback,{signal,once:true})
  timer=setTimeout(fallback,800)
  if(elapsed>100&&video.readyState>=1)video.currentTime=elapsed/1000
  video.play()?.catch(fallback)
}
