import React from 'react'
import {X} from 'lucide-react'
import {sections} from './showcase'
import {Contact,About} from './Profile'
import {Projects} from './Projects'

export function Panel({page,open,go,close,initial,onSelect}){
  return <div className="info-panel">
    <div className="row"><h2>{sections[page]}</h2><button className="round" onClick={close} aria-label="Close panel"><X/></button></div>
    <div className="tabs">
    {Object.entries(sections).map(([k,value],i)=>
      <button key={k} aria-pressed={page===k} onClick={()=>open(k)}>{['Featured Work','More Projects','About','Contact'][i]}</button>)}
    </div>
    <div className="panel-content" key={page}>
      {page==='about'?<About/>:page==='contact'?<Contact/>:<Projects onSelect={onSelect} initial={initial} lab={page==='lab'} go={go}/>}
    </div>
  </div>
}
