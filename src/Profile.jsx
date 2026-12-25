import React,{useState} from 'react'
import {Mail, Github, Linkedin, FileText, Copy, Check, ExternalLink} from 'lucide-react'
import {person,competencies,projects} from './showcase'

export function Contact(){
  const [copied,setCopied]=useState('')
  async function copy(){
    try{await navigator.clipboard.writeText(person.email);setCopied('Copied')}
    catch{setCopied('Select the address to copy it')}
    setTimeout(()=>setCopied(''),3000)
  }
  function compose(e){
    e.preventDefault()
    const values=new FormData(e.currentTarget)
    const [name,email,message]=['name','email','message'].map(k=>String(values.get(k)).trim())
    window.location.href='mailto:'+person.email+'?subject='+encodeURIComponent('Portfolio enquiry from '+name)+'&body='+encodeURIComponent(message+'\n\n'+name+'\n'+email)
  }
  return <div className="contact">
    <p>I’m interested in software engineering internships and collaborations.</p>
    <div className="row"><a href={'mailto:'+person.email}><Mail/>{person.email}</a>
    <button onClick={copy} aria-label="Copy email" className="round">{copied==='Copied'?<Check/>:<Copy/>}</button></div>
    <span role="status">{copied}</span>
    <a href={person.linkedin} target="_blank" rel="noreferrer"><Linkedin/>LinkedIn<ExternalLink size={16}/></a>
    <a href={person.github} target="_blank" rel="noreferrer"><Github/>GitHub<ExternalLink size={16}/></a>
    <form onSubmit={compose}>
      <label>Your name<input autoComplete="name" name="name" required pattern=".*\S.*" maxLength={80}/></label>
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={220}/></label>
      <label>Message<textarea name="message" rows={4} required maxLength={900} onChange={e=>e.target.setCustomValidity(e.target.value.trim()?'':'Enter your message.')}/></label>
      <button className="primary" type="submit">Open email draft<Mail size={16}/></button>
      <small>Review and send in your email app.</small>
    </form>
  </div>
}

export function Stack(){
  return <dl className="stack">{competencies.map(([name,...items])=><div key={name}><dt>{name}</dt><dd>{items.join(' · ')}</dd></div>)}</dl>
}

export function About(){
  return <div className="about-copy">
    <p>{person.bio}</p>
    <h3>Backend engineering</h3>
    <p>For Orvyn, I tested how a document history should handle a lost response. A SQLite constraint lets a retry return the original record. The study also covers pagination and recovery after reopening the database.</p>
    <a className="inline" href={projects.find(p=>p.art==='orvyn').evidence} target="_blank" rel="noreferrer">Inspect the Node.js storage study</a>
    <h3>Independent development</h3>
    <p>I took Intergalacto-1 from level design and gameplay programming to a Steam release in July 2024. My work also includes web prototypes and a browser-based 3D renderer.</p>
    <h3>Engineering stack</h3><Stack/>
    <h3>Education</h3><p>{person.education}</p>
    <h3>Beyond code</h3><p>I’m drawn to animated films and the way lighting and camera movement tell a story. I explore that in Blender through character design and in Orbit through interactive landscapes.</p>
    <a className="primary" href={person.resume} target="_blank" rel="noreferrer"><FileText/>Résumé</a>
    <a className="credits" href="./NOTICE.txt" target="_blank" rel="noreferrer">Image credits and licences</a>
  </div>
}

export function Classic({open,explore}){
  return <main className="classic">
    <div className="classic-intro">
      <section>
        <span className="kicker">Software developer</span>
        <h1>Harsh Khatri<span>.</span></h1>
        <p>I focus on backend systems and full-stack development. I also build real-time graphics and published Intergalacto-1 independently on Steam.</p>
        <div className="direct"><a href={'mailto:'+person.email}>{person.email}</a><a href={person.github}>GitHub</a><a href={person.linkedin}>LinkedIn</a></div>
      </section>
      <aside><h2>Education</h2><p>{person.education}</p><button className="inline" onClick={()=>open('about')}>More about me</button></aside>
    </div>
    <div className="classic-body">
      <section><h2>Featured Work</h2>
      {projects.map((project,i)=><button className="brief" key={project.art} onClick={()=>open('projects',i)}>
        <strong>{project.name}</strong><span>{project.summary}</span><small>{project.tech.join('  /  ')}</small>
      </button>)}
      <div className="direct"><button className="inline" onClick={()=>open('lab')}>More Projects</button>
      <a className="inline" href={'mailto:'+person.email+'?subject=Smriti-Saathi'}>Discuss Smriti-Saathi</a></div></section>
      <section><h2>Backend engineering</h2><p>Orvyn’s storage study uses Node.js and SQLite to record access events. It covers retries, recipient isolation and pagination.</p><button className="inline" onClick={()=>open('projects',projects.findIndex(p=>p.art==='orvyn'))}>Read the case study</button><h2>Engineering stack</h2><Stack/><h2>Independent release</h2><p>Intergalacto-1 · 16 July 2024</p><a className="inline" href="https://store.steampowered.com/app/2990800/">View on Steam</a>
      <div className="direct"><button className="primary" onClick={()=>open('contact')}>Contact</button><button className="ghost" onClick={explore}>Explore space</button></div>
      </section>
    </div>
  </main>
}
