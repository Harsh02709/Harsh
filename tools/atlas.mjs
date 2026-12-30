// Optional build tool. Install @napi-rs/canvas to regenerate flight tiles.
import {readFileSync,writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {worlds,initEngine} from '../src/worlds.js'
import {columns,tileSize,cell,atlasURL} from '../src/atlas.js'
import {configureAtlas,stamp} from '../src/planet.js'

const {createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas')
if(!await initEngine(readFileSync('public/sky.wasm')))throw Error('Rebuild sky.wasm before generating the atlas')
configureAtlas(()=>createCanvas(1,1),file=>loadImage('public/'+file))
const atlas=createCanvas(columns*tileSize,Math.ceil(worlds.length/columns)*tileSize)
const ctx=atlas.getContext('2d')
ctx.imageSmoothingQuality='high'
const fingerprints=new Set()
for(const world of worlds){
  const rendered=await stamp(world,false)
  const [x,y]=cell(world.id)
  ctx.drawImage(rendered,x*tileSize,y*tileSize,tileSize,tileSize)
  const tile=ctx.getImageData(x*tileSize,y*tileSize,tileSize,tileSize)
  const hash=createHash('sha256').update(tile.data).digest('hex')
  if(fingerprints.has(hash))throw Error('Duplicate miniature for '+world.name)
  fingerprints.add(hash)
}
writeFileSync('public/'+atlasURL,atlas.toBuffer('image/webp',86))
console.log('Rendered',fingerprints.size,'unique world previews')
