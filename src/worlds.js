// kind, shadow colour, midtone, highlands, sky, silhouettes
const looks={
  lunar:['#302c2c','#807b79','#ded2bc','#828593','craters'],
  amber:['#603826','#c0894d','#fff2b0','#ffad51','dunes'],
  earth:['#0b254e','#286798','#aac3b9','#ffb77e','forest'],
  ochre:['#5b2117','#ba5c36','#edac69','#ff7648','canyon'],
  bands:['#79442e','#bf896b','#ffebcb','#f99c6c','storm'],
  rings:['#775735','#c4aa79','#fbebbd','#e9ca85','rings'],
  ice:['#175b77','#6fbfce','#dbfffa','#6dd5da','ice'],
  sea:['#0d1c64','#2c5cbc','#98cbfe','#548df2','sea'],
  lava:['#1c1620','#49333c','#ff743d','#ff5343','lava'],
  jade:['#063838','#338c73','#dbf6cb','#7aeacf','forest'],
  violet:['#241737','#745191','#e5bfea','#d788ee','crystal'],
  night:['#121525','#40445d','#afb6c6','#91aeed','city']
}
const solar = ['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune']
const nearby = ['Proxima Centauri b', ...'bcdefgh'.split('').map(c=>'TRAPPIST-1 '+c)]
const orbits = ['lunar','amber','earth','ochre','bands','rings','ice','sea','ochre','lava','amber','ochre','jade','sea','ice','lunar']
const labels = ['Rocky planet','Rocky planet','Home world','Rocky planet','Gas giant','Gas giant','Ice giant','Ice giant']
const roots = ['Aster','Vela','Cyra','Thale','Lyra','Cael','Sora','Nera','Rhea','Lucen','Eon','Tova','Orin','Ciel','Rin','Mira','Koa','Nox','Ari','Fara','Eris','Ilo','Nao','Solan','Vesper','Yara','Opal','Umbra','Nyra','Idris','Tess','Pavo']
const kinds=Object.keys(looks).filter(k=>k!=='earth')
export const firstFiction=16
export const landingTypes=['craters','dunes','ice','sea','lava','forest','crystal','rings','basalt']
const landmarks=[
  ['Gemini Drift','rings','twins','rings'],
  ['The Hollow','lunar','contact','craters'],
  ['Vesper Tide','ice','oblate','ice'],
  ['Cinderfall','lava','shard','lava'],
  ['Serein','jade','moon','forest'],
  ['Iris Gate','violet','polar','crystal']
]
const designs=['sphere','moon','oblate','shard','twins','polar','contact','ringed','moon','sphere','shard','oblate']
const terrainByKind={
  lunar:['craters','basalt'],amber:['dunes','basalt'],ochre:['basalt','dunes','craters'],night:['craters','crystal','basalt'],
  bands:['rings','dunes'],rings:['rings','ice'],sea:['sea','ice'],ice:['ice','sea'],
  violet:['crystal','basalt'],jade:['forest','sea'],lava:['lava','basalt']
}
export const worlds=Array.from({length:firstFiction+roots.length*8},(_,id)=>{
  const index=id-firstFiction,group=Math.floor(index/8)
  const seed=Math.imul(id+172,0x7f4a7c15)>>>0
  const r=rng(seed),special=landmarks[index]
  const name=solar[id]??nearby[id-8]??special?.[0]??(roots[group]+' '+['I','II','III','IV','V','VI','VII','VIII'][id%8])
  const form=id<firstFiction?(id===5?'ringed':'sphere'):special?.[2]??designs[Math.floor(r()*designs.length)]
  const pick=choices=>choices[Math.floor(r()*choices.length)]
  const kind=orbits[id]??special?.[1]??pick(form==='twins'?['rings','ice','bands','amber']:['contact','shard'].includes(form)?['lunar','ochre','night','lava','violet']:kinds)
  const [low,mid,high,sky,biome]=looks[kind]
  const landing=special?.[3]??['craters','dunes','ridge','basalt','rings','rings','ice','sea'][id]??pick(terrainByKind[kind])
  const zone=id<8?'Solar System':id<16?'Known exoplanets':'Multiverse'
  const label=labels[id]??(id<16?'Exoplanet':({twins:'Twin giants',contact:'Contact binary',shard:'Irregular',ringed:'Ring system',moon:'Moon system',oblate:'Oblate',polar:'Polar rings',sphere:biome})[form])
  return {name,id,kind,form,landing,low,mid,high,sky,biome,zone,label,seed}
})
export const fiction=worlds.slice(firstFiction)
export const randomWorld=(except,source=Math.random)=>{
  const pool=fiction.filter(w=>w.id!==except)
  return pool[Math.floor(source()*pool.length)].id
}
export function rng(seed) {
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
}
export const wrap=i=>(i%worlds.length+worlds.length)%worlds.length
export const selectWorld=(id)=>worlds[Number(id)]??worlds[2]
export const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi))
export function read(key, fallback) {
  try{return JSON.parse(localStorage.getItem('orbit:'+key))??fallback}catch{return fallback}
}
export function save(key,value) {
  try{localStorage.setItem('orbit:'+key,JSON.stringify(value))}catch{/* Browsing privately is fine. */}
}
export const delay=(time,ms)=>clamp(time/ms,0,1)
export const smooth=t=>t*t*(3-2*t)
export let engine
export async function initEngine(wasmBytes) {
  if(!engine)try {
    const bytes=wasmBytes??await (await fetch('./sky.wasm')).arrayBuffer()
    const {instance}=await WebAssembly.instantiate(bytes)
    engine=instance.exports
  }catch{/* JS terrain and flight fallbacks are selected automatically */}
  return engine
}
