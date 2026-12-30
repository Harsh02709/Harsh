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
  return <div className="contact">
    <p>{person.contact}</p>
    <div className="row"><a href={'mailto:'+person.email}><Mail/>{person.email}</a>
    <button onClick={copy} aria-label="Copy email" className="round">{copied==='Copied'?<Check/>:<Copy/>}</button></div>
    <span role="status">{copied}</span>
    <a href={person.linkedin} target="_blank" rel="noreferrer"><Linkedin/>LinkedIn<ExternalLink size={16}/></a>
    <a href={person.github} target="_blank" rel="noreferrer"><Github/>GitHub<ExternalLink size={16}/></a>
    <a href={person.resume} download><FileText/>{person.resumeLabel}</a>
  </div>
}

export function Stack(){
  return <dl className="stack">{competencies.map(([name,...items])=><div key={name}><dt>{name}</dt><dd>{items.join(' · ')}</dd></div>)}</dl>
}

export function About(){
  return <div className="about-copy">
    <p>{person.intro}</p>
    <p>{person.location}</p>
    <h3>Education</h3><p>{person.education}</p>
    <h3>Technical skills</h3><Stack/>
    <a className="primary" href={person.resume} download><FileText/>{person.resumeLabel}</a>
  </div>
}

export function Classic({open,explore}){
  return <main className="classic">
    <div className="classic-intro">
      <section>
        <span className="kicker">Hollow · {person.location}</span>
        <h1>Harsh Khatri<span>.</span></h1>
        <p>{person.intro}</p>
        <div className="direct"><a href={'mailto:'+person.email}>{person.email}</a><a href={person.github}>GitHub</a><a href={person.linkedin}>LinkedIn</a></div>
      </section>
      <aside><h2>Education</h2><p>{person.education}</p><button className="inline" onClick={()=>open('about')}>More about me</button></aside>
    </div>
    <div className="classic-body">
      <section><h2>Featured Work</h2>
      {projects.map((project,i)=><button className="brief" key={project.art} onClick={()=>open('projects',i)}>
        <strong>{project.name}</strong><span>{project.summary}</span><small>{project.tech.join('  /  ')}</small>
      </button>)}
      <div className="direct"><button className="inline" onClick={()=>open('lab')}>Project Archive</button><a className="inline" href={person.repositories}>All projects on GitHub</a></div></section>
      <section><h2>Technical skills</h2><Stack/>
        <h2>Contact</h2><p>{person.contact}</p>
        <div className="direct"><button className="primary" onClick={()=>open('contact')}>Get in touch</button><button className="ghost" onClick={explore}>Play Hollow</button></div>
      </section>
    </div>
  </main>
}
