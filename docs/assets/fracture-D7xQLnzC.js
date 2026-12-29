function q(t,f){return`<g transform="translate(${t} 171) scale(${f} 1)">
    <path d="M-27 -24Q-8 -29 14 -34Q-2 -26 -27 -24" fill="#241f34"/>
    <path d="M-28 -10Q-14 -28 15 -14L22 -6Q5 -17 -28 -10" fill="#998caa"/>
    <g class="lid">
      <path d="M-26 -10Q3 -22 21 0Q19 13 0 16Q-20 17 -26 -10" fill="#f3f8ff"/>
      <g clip-path="url(#lashCut)"><g transform="scale(${f} 1)"><g class="iris-shift">
        <circle r="15.2" fill="#101225"/>
        <circle r="13.6" fill="url(#ice)"/>
        <circle r="10" fill="none" stroke="#b6f7ff" stroke-opacity=".68" stroke-width=".8" stroke-dasharray=".8 2.3"/>
        <ellipse rx="5" ry="8.2" fill="#060915"/>
        <path d="M-10 5Q0 20 10 5Q0 15 -10 5" fill="#f2ffff"/>
        <circle cx="-5.1" cy="-5.2" r="3.75" fill="white"/>
        <circle cx="5" cy="3" r="1.7" fill="white"/>
      </g></g></g>
      <path d="M-32 -17L-25 -14L-32 -23Q-24 -17 -16 -18Q10 -24 22 1Q6 -17 -21 -9Q-22 4 -16 8Q-25 4 -29 -11L-36 -17Z" fill="#090a17"/>
      <path d="M-15 12Q-4 19 10 14M-14 13L-17 16M-10 14L-11 17" fill="none" stroke="#452f47" stroke-width="1.4"/>
    </g>
    <path d="M-16 21l-3 6m9 -6l-4 7m9 -6l-3 5" stroke="#a7819d" fill="none" stroke-width="1"/>
  </g>`}const Y=`<defs>
  <linearGradient id="night" x2=".37" y2="1">
    <stop stop-color="#172338"/><stop offset=".23" stop-color="#0b101d"/><stop offset=".66" stop-color="#030408"/><stop offset="1" stop-color="#111421"/>
  </linearGradient>
  <linearGradient id="skin" x1=".42" x2=".59" y2="1">
    <stop offset=".32" stop-color="#4f4468"/><stop offset=".56" stop-color="#c8c1d7"/><stop offset=".61" stop-color="#f4eaeb"/><stop offset="1" stop-color="#d4cfe2"/>
  </linearGradient>
  <linearGradient id="ice" x2="0" y2="1">
    <stop stop-color="#171c3e"/><stop offset=".48" stop-color="#5a889e"/><stop offset=".84" stop-color="#beffff"/><stop offset="1" stop-color="#5da7ea"/>
  </linearGradient>
  <linearGradient id="edge" x2=".1" y2="1">
    <stop stop-color="#0d111c"/><stop offset=".27" stop-color="#5b82a1"/><stop offset=".4" stop-color="#e9ffff"/><stop offset=".7" stop-color="#41587b"/><stop offset="1"/>
  </linearGradient>
  <clipPath id="lashCut"><path d="M-26 -10Q3 -22 21 0Q19 13 0 16Q-20 17 -26 -10"/></clipPath>
</defs>`,A=`<svg viewBox="0 0 300 400" class="visitor-cel" xmlns="http://www.w3.org/2000/svg">
  ${Y}
  <g class="lean">
    <g fill="url(#night)" stroke="url(#edge)" stroke-width="1.7">
      <path d="M52 375Q119 320 91 206Q40 88 126 54Q205 19 250 103C304 194 214 233 283 345Q241 335 230 275Q217 330 263 377Q169 352 166 295L112 390Z"/>
      <path d="M81 267Q110 260 141 255L171 231L191 265C248 270 235 311 220 357Q205 392 136 381L36 355Z"/>
    </g>
    <path fill="#8b849f" d="M134 216L185 223L178 279L137 297L101 263L129 253Z"/>
    <path fill="#d6d5e2" d="M132 286L101 245Q86 249 78 266L122 317Z M132 286Q169 278 187 249L199 271L155 315Z"/>
    <path d="M63 265L118 325L138 366L157 315L215 269" stroke="#687590" stroke-width="3" fill="none"/>
    <path d="M64 272L116 332L138 373L162 320L215 277" stroke="#323e59" stroke-width="2" fill="none"/>
    <path d="M137 294Q110 272 104 289L101 321L133 307L167 324L170 285Q168 275 137 294" fill="#181c31" stroke="#485063"/>
    <path d="M137 285L147 297L135 311L126 296Z" fill="#95b9ce"/><path d="M137 289L144 297L135 306L130 296Z" fill="#213749"/>
    <g class="head-turn">
      <path fill="url(#night)" stroke="url(#edge)" stroke-width="2" d="M90 192C52 98 96 40 167 36Q233 20 265 93Q292 174 249 243L191 263L99 254Z"/>
      <path d="M116 182C81 152 85 207 117 211L126 205" fill="#b0a5c4" stroke="#51445f"/>
      <path d="M108 121C119 63 233 75 254 118L248 191Q243 214 219 232Q196 252 184 252Q171 251 147 231C121 211 110 201 108 121" fill="url(#skin)" stroke="#302441" stroke-width="2"/>
      <path d="M117 132L123 200L161 240L146 231Q110 203 110 181Z M211 112L251 143L244 194L233 218L237 166L220 154L222 162L195 139Z" fill="#776682" opacity=".57"/>
      <path d="M245 175Q246 207 223 226L212 236" fill="none" stroke="#faffff" stroke-width="3"/>
      <g class="glance">
        ${q(150,1)}${q(219,-1)}
        <path d="M186 186L182 199L188 201" fill="#95849b"/>
        <path d="M184 190l2 6" stroke="#fff" stroke-width="2.2"/>
        <g class="hush">
          <path d="M178 217Q186 212 193 216Q186 220 178 217" fill="#5b435b"/>
          <path d="M184 221L189 221" stroke="#fff" stroke-width="2"/>
        </g>
        <g class="grin">
          <path d="M161 210Q180 221 208 207C204 217 196 230 186 230Q172 228 161 210Z" fill="#20172c"/>
          <path d="M165 212Q183 222 205 210Q187 228 165 212" fill="#fff"/>
          <path d="M177 225Q185 221 194 225Q186 233 177 225" fill="#bda6cb"/>
          <path d="M158 207l5 6m43 -4l4 -5" stroke="#503151" stroke-width="1.2"/>
        </g>
      </g>
      <path fill="url(#night)" d="M86 188C61 96 104 43 163 44Q233 25 260 100L264 182L243 148Q238 136 235 115L234 150L216 135L215 143Q203 131 197 113Q199 143 181 168Q183 129 169 105Q167 134 141 154L150 123L129 151L130 136Q113 186 86 188"/>
      <path fill="#050609" d="M153 68Q129 119 131 198Q103 181 111 136Q86 206 121 288C75 234 79 152 93 114L73 133Q103 71 153 68 M232 80C277 115 236 226 249 268Q233 241 244 160L254 202Q248 109 232 80"/>
      <path d="M173 53Q88 69 113 164Q114 124 136 101L124 134Q147 113 153 82L145 99L151 76Q169 114 154 139Q180 100 173 53M177 60Q228 80 232 126L229 94L260 129Q240 56 177 60" fill="#111727"/>
      <path d="M97 153Q100 77 164 55M167 59Q121 85 135 156M181 64Q211 106 191 169M184 54Q236 65 244 142M240 101Q274 128 258 181M161 52C212 5 240 50 246 71" fill="none" stroke="#38425c" stroke-width="1.45"/>
      <path d="M96 90L117 71L108 84L143 71L126 83L139 81L123 88L124 86L104 99L106 90Z M202 72L225 79L222 73L237 82L227 67L245 85L247 82L259 105L237 89L243 99L217 83Z" fill="#445574" opacity=".73"/>
      <path d="M150 38Q222 15 252 73M263 93Q282 142 258 194M268 126Q281 154 270 174M195 48Q249 40 271 110" stroke="#98d3de" stroke-width="1.65" fill="none"/>
      <g class="locks">
        <path d="M114 134Q88 214 119 258Q82 222 91 156 M245 125Q278 174 251 240C235 289 267 327 284 332Q253 307 268 209Q250 254 264 272Q249 253 272 175Q281 136 245 125" fill="url(#night)"/>
        <path d="M258 119C289 210 221 251 279 309M261 123C305 212 234 232 290 280M125 108Q69 194 135 250" stroke="url(#edge)" stroke-width="1.7" fill="none"/>
      </g>
      <g fill="#ceeaf7" transform="translate(116 115) rotate(-22)">
        <path d="M0 -20L3 -4L14 0L3 3L0 22L-3 4L-14 0L-3 -3Z"/>
        <path d="M14 -2L16 7L24 9L16 11L14 20L12 11L5 9L12 7Z"/>
        <circle cx="1" r="3.2" fill="#417697"/>
      </g>
      <path d="M119 158Q109 244 159 257M219 98Q254 154 225 220" stroke="#161123" stroke-width="1.8" fill="none"/>
    </g>
  </g>
</svg>`,G=`<svg class="grip" viewBox="0 0 300 400" xmlns="http://www.w3.org/2000/svg">
  <g fill="#a598b5" stroke="#352947" stroke-width="1.8">
    <path d="M59 299Q91 270 77 220Q54 221 51 253Z"/>
    ${[0,1,2,3].map(t=>`<g transform="translate(0 ${t*14}) rotate(${t*4-7} 61 230)">
      <path d="M81 224Q68 216 ${45+t*2} 226L${31+t*3} 242Q${28+t*3} 251 ${40+t*3} 249L54 238L76 235Q89 232 81 224Z"/>
      <path d="M80 227Q74 219 ${47+t*2} 228L${35+t*3} 242L53 232L73 230Z" fill="#e6e3f2" stroke="none"/>
      <path d="M${34+t*3} 244l5 -7l4 3l-5 6Z" fill="#202339"/>
    </g>`).join("")}
  </g>
</svg>`;function Z(t){let f="";for(let o=0;o<9;o++){const r=[];for(let e=0;e<=44;e++){const a=e*Math.PI/44+(t?Math.PI:0),s=Math.sin(a),i=166+o*3+Math.sin(o*29+a*7)*1.7,n=1/(1+.21*s);r.push((72+s*(32+o*2.7)*n+5*Math.cos(a+o*.4)).toFixed(1)+","+(200+i*Math.cos(a)*n).toFixed(1))}f+=`<polyline points="${r.join(" ")}" opacity="${1-o*.099}" stroke-dasharray="${o?1+o*2+" "+(3+o*2):"none"}"/>`}return`<svg viewBox="0 0 300 400" class="portal-rim ${t?"near":"far"}" fill="none"><g stroke="url(#edge)" stroke-width="1.6">${f}</g></svg>`}function T(){return`<div class="visitor"><div class="threshold">
    <div class="abyss"></div>${Z(!1)}
    <div class="peeking">${A}</div>
    ${Z(!0)}${G}
  </div></div>`}function X(t,f,o){const r=s=>t.querySelector(s);function e(s,i,n,L,l="ease-in-out"){for(const c of t.querySelectorAll(s))f(c,i,{delay:n,duration:L,easing:l,fill:"both"})}const a=[0,1,1,0].map((s,i)=>({opacity:s,offset:[0,.12,.89,1][i]}));if(e(".visitor",a,0,5010),!o){e(".threshold",[{transform:"scale(.04,.05) rotateY(65deg)"},{transform:"scale(.09,.77) rotateY(39deg)",offset:.056},{transform:"scale(1,1) rotateY(-5deg)",offset:.17},{transform:"scale(1,1) rotateY(5deg)",offset:.85},{transform:"scale(.035,.95) rotateY(40deg)",offset:.967},{transform:"scale(.01,.01) rotateY(75deg)"}],0,4920);for(const[s,i]of t.querySelectorAll(".portal-rim g").entries())f(i,[{strokeDashoffset:0},{strokeDashoffset:s?172:-172}],{duration:4900});e(".grip",[{opacity:0,transform:"translate3d(-27px,12px,0) rotate(18deg) scale(.65)"},{opacity:1,transform:"translate3d(0,0,23px) rotate(0deg) scale(1)",offset:.1},{opacity:1,transform:"translate3d(0,5px,23px) rotate(2deg) scale(1)",offset:.9},{opacity:0,transform:"translate3d(-24px,33px,1px) rotate(-11deg) scale(.74)"}],490,3990),e(".visitor-cel",[{transform:"translateX(-91%) rotateY(45deg)"},{transform:"translateX(-21%) rotateY(20deg)",offset:.18},{transform:"translateX(-6%) rotateY(5deg)",offset:.34},{transform:"translateX(0%) rotateY(0deg)",offset:.64},{transform:"translateX(-3%) rotateY(-7deg)",offset:.8},{transform:"translateX(-94%) rotateY(47deg)"}],710,3680),e(".head-turn",[{transform:"rotate(23deg)"},{transform:"rotate(13deg)",offset:.39},{transform:"rotate(18deg)",offset:.53},{transform:"rotate(-4deg)",offset:.65},{transform:"rotate(-6deg)",offset:.83},{transform:"rotate(16deg)"}],680,3650),e(".locks",[{transform:"rotate(-5deg)"},{transform:"rotate(3deg)"},{transform:"rotate(-8deg)"},{transform:"rotate(6deg)"}],860,3520),e(".glance",[{transform:"translate(3px,2px)"},{transform:"translate(-1px,0)"}],2150,135),e(".iris-shift",[{transform:"translate(6px,3px)"},{transform:"translate(0,0)"}],2140,140),e(".lid",[{transform:"scaleY(1)"},{transform:"scaleY(.03)"},{transform:"scaleY(1)"}],2050,238),e(".hush",[{opacity:1},{opacity:0}],2780,90),e(".grin",[{opacity:0,transform:"scale(.2,.04)"},{opacity:1,transform:"scale(1,1)"}],2780,265),f(r(".abyss"),[{opacity:.76},{opacity:1},{opacity:.75},{opacity:1},{opacity:.77}],{duration:4620})}}const g={top:510,black:1780,book:1900,visitor:4900,restore:9940,done:10350};function C(t,f,o){return Array.from({length:13},(r,e)=>{const a=e/12,s=f*a*a-36*a*(1-a);return{transform:"perspective(850px) translate3d("+t*a+"px,"+s+"px,0) rotate("+o*a+"deg) rotateX("+o*.63*a+"deg)",opacity:a>.82?(1-a)/.18:1}})}function F(t,f,o,r,e){const a=Math.min(1,Math.sqrt(46e4/(o*r))),s=o<r,i=o*(s?.51:.71),n=r*(s?.3:.46),L=[[0,0],[o*.45,0],[o*.73,0],[o,0],[o,r*.43],[o,r*.68],[o,r],[o*.58,r],[o*.29,r],[0,r],[0,r*.45],[0,r*.15],[0,0]];for(let l=0;l<L.length-1;l++){const[c,d]=L[l],[h,k]=L[l+1],m=Math.min(c,h,i),v=Math.min(d,k,n),b=Math.max(c,h,i)-m,x=Math.max(d,k,n)-v,Q=document.createElement("canvas");Q.width=Math.ceil(b*a),Q.height=Math.ceil(x*a);const p=Q.getContext("2d");if(!p)break;p.setTransform(a,0,0,a,-m*a,-v*a),p.moveTo(i,n),p.lineTo(c,d),p.lineTo(h,k),p.closePath(),p.clip(),p.drawImage(f,0,0,o,r),p.strokeStyle=l%3?"#8dd9ff52":"#fcfbddaa",p.lineWidth=1.7,p.stroke(),Object.assign(Q.style,{left:m+"px",top:v+"px",width:b+"px",height:x+"px"}),t.append(Q),e(Q,C((c+h-2*i)*.19,r-v+b+170,Math.sin(l*19+2)*52),{duration:780+l%3*58,delay:l%4*49,fill:"both"})}for(let l=0;l<22;l++){const c=document.createElement("i");c.style.left=i+Math.sin(l*12)*o*.2+"px",c.style.top=n+Math.cos(l*14)*r*.2+"px",t.append(c),e(c,C(Math.sin(l*39)*o*.6,r*1.44,240+Math.cos(l*5)*250),{duration:540+l%6*74,delay:l%5*28,fill:"forwards"})}}function j(t,f,o){const r=t.querySelector(".universe"),e=document.createElement("div");if(e.className="shards",e.setAttribute("aria-hidden","true"),t.prepend(e),o)r.dispatchEvent(new CustomEvent("break-freeze")),f(t,[{opacity:1},{opacity:0}],{duration:460,fill:"forwards"});else{const a=innerWidth,s=innerHeight,i=document.createElement("canvas"),n=Math.min(1,Math.sqrt(46e4/(a*s)));i.width=Math.ceil(a*n),i.height=Math.ceil(s*n);const L=i.getContext("2d");if(r.dispatchEvent(new CustomEvent("break-freeze",{detail:{snapshot:i}})),L&&!i.dataset.painted){const c=r.querySelector("img");if(c?.naturalWidth){const d=c.getBoundingClientRect();L.drawImage(c,d.left*n,d.top*n,d.width*n,d.height*n)}}L&&F(e,i,a,s,f),t.querySelectorAll("header a,.roles,h1>span,.actions a,.descend,.blue-guide").forEach((c,d)=>{const h=d%2?1:-1,k=C(h*(18+d*5),s*1.38+160,h*(17+d*3));f(c,k,{duration:720+d%3*84,delay:d*73%264,fill:"forwards",composite:"add"})})}document.documentElement.classList.add("breaking")}function P(t,f,o){const r=matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)").matches,e=document.createElement("div"),a=document.documentElement,s=[],i=new AbortController,n={signal:i.signal},L=performance.now(),l=t.querySelector(".break")?.matches(":focus-visible");let c,d;const h=(u,M,y)=>s.push(u.animate(M,y));function k(){a.classList.remove("breaking"),t.querySelector(".shards")?.remove();for(const u of s)u.cancel();s.length=0,t.querySelector(".universe").dispatchEvent(new Event("break-release")),t.style.visibility=""}function m(){i.signal.aborted||(i.abort(),clearTimeout(d),cancelAnimationFrame(c),f?.pause(),$||k(),e.remove(),t.inert=!1,l&&t.querySelector(".signet")?.focus({preventScroll:!0}),o())}const v=scrollY;let b=!1,x=!1,Q=!1,p=!1,$=!1;function S(u){const M=Math.max(0,u-L);if(M>=g.done){m();return}if(!b){const y=r?1:Math.min(1,M/g.top);scrollTo({top:Math.round(v*(1-y)**3),behavior:"instant"}),y===1&&M>=g.top&&(b=!0,j(t,h,r))}if(!x&&M>=g.black&&(x=!0,t.style.visibility="hidden",e.style.backgroundColor="#000",t.querySelector(".shards")?.remove()),!Q&&M>=g.book){Q=!0;const y=document.createElement("div");y.className="index";const w=t.querySelector(".work-link.novel").cloneNode(!0);w.removeAttribute("href"),w.removeAttribute("target"),w.querySelector("canvas")?.remove(),w.querySelector("img").loading="eager",y.append(w),e.append(y),h(y,[{opacity:0},{opacity:1,offset:.09},{opacity:1,offset:.68},{opacity:0}],{duration:g.visitor-g.book,fill:"forwards",delay:g.book-M})}!p&&M>=g.visitor&&(p=!0,e.innerHTML=T(),X(e,h,r)),!$&&M>=g.restore&&(k(),$=!0,e.replaceChildren(),h(e,[{opacity:1},{opacity:0}],{duration:g.done-g.restore,fill:"forwards"})),c=requestAnimationFrame(E)}function E(u){try{S(u)}catch{m()}}try{d=setTimeout(m,11500),addEventListener("pagehide",m,n),addEventListener("hashchange",m,n),addEventListener("keydown",u=>{u.key==="Escape"&&m()},n),document.addEventListener("visibilitychange",()=>{document.hidden&&m()},n),dispatchEvent(new Event("hollow-break")),e.className="fracture-screen",e.setAttribute("aria-hidden","true"),e.addEventListener("wheel",u=>u.preventDefault(),{passive:!1}),document.body.append(e),t.inert=!0,history.replaceState(history.state,"","#start"),c=requestAnimationFrame(E)}catch{m()}}export{C as fallFrames,P as fracture,g as score,F as splitSky};
