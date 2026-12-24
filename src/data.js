// Content is independent of the renderer. Paths work under a GitHub Pages subdirectory.
export const person = {
  name: 'Harsh Khatri',
  focus: 'Software Developer',
  intro: 'I build software with C++ and JavaScript. My work spans backend development and interactive 3D.',
  location: 'Jabalpur, India',
  email: 'harshhh027@gmail.com',
  linkedin: 'https://www.linkedin.com/in/harshkhatri27',
  github: 'https://github.com/Harsh02709',
  resume: './Harsh-Khatri.pdf',
  resumeLabel: 'Sample résumé',
  bio: 'I’m a computer science student in Jabalpur, India. I like problems where a small change in code has a visible effect, whether that’s the way a character moves or how quickly a service responds.',
  education: 'B.Tech in Computer Science & Engineering, Gyan Ganga Institute of Technology and Sciences, Jabalpur. Expected graduation in 2028.',
  skills: ['C++','JavaScript','React','Node.js','Express','REST APIs','PostgreSQL','Git','Blender','Unreal Engine']
}
export const companion={ name:'Moth',model:'./moth.glb',poster:'./moth.webp', wistful:'./wistful.webp', seated:'./sit.webp', fly:'./pilot.webp', walk:'./step.webp', stride:'./stride.webp' }
export const sections={projects:'Major projects',lab:'Minor projects',about:'About me',contact:'Contact'}
export const projects=[
  {name:'Orbit',category:'Web application',art:'orbit',tech:['C++','WebAssembly','React','Three.js'],
   summary:'The space explorer you’re in. A small C++ module creates terrain for hundreds of worlds inside your browser.',
   detail:'Each planet has a numerical seed. The renderer uses that seed to rebuild the surface when you return. A separate 2D landscape appears on landing, and the project pages work even if 3D graphics are unavailable.',
   link:'https://github.com/Harsh02709/Harsh/tree/feature/orbital-portfolio',action:'GitHub repository'},
  {name:'Intergalacto-1',category:'Released on Steam',art:'game',tech:['Unreal Engine','Gameplay','3D art'],
   summary:'I developed and published a survival horror game set in a mysterious town and the underground worlds beneath it.',
   detail:'As the solo developer I handled gameplay programming, 3D art, level design and the Steam release. The game shipped in July 2024.',
   link:'https://store.steampowered.com/app/2990800/Intergalacto1/',action:'View on Steam'},
  {name:'Multiverse',category:'Procedural simulation',art:'memory',tech:['C++','JavaScript','WebAssembly'],
   summary:'A navigable system of 256 fictional destinations, built as part of Orbit.',
   detail:'A stable seed determines the terrain, silhouette and landing view for each world. Free flight rebuilds nearby sectors as you move. Try the paired giants to see two overlapping sets of rings.',demo:'twins'}
]
export const experiments=[
  {name:'Terrain lab',category:'Procedural graphics',art:'terrain',tech:['C++','WebAssembly'],
   summary:'Jump between generated planets to see how a single seed changes elevation, coastlines and colour.',
   detail:'The terrain combines multiple layers of noise, from the shape of the continents to the texture of a coastline. A periodic blend keeps the map continuous at the seam.',demo:'world'},
  {name:'Moth',category:'Character study',art:'moth',tech:['Blender','Python','Three.js'],
   summary:'An original traveller with windblown hair, a loose scarf and a small leather satchel.',
   detail:'A Blender script shapes the hair, face and clothes. In the browser the traveller looks towards your cursor and walks the circumference of each world. A seated pose takes over after landing.',demo:'moth'},
  {name:'Globe renderer',category:'Computer graphics',art:'book',tech:['JavaScript','Canvas','GLSL'],
   summary:'A rotating globe with an illuminated night side and a separate cloud layer.',
   detail:'The graphics shader and the software renderer use the same day and night maps. On low-power devices a lookup table maps screen pixels to latitude and longitude.',demo:'earth'}
]



