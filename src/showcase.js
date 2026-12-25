// Keep existing personal data and the project catalogue independent.
import {person as profile} from './data.js'

export const person={
  ...profile,
  intro:'I build backend systems and interactive 3D worlds. I shipped my first game, Intergalacto-1, on Steam.',
  resumeLabel:'Résumé'
}
export const companion={ name:'Moth',model:'./expedition.glb',poster:'./poses/idle.webp', wistful:'./poses/wistful.webp', seated:'./poses/sit.webp', fly:'./poses/pilot.webp', walk:'./poses/walk.webp', stride:'./poses/stride.webp' }
export const competencies=[
 ['Core systems','C++','Data structures','Algorithms','WebAssembly'],
 ['Backend','Node.js','SQL','SQLite','Express','PostgreSQL'],
 ['Web','JavaScript','TypeScript','React','HTML & CSS','Git'],
 ['Graphics','Unreal Engine','Blender','Three.js','WebGL','GLSL']
]
export const sections={projects:'Featured Work',lab:'More Projects',about:'About me',contact:'Contact'}
export const projects=[
  {name:'Intergalacto-1',category:'Published game',art:'game',tech:['Unreal Engine','3D art','Level design'],
   summary:'I built and published a survival horror game on Steam, from the first playable environments to release.',
   challenge:'How do you keep exploration tense when the player can’t see what is chasing them?',
   detail:'In Mystic Town, an unseen ghost changes the cost of stopping to search. The player needs clues and keys to keep moving. In the underground mode, guards and locked doors make the next threat visible.',
   flow:['Search the town','Collect clues and keys','Unlock a route','Escape the ghost'],
   outcome:'I released the game independently on 16 July 2024. Steam now lists it as ZERO: The Mystic Town.',
   link:'https://store.steampowered.com/app/2990800/',action:'View on Steam'},
  {name:'Orbit',category:'Interactive portfolio',art:'orbit',tech:['C++','WebAssembly','React','Three.js'],
   summary:'A browser renderer that streams nearby worlds while the portfolio stays accessible on a phone.',
   challenge:'How can a phone navigate hundreds of planets without loading every surface into memory?',
   detail:'A small atlas shows distant planets. As you approach, a worker builds textures from a repeatable seed. The renderer reuses a bounded set of nearby worlds and releases the rest. On browsers without WebGL, a CPU renderer projects the same terrain.',
   flow:['World seed','C++ in WebAssembly','Worker textures','WebGL or Canvas'],
   outcome:'The atlas build checked 272 distinct world previews. Each destination has a stable link, including all 256 fictional worlds.',
   decision:'A small preview appears first. Only nearby planets need high-resolution maps. Both rendering paths keep at most six detailed systems in their flight cache.',
   evidence:'https://github.com/Harsh02709/Harsh/blob/feature/orbital-portfolio/tools/atlas.mjs',evidenceTitle:'Atlas generator',
   link:'https://github.com/Harsh02709/Harsh/tree/feature/orbital-portfolio',action:'GitHub repository'},
  {name:'Orvyn',category:'Backend study',art:'orvyn',tech:['Node.js','SQLite','TypeScript','React'],
   summary:'A document access log that keeps each recipient’s history separate, even when a client retries a request.',
   challenge:'A document opens, the server records it and the response gets lost. How can the client retry without counting a second open?',
   detail:'The React demo holds events in memory. I built a separate Node.js storage prototype to test persistence. SQLite checks that a copy belongs to the document, then uses a unique key on document, copy and request to handle retries. A repeated key with a different action fails.',
   decision:'History is sorted by a database sequence. A reader can ask for the rows before the last sequence they saw. That keeps older pages stable while new events arrive.',
   flow:['Recipient copy','Request key','SQLite insert','History cursor'],
   outcome:'Five local tests passed. Sending the same event 100 times saved one row. A separate test closed and reopened the database and recovered the history.',
   evidence:'https://github.com/Harsh02709/Harsh/tree/feature/orbital-portfolio/studies/orvyn',evidenceTitle:'Storage code and tests',
   scope:'The live demo uses simulated data. The storage study runs locally and has no hosted API.',
   link:'https://github.com/Harsh02709/Orvyn',action:'GitHub repository',live:'https://harsh02709.github.io/Orvyn/'},
  {name:'Multiverse',category:'Procedural simulation',art:'memory',tech:['C++','JavaScript','WebAssembly'],
   summary:'A navigable system of 256 fictional destinations, built as part of Orbit.',
   challenge:'How do you keep a world recognizable from a distance, in orbit and on the surface?',
   detail:'A world ID selects the seed for its shape and landing conditions. The flight controller reconstructs only nearby sectors, then reserves screen space for each visible planet and its rings, starting with the closest.',
   flow:['Sector','Stable world ID','Orbital mesh','Landing site'],
   outcome:'The launch tests check all 272 starting positions on desktop and phone layouts. They also check that the twin giants and detached moons clear one another.',demo:'twins'}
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
   outcome:'The exported rig has 64,148 triangles. Two independently simulated scarf tails follow steering input. Offline renders preserve the poses on devices without WebGL.',
   detail:'A Blender script shapes the hair, face and clothes. In the browser the traveller looks towards your cursor and walks the circumference of each world. A seated pose takes over after landing.',demo:'moth'},
  {name:'Globe renderer',category:'Computer graphics',art:'book',tech:['JavaScript','Canvas','GLSL'],
   summary:'A rotating globe with independent clouds, city lights and a sunlit atmosphere.',
   challenge:'How do you preserve the shape of the terminator when a browser cannot run a fragment shader?',
   flow:['Surface maps','View direction','Sun angle','Day and night'],
   outcome:'Earth remains rotatable in both renderers. The night map becomes visible as the surface moves away from the sun.',
   detail:'The graphics shader and the software renderer use the same day and night maps. On low-power devices a lookup table maps screen pixels to latitude and longitude.',demo:'earth'}
]
