import {person} from './data.js'
export {person}
export const companion={ name:'Moth',model:'./expedition.glb',poster:'./poses/idle.webp', wistful:'./poses/wistful.webp', seated:'./poses/sit.webp', fly:'./poses/pilot.webp', walk:'./poses/walk.webp', stride:'./poses/stride.webp' }
export const competencies=[
 ['Languages','C','C++','JavaScript','TypeScript','SQL'],
 ['Systems','Data structures and algorithms','Multithreading','System design','WebAssembly'],
 ['Frontend','HTML5','CSS3','DOM','Bootstrap','React','React Hooks'],
 ['Backend','Node.js','Express','Spring Boot','REST APIs','Authentication','PostgreSQL','SQLite'],
 ['Graphics','Three.js','WebGL','GLSL','Unreal Engine','Blender'],
 ['Tools','Git','GitHub','npm','Linux','Bash','QEMU','Automated testing','CI/CD']
]
export const sections={projects:'Featured Work',lab:'Project Archive',about:'About me',contact:'Contact'}
const github=slug=>person.github+'/'+slug
const ink=name=>'./folio/ink-'+name+'.webp'

// One ordered catalogue for the home index, work pages, Classic and Orbit.
// Keep id (public page) and art (panel route) stable when changing a title.
export const projects=[
  {id:'town',art:'game',name:'ZERO: The Mystic Town',kind:'Game',category:'Survival horror',cover:ink('town'),
   tech:['Unreal Engine','Gameplay programming','Level design','3D art'],
   alt:'The town and its underground passage in the Steam trailer.',film:'town',poster:'./folio/town.webp',
   summary:'Previously known as Intergalacto-1. I built and published this survival horror game solo on Steam.',
   challenge:'How long would you spend looking for a key if you couldn’t see what was chasing you?',
   detail:'In the town, an unseen ghost follows you as you search for clues. Underground, you can see the guards. Now the challenge is to find a route through locked doors without crossing their path.',
   flow:['Search the town','Collect clues','Unlock a route','Escape'],
   outcome:'I designed the levels, made the 3D environments and programmed the gameplay. I released the game on 16 July 2024.',
   link:'https://store.steampowered.com/app/2990800/',action:'View on Steam'},
  {id:'book',art:'novel',name:'Emptyness of the Darkness',kind:'Novel',category:'Novel in progress',
   cover:'./folio/iris.webp',image:'./folio/wanderer.webp',alt:'A lone traveller beneath a ringed moon.',
   tech:['Fiction','Worldbuilding'],
   summary:'Every planet has one prodigy. On Earth, a boy is being helped toward that title by a guardian whose loyalty belongs to someone else.',
   status:'In progress',action:'Open cover'},
  {id:'yutios',art:'yutios',name:'YutiOS',kind:'Operating system',category:'x86-64 operating system',cover:ink('system'),
   tech:['C17','C++17','x86-64 assembly','QEMU'],alt:'An exploded view of three circuit layers inside a processor.',
   summary:'An x86-64 operating system that boots from a live ISO into a desktop with eight native apps.',
   challenge:'What happens between a keystroke in Notes and a search result on the desktop?',
   detail:'The kernel queues input from the keyboard. The window manager sends it to the active app. Saving a note updates the in-memory filesystem and its search index together.',
   decision:'The kernel and drivers use C and assembly. The desktop, renderer and filesystem use C++. Five bundled programs run in separate address spaces.',
   outcome:'Boot the ISO in QEMU, save a note and search for a word in it. The file stays in RAM unless you use the optional snapshot disk.',
   flow:['Limine boot','Kernel and drivers','Window manager','Desktop apps'],
   link:github('YutiOS-v2'),action:'View on GitHub',evidence:github('YutiOS-v2')+'/releases/tag/v0.1.1',evidenceTitle:'ISO release',
   live:github('YutiOS-v2')+'/blob/main/docs/Yuti-OS-Tour.mp4',liveTitle:'Watch the QEMU demo'},
  {id:'checkit',art:'checkit',name:'CheckIT',kind:'Software',category:'Release validation',cover:ink('checks'),
   tech:['C++20','Multithreading','REST APIs','SQLite','React','Three.js','Playwright','CI/CD'],
   alt:'A magnifying glass catches a fault in a circuit board.',
   summary:'CheckIT compares two versions of an API or website and recommends whether to ship the change or block it.',
   challenge:'A release still returns a successful response, but an item ID has changed from a number to a string. Would the client catch it?',
   detail:'The local app accepts supported ZIP uploads or GitHub revisions. It runs the same checks against both versions, looking for API changes, slow requests, visual differences, accessibility issues and reliability failures.',
   decision:'The C++ controller queues comparisons separately from HTTP requests. Running one workload at a time keeps competing jobs from distorting the measurements. SQLite stores the evidence behind each decision.',
   outcome:'In the recorded examples, an inventory endpoint changes the type of an ID and a booking page loses contrast. A screenshot difference alone is advisory. Missing evidence can leave a run inconclusive.',
   flow:['Two versions','Shared test plan','Compare evidence','Release decision'],
   link:github('CheckIT'),action:'View on GitHub',live:'https://harsh02709.github.io/CheckIT/',liveTitle:'Explore recorded runs',
   evidence:github('CheckIT')+'/blob/main/docs/ARCHITECTURE.md',evidenceTitle:'Architecture'},
  {id:'hollow',art:'orbit',name:'Hollow',kind:'Portfolio',category:'Interactive portfolio',cover:ink('hollow'),
   tech:['Three.js','WebGL','GLSL','React','C++','WebAssembly'],alt:'A ring of light spiralling into a black hole.',
   summary:'My portfolio and its playable space explorer, Orbit. Fly between 16 real destinations and 256 fictional worlds.',
   challenge:'How can a phone explore hundreds of planets without keeping all their textures in memory?',
   detail:'Distant worlds share a small texture atlas. A worker builds detailed maps as you approach. A fixed seed gives each world the same landscape every time you return.',
   decision:'The flight cache holds at most six detailed systems. A Canvas renderer takes over when WebGL is unavailable.',
   outcome:'Each world has a direct link. You can return to the same landing site or switch to the text portfolio at any time.',
   flow:['World seed','C++ in WebAssembly','Worker textures','WebGL or Canvas'],
   link:person.site,action:'Visit Hollow'},
  {id:'planit',art:'planit',name:'PlanIT',kind:'In development',category:'In development',cover:ink('plan'),
   alt:'A drafting compass over an unrolled plan.',tech:[],status:'In development',
   summary:'A project planning tool I’m building.',link:github('PlanIT'),action:'View on GitHub'}
]

// Append a record here to extend the archive. A private or unreleased
// project can omit its external link and still open a local detail page.
export const experiments=[
  {id:'orvyn',art:'orvyn',name:'Orvyn',category:'Document security',cover:ink('letters'),
   alt:'An engraved envelope with a wax seal.',tech:['TypeScript','React','Tailwind CSS'],
   summary:'I led the team behind Orvyn, a prototype for tracing document copies back to individual recipients.',
   detail:'The demo follows a document from distribution to a recipient’s access history. Open a copy to see its simulated events in the audit log.',
   flow:['Document','Recipient copy','Access event','Audit log'],
   role:'Team lead · Smart India Hackathon 2026 · SIH26237',
   link:github('Orvyn'),action:'View on GitHub',live:'https://harsh02709.github.io/Orvyn/'},
  {id:'careobrain',art:'careobrain',name:'CareOBrain',category:'Memory games',cover:ink('care'),
   alt:'A tree growing from interlocking puzzle pieces.',tech:[],
   summary:'A collection of memory games for older adults living with dementia, originally called Smriti Saathi.',
   detail:'I led Team Atlas through research, planning and game design for the Smart India Hackathon challenge on memory and everyday recall.',
   role:'Team lead · Smart India Hackathon 2026 · SIH26003',
   link:github('CareOBrain'),action:'Project on GitHub'},
  {id:'life454b',art:'life454b',name:'Life4.54B',category:'Earth history',cover:ink('life'),
   alt:'An ammonite fossil embedded in layers of stone.',tech:[],
   summary:'A project about the 4.54 billion years of Earth’s history.',status:'In development',action:'Open artwork'}
]
