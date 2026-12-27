import {projects} from './showcase.js'

const [game,orbit,orvyn]=projects
const code=orbit.link.replace('/tree/','/blob/')

// Add a record for a new piece. The index, standalone page, old hash
// redirects and adjacent works use this order. Keep published ids stable.
export const works=[
  {
    id:'town',title:'The Mystic Town',kind:'Game',cover:'./folio/town.webp',
    heading:'ZERO: The Mystic Town',medium:'Unreal Engine · Survival horror',
    film:'town',alt:'A locked door and an underground passage from my Steam trailer.',
    text:['How long would you spend looking for a key if you couldn’t see what was chasing you?',
      'I built the town, programmed the game and released it on Steam as Intergalacto-1 on 16 July 2024.'],
    links:[['View on Steam',game.link],['Game design','?play#projects/game']],
    details:[['Designing the chase',game.detail],['Release history',game.outcome]]
  },
  {
    id:'orbit',title:'Orbit',kind:'WebGL',cover:'./folio/eclipse.webp',
    medium:'C++ · WebAssembly · Three.js',
    film:'eclipse',alt:'A traveller watches a solar eclipse above a sea of clouds.',
    text:['Follow Moth from Earth to Saturn’s rings, or set out for one of 256 fictional worlds.',
      'My renderer grows each landscape from a seed and keeps only nearby worlds in detail.'],
    links:[['Play Orbit','?play#launch/2'],['Fly the rings','?play#rings/5'],['Star map','?play#map'],
      ['Inside the renderer','?play#projects/orbit'],['Source',orbit.link]],
    details:[['Drawing distant worlds',orbit.detail],['The memory budget',orbit.decision]]
  },
  {
    id:'orvyn',title:'Orvyn',kind:'Backend',cover:'./covers/orvyn.webp',
    medium:'Node.js · SQLite · TypeScript',diagram:true,
    alt:'One hundred identical requests converge on a single saved row.',
    text:['A document opens. The server records the event, but the reply gets lost. Should a retry count as a second read?',
      'I keyed each event by document, recipient copy and request. The storage study runs locally. The separate React demo simulates events.'],
    links:[['Case study','?play#projects/orvyn'],['Storage code',orvyn.evidence],['Tests',code+'/tests/journal.test.js'],['Simulated demo',orvyn.live]],
    details:[['Ordering the log',orvyn.decision],['Testing duplicate requests',orvyn.outcome]]
  },
  {
    id:'book',title:'Emptyness of the Darkness',kind:'Novel',cover:'./folio/iris.webp',
    medium:'Novel in progress',image:'./folio/wanderer.webp',
    alt:'A lone traveller beneath a ringed moon.',
    text:['Every planet has one prodigy. On Earth, a boy is being helped toward that title by a guardian whose loyalty belongs to someone else.']
  },
  {
    id:'bloom',title:'Night Bloom',kind:'Sculpture',cover:'./folio/bloom.webp',
    medium:'Interactive sculpture · Short film',film:'bloom',interactive:true,
    alt:'A flower made of points of light opens over water.',
    text:['The first flower grew from 48,000 points in a Python script. In the live version, letters from its name curl into petals.',
      'Drag to turn the flower. Use the plus and minus controls to open and close it.'],
    links:[['Full film','./films/bloom.mp4'],['Source',code+'/src/bloom.js']]
  }
]

export const workURL=id=>'?work='+encodeURIComponent(id)
export const lookup=id=>works.find(item=>item.id===id)
export function workIndex(collection=works,visible=5){
  const row=({id,title,kind,cover})=>{
    const novel=id==='book'
    const image=`<img width="100" height="64" src="${cover}" alt="" loading="lazy">`
    return `<a class="work-link${novel?' novel':''}" href="${workURL(id)}" target="_blank" rel="noopener">
      ${novel?`<div class="ink" aria-hidden="true">${image}</div><canvas aria-hidden="true"></canvas>`:image}
      <span>${novel?title.replace('the Darkness','<em>the Darkness</em>'):title}</span><small>${kind}</small>
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 21 20 4M4 4h16v16"/></svg>
      <span class="sr">Opens in a new tab</span>
    </a>`
  }
  const other=collection.slice(visible)
  return collection.slice(0,visible).map(row).join('')+(other.length?
    `<details class="more-work"><summary>More work (${other.length})</summary>${other.map(row).join('')}</details>`:'')
}
