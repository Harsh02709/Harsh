import {paintGrains} from './watch-grains.js'

let draw
self.onmessage=({data})=>{
  try{
    if(typeof data==='number'){
      draw(data)
      self.postMessage('drawn')
    }else{
      self.postMessage('received')
      const {surface,dial,type,size,seed,sample}=data
      draw=paintGrains(surface,type,dial,size,seed,sample)
      self.postMessage(draw?'ready':'failed')
    }
  }catch{self.postMessage('failed')}
}
