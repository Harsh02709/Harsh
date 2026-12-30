// Same grid in the flight camera, the map and the offline renderer.
export const columns=16
export const tileSize=128
export const cell=id=>[id%columns,Math.floor(id/columns)]
export const atlasURL='./maps/atlas.webp'
export function position(id,count){
  const [x,y]=cell(id)
  const rows=Math.ceil(count/columns)
  return {backgroundImage:'url('+atlasURL+')',backgroundSize:columns*100+'% '+rows*100+'%',
    backgroundPosition:100*x/(columns-1)+'% '+100*y/(rows-1)+'%'}
}
