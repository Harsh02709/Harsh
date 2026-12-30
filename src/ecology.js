// These are fictional habitats from the Multiverse. Real exoplanets are never tagged.
const life={
  20:['Glasswings','Above the canopy, glasswings ride columns of warm air. Their translucent fins catch the last light of the smaller sun.'],
  32:['Lantern shoals','Waves trigger a flash of blue light in the shoals. Each pulse travels from the beach to the deep shelf.'],
  42:['Ring swifts','The flock changes course as the rings pass over the forest, following the narrow band of sunlight between shadows.'],
  49:['Tide sails','Colonies of floating sails travel between warm currents. A single colony can stretch from one island to the next.'],
  83:['Canopy drifters','Gas-filled seed pods carry small colonies of insects above the treetops. At dusk the pods glow a soft amber.'],
  90:['Reef lights','Light gathers in the shallows as the tide falls. The colonies grow in spirals around vents on the seabed.']
}
export const fieldNote=id=>life[id]??null
export const fertile=world=>world.id>=16&&(!!fieldNote(world.id)||world.kind==='jade'||(world.landing==='sea'&&world.form!=='twins'))
export const habitats=Object.keys(life).map(Number)

// The same stable seed selects the camera and landscape on return visits.
export function landform(world){
  const {id,landing}=world
  if(landing==='sea'&&!fieldNote(id)&&id%2===0)return 'salt'
  if(landing==='ice'&&id>16&&id%2===1)return 'tundra'
  return ({craters:'mare',sea:'ocean',crystal:'opal',rings:'halo'})[landing]??landing
}
export function landscapeURL(world,view){
  if(view==='moon')return './field/dawn-sm.webp'
  if(view==='eclipse')return './field/tides.webp'
  if(view==='vista')return './surfaces/'+landform(world)+'.webp'
  return ['ridge','basalt'].includes(world.landing)?'./'+world.landing+'.webp':'./landings/'+world.landing+'.webp'
}

export function gasGiant(world){
  if(world.id<8)return world.id>=4
  return !fertile(world)&&(world.form==='twins'||['bands','rings','ice','sea','amber'].includes(world.kind))
}
