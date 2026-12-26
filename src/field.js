import {rng,clamp,engine} from './worlds.js'
import {landform,fieldNote,landscapeURL} from './ecology.js'

// Keep destination IDs stable. The same coordinates drive the ground slice,
// simulated field instruments, sky phenomena and particle velocities.
const regions={
  basalt:['Columnar gorge','Obsidian ravine','Fractured mantle'],lava:['Fumarole field','Caldera rim','Lava tubes'],
  salt:['Salt pans','Dry inland sea','Evaporite shelf'],tundra:['Frost dunes','Permafrost basin','Glacier terminus'],
  opal:['Crystal plateau','Quartz cliffs','Glacial spires'],ocean:['Barrier reef','Tidal basalt','Coastal lagoon'],
  forest:['Emergent canopy','Cloud forest','River delta'],mare:['Impact basin','Meteor scar','Breccia ridge'],
  ice:['Pressure ridges','Blue glacier','Ice caves'],dunes:['Slip face','Sand sea','Wind channels'],
  halo:['Upper cloud deck','Polar vortex','Storm front'],ridge:['Mountain pass','Alpine foothills','Glacial lake']
}
const sites={2:['Himalayan ridge','Snow','ridge'],16:['Ring crossing','Cloud tops','halo'],18:['Polar basin','Ice fog','polar'],19:['Caldera rim','Ashfall','caldera'],20:['Floating forest','Warm rain','canopy'],21:['Crystal shelf','Diamond dust','crystal'],32:['Eclipse bay','Ocean spray','tides']}
export function survey(world){
  const rand=rng(world.seed^0x81249a),choose=list=>list[Math.floor(rand()*list.length)]
  const name=landform(world),site=sites[world.id],region=site?.[0]??choose(regions[name])
  const ice=['opal','ice','tundra','ridge'].includes(name),ocean=name==='ocean'
  const weather=site?.[1]??choose(ice?['Ice fog','Snow','Diamond dust']:ocean?['Sea mist','Ocean spray','Rain']:name==='forest'?['Rain','Pollen','Low cloud']:name==='halo'?['Wind shear','Upper haze']:name==='lava'?['Ashfall','Hot updraft']:name==='mare'?['Vacuum']:['Dust veil','Crosswind','Clear'])
  const wind=weather==='Vacuum'?0:(rand()<.5?-1:1)*(.3+1.65*rand())
  const latitude=Math.round((rand()-.5)*155),longitude=Math.round(rand()*352-176)
  const event=world.id===32?'Eclipse':world.id===20?'Twin sunset':world.id===19?'Eruption':name==='halo'?'Ring shadow':choose(ice?['Aurora','Moonrise','Meteor shower']:['Moonrise','Meteor shower','Occultation','Dusk'])
  return {terrain:name,region,weather,latitude,longitude,wind,event,ice,ocean,flora:name==='forest',
    amplitude:.032+rand()*.075,frequency:1+rand()*2.3,sun:rand(),life:fieldNote(world.id)?.[0],plate:site?.[2]}
}
export function landingImage(world,view){
  const plate=sites[world.id]?.[2]
  if(view==='vista'&&plate==='ridge')return './ridge.webp'
  return view==='vista'&&plate?'./field/'+plate+'.webp':landscapeURL(world,view)
}
export function heights(world,width=256){
  const p=engine?.terrain(world.seed,width)
  // The WASM arena is reused by other worlds, so take a snapshot here.
  if(p)return new Uint8Array(engine.memory.buffer,p,width*width/2).slice()
  const rand=rng(world.seed),phase=rand()*12
  return Uint8Array.from({length:width*width/2},(_,i)=>{
    const x=i%width,y=Math.floor(i/width)
    return clamp(114+47*Math.sin(x*.11+phase+Math.sin(y*.14))+32*Math.cos(.24*y+.05*x)+rand()*19,0,255)
  })
}

// Front-to-back voxel columns. The nearest projected silhouette bounds
// all further work at the same x, so hidden rock is never shaded.
export function ridge(ctx,w,h,world,site,map){
  const horizon=new Int32Array(w).fill(h)
  const sample=(x,y)=>map[((y&127)<<8)+(x&255)]
  const ix=Math.round((site.longitude+180)*256/360),iy=Math.round((site.latitude+90)*128/180)
  for(let z=4;z<108;z++){
    const y=iy+z,fov=site.frequency*(z+26)
    for(let i=0;i<w;i++){
      const x=Math.floor(ix+(i/w-.5)*fov),e=sample(x,y)
      const ridge=site.amplitude*(e-128)/95
      const height=Math.floor(h*(.966-z*.00106-ridge+.023*Math.cos(i/w*8+site.sun*13)))
      const top=clamp(height,0,h)
      if(top>=horizon[i])continue
      const dx=sample(x+1,y)-sample(x-1,y),dy=sample(x,y+1)-e
      const light=clamp((dx*(site.sun-.5)*2+dy)/65+.33,.04,1)
      const haze=z/108,rock=(.37+.63*haze)*(.12+light*light*.88)
      const [red,green,blue]=site.ice?[94,127,149]:world.kind==='lava'?[120,56,37]:site.flora?[42,74,57]:[74,72,79]
      ctx.fillStyle='rgb('+Math.floor(red*rock+4)+','+Math.floor(green*rock+6)+','+Math.floor(blue*rock+10)+')'
      ctx.fillRect(i,top,1,horizon[i]-top)
      horizon[i]=top
    }
  }
  return horizon
}
