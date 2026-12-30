import {bodies} from './geometry.js'
import {projects,experiments,sections} from './showcase.js'
import {worlds} from './worlds.js'

export function routeHash({scene,id,page,initial}){
  if(page){
    const data=page==='projects'?projects:page==='lab'?experiments:[]
    return page+(data[initial]?'/'+data[initial].art:'')
  }
  return scene==='home'?'':scene==='classic'?scene:(scene==='space'?'world':scene)+'/'+id
}
export function readRoute(hash,state){
  const [key,slug]=hash.replace(/^#/,'').split('/')
  const scenes={world:'space',fly:'fly',land:'land',rings:'rings'}
  if(Object.hasOwn(scenes,key)&&/^\d+$/.test(slug)&&worlds[+slug])
    return {scene:key==='rings'&&!bodies(worlds[+slug])[0].ring?'space':scenes[key],id:+slug,page:null,initial:null}
  const page=key==='projects'&&slug==='orvyn'?'lab':key==='map'||Object.hasOwn(sections,key)?key:null
  const items=page==='projects'?projects:page==='lab'?experiments:[]
  // The old Multiverse study is now part of Hollow.
  const art=key==='projects'&&['memory','orbit'].includes(slug)?'hollow':slug
  const index=items.findIndex(p=>p.art===art)
  const parent=page&&state?.orbit&&worlds[state.id]?state:null
  return {scene:parent?.scene??(key==='classic'?'classic':'home'),id:parent?.id??2,page,initial:index<0?null:index}
}
