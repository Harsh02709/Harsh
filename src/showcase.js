// Keep existing personal data and the project catalogue independent.
import {person as profile} from './data.js'

export const person={
  ...profile,
  intro:'I build web applications and real-time 3D worlds. I also designed, built and published a game on Steam.',
  resumeLabel:'Résumé'
}
export const companion={ name:'Moth',model:'./expedition.glb',poster:'./poses/idle.webp', wistful:'./poses/wistful.webp', seated:'./poses/sit.webp', fly:'./poses/pilot.webp', walk:'./poses/walk.webp', stride:'./poses/stride.webp' }
export const competencies=[
 ['Core systems','C++','Data structures','Algorithms','WebAssembly'],
 ['Backend','Node.js','Express','REST APIs','PostgreSQL'],
 ['Web','JavaScript','TypeScript','React','HTML & CSS','Git'],
 ['Graphics','Unreal Engine','Blender','Three.js','WebGL','GLSL']
]
export const sections={projects:'Major projects',lab:'Minor projects',about:'About me',contact:'Contact'}
export const projects=[
  {name:'Intergalacto-1',category:'Published game',art:'game',tech:['Unreal Engine','3D art','Level design'],
   summary:'I built and published a survival horror game on Steam, from the first playable environments to release.',
   challenge:'How do you keep exploration tense when the player can’t see what is chasing them?',
   detail:'In Mystic Town, an unseen ghost changes the cost of stopping to search. The player needs clues and keys to keep moving. In the underground mode, guards and locked doors make the next threat visible.',
   flow:['Search the town','Collect clues and keys','Unlock a route','Escape the ghost'],
   outcome:'I released the game independently on 16 July 2024. Steam now lists it as ZERO: The Mystic Town.',
   link:'https://store.steampowered.com/app/2990800/',action:'View on Steam'},
  {name:'Orbit',category:'Interactive portfolio',art:'orbit',tech:['C++','WebAssembly','React','Three.js'],
   summary:'This portfolio combines a fast way to read my work with a flight simulator you can explore in a browser.',
   challenge:'How can a phone navigate hundreds of planets without loading every surface into memory?',
   detail:'A small atlas shows distant planets. As you approach, a worker builds textures from a repeatable seed. The renderer reuses a bounded set of nearby worlds and releases the rest. On browsers without WebGL, a CPU renderer projects the same terrain.',
   flow:['World seed','C++ in WebAssembly','Worker textures','WebGL or Canvas'],
   outcome:'256 fictional worlds and 16 real destinations share one catalogue. A bookmark loads the same geography on return.',
   link:'https://github.com/Harsh02709/Harsh/tree/feature/orbital-portfolio',action:'GitHub repository'},
  {name:'Orvyn',category:'Web prototype',art:'orvyn',tech:['React','TypeScript','Tailwind CSS','Vite'],
   summary:'A document sharing prototype that connects each recipient’s copy to a visible access history.',
   challenge:'How can someone follow a document from distribution to a particular recipient’s activity?',
   detail:'I connected the document list, recipients and audit views through shared React state. A simulated interaction updates the history in the same session, so each view can refer back to the same document.',
   flow:['Document','Recipient copy','Access event','Audit history'],
   outcome:'The browser demo lets you follow the workflow with simulated data. State is held in memory and resets on reload.',
   link:'https://github.com/Harsh02709/Orvyn',action:'GitHub repository',live:'https://harsh02709.github.io/Orvyn/'},
  {name:'Multiverse',category:'Procedural simulation',art:'memory',tech:['C++','JavaScript','WebAssembly'],
   summary:'A navigable system of 256 fictional destinations, built as part of Orbit.',
   challenge:'How do you keep a world recognizable from a distance, in orbit and on the surface?',
   detail:'One seed controls terrain, silhouette and landing conditions. The flight controller reconstructs nearby sectors as you move. Try the paired giants to see two overlapping sets of rings.',
   flow:['Sector','Stable world ID','Orbital mesh','Landing site'],
   outcome:'Eight shape families share one navigation system. Each destination has a stable address.',demo:'twins'}
]
export const experiments=[
  {name:'Terrain lab',category:'Procedural graphics',art:'terrain',tech:['C++','WebAssembly'],
   summary:'Jump between generated planets to see how a single seed changes elevation, coastlines and colour.',
   challenge:'How can a flat height map wrap around a sphere without leaving a visible vertical cut?',
   flow:['World seed','Noise layers','Seam blending','Surface colour'],
   outcome:'The same seed reproduces the coastline when you revisit a world. Try a new seed to compare the islands and ridges.',
   detail:'The terrain combines multiple layers of noise, from the shape of the continents to the texture of a coastline. A periodic blend keeps the map continuous at the seam.',demo:'world'},
  {name:'Moth',category:'Character study',art:'moth',tech:['Blender','Python','Three.js'],
   summary:'An original traveller with windblown hair, a loose scarf and a small leather satchel.',
   challenge:'How can one character respond to steering and gravity across different scenes?',
   flow:['Blender rig','GLB loader','Pose and wind','Live shading'],
   outcome:'Two independently simulated scarf tails follow the pilot’s turns. Pre-rendered poses keep the traveller visible if the model fails to load.',
   detail:'A Blender script shapes the hair, face and clothes. In the browser the traveller looks towards your cursor and walks the circumference of each world. A seated pose takes over after landing.',demo:'moth'},
  {name:'Globe renderer',category:'Computer graphics',art:'book',tech:['JavaScript','Canvas','GLSL'],
   summary:'A rotating globe with an illuminated night side and a separate cloud layer.',
   challenge:'How do you preserve the shape of the terminator when a browser cannot run a fragment shader?',
   flow:['Surface maps','View direction','Sun angle','Day and night'],
   outcome:'Earth remains rotatable in both renderers. The night map becomes visible as the surface moves away from the sun.',
   detail:'The graphics shader and the software renderer use the same day and night maps. On low-power devices a lookup table maps screen pixels to latitude and longitude.',demo:'earth'}
]
