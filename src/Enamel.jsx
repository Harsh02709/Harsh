import React from 'react'

// The upper and lower halves of the ring straddle the enamel sphere.
// Keep the icons as vectors so the inlays remain sharp at every zoom.
export function Enamel({planet=false}){
 const id=planet?'planet-gem':'folio-gem'
 return <svg aria-hidden="true" className="enamel" viewBox="0 0 40 40" fill="none">
  <defs>
   <radialGradient id={id} cx=".32" cy=".19" r=".88">
    <stop stopColor="#fffce5"/><stop offset=".23" stopColor={planet?'#c1f8ff':'#a16640'}/>
    <stop offset=".54" stopColor={planet?'#4e9cd2':'#57321d'}/><stop offset=".86" stopColor="#151625"/>
    <stop offset="1" stopColor={planet?'#efab71':'#4b2817'}/>
   </radialGradient>
   <linearGradient id={id+'-trim'} x2=".35" y2="1">
    <stop stopColor="#fff5ca"/><stop offset=".5" stopColor="#ebb37d"/><stop offset="1" stopColor="#b26335"/>
   </linearGradient>
  </defs>
  {planet?<g transform="rotate(-28 20 20)">
   <path d="M1 20a19 5 0 0 1 38 0" stroke="#ad633a" strokeWidth="2.6"/>
   <circle cx="20" cy="20" r="13.8" fill={'url(#'+id+')'} stroke="#bfd9ea" strokeWidth=".7"/>
   <path d="M1 20a19 5 0 0 0 38 0" stroke="#562e1f" strokeWidth="4"/>
   <path d="M1 19a19 5 0 0 0 38 0" stroke="#ffe2a9" strokeWidth="2.8"/>
  </g>:<g strokeLinejoin="round" stroke="#321b11" strokeWidth="1.5">
   <path d="M3 20l17 9 17-9v7L20 37 3 27Z" fill={'url(#'+id+'-trim)'}/>
   <path d="M3 14l17 9 17-9v7L20 31 3 21Z" fill="#f6cf9b"/>
   <path d="M3 12L20 3l17 9v4L20 26 3 16Z" fill={'url(#'+id+')'}/>
   <path d="M3 12l17 9 17-9M20 21v4" stroke="#ffdcac"/>
  </g>}
 </svg>
}
