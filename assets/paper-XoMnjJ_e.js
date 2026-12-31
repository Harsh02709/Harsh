import{f as C,g as V,p as y,l as Z}from"./index-DuNxzSUg.js";import{l as _,t as F}from"./embers-NlUSl4DV.js";const R='<svg viewBox="0 0 40 16" aria-hidden="true"><path d="M1 8h37M31 1l7 7-7 7"/></svg>',N='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 14 14 2M3 2h11v11"/></svg>',B=e=>String(e).padStart(2,"0"),H=e=>e.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;"),Y=e=>"?view=2d&project="+encodeURIComponent(e),W={town:["The pursuit","Release"],yutios:["From keyboard to desktop","Inside the kernel","Try it in QEMU"],checkit:["Comparing two builds","Running the checks","Recorded failures"],hollow:["Rendering distant worlds","Keeping memory in check","Returning to a world"],planit:["Task dependencies","Shared workspaces","Try the review flow"],orvyn:["Tracing a document"]};function z(e){switch(e.id){case"yutios":return'<dl class="impression matrices"><div><dt>Architecture</dt><dd>x86-64</dd></div><div><dt>Native apps</dt><dd>08</dd></div><div><dt>Release</dt><dd>v0.1.1</dd></div></dl>';case"checkit":return`<div class="impression proof"><h3>Inventory API</h3>
        <div><span>Before</span><code>{"id": 42}</code></div>
        <div><span>After</span><code>{"id": <mark>"42"</mark>}</code></div>
        <p>The ID changed from a number to a string.</p></div>`;case"hollow":return'<dl class="impression matrices"><div><dt>Real worlds</dt><dd>16</dd></div><div><dt>Fictional</dt><dd>256</dd></div><div><dt>Cached</dt><dd>≤ 6</dd></div></dl>';case"planit":return'<div class="impression"><h3>One task, two roles</h3><ol class="folio-route"><li>Rahul assigns</li><li>Priya submits</li><li>Rahul reviews</li></ol></div>';case"orvyn":case"town":return`<div class="impression"><h3>${e.id==="town"?"The escape route":"Document trail"}</h3>
        <ol class="folio-route">${e.flow.map(t=>"<li>"+t+"</li>").join("")}</ol></div>`;default:return""}}const J={yutios:[626,391],checkit:[615,402],hollow:[630,402],planit:[625,316],orvyn:[621,450],careobrain:[626,450],life454b:[625,310]};function ee(e){if(e.id==="book")return`<figure class="edition-embers">${F}</figure>`;if(e.film)return`<figure class="edition-cut"><video controls playsinline preload="none" aria-label="${e.alt}"
    src="./films/${e.film}.mp4" poster="${e.poster}"></video></figure>`;const[t,a]=J[e.id]||[3,2];return`<figure class="edition-cut"><button type="button" aria-label="Expand ${e.title} artwork" aria-haspopup="dialog">
    <img alt="${e.alt}" src="${e.cover}" width="${t}" height="${a}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6"/></svg>
  </button></figure>
  <dialog aria-label="${e.title} artwork"><img src="${e.cover}" alt="${e.alt}"><form method="dialog"><button>Close</button></form></dialog>`}function te(e){const t=C.includes(e),a=t?C:V,r=t?"Project Archive":"Selected work",o="?view=2d&leaf="+(t?"archive":"work")+"&card="+e.id,s=a.indexOf(e),u=(i,d)=>{const v=a[(s+i+a.length)%a.length];return`<a href="${Y(v.id)}"><span>${R} ${d}</span>${v.title}</a>`},p=e.links.filter(([i])=>i!=="Explore project"),f=e.details.map(([i,d],v)=>`<details>
    <summary>${W[e.id]?.[v]||i}</summary><p>${H(d)}</p></details>`).join("");return`
    <div class="edition-index"><a href="${o}">${R} ${r}</a>
      <span>№ ${B(s+1)} <b>/</b> ${B(a.length)}</span></div>
    <article class="print-sheet" data-print="${e.id}">
      <div class="edition-title">
        <small>${e.category}${e.status&&!e.category.includes("progress")?" · "+e.status:""}</small>
        <h1 tabindex="-1">${e.title}</h1>
      </div>
      <div class="edition-plate">${ee(e)}
        ${e.tech.length&&e.id!=="book"?'<p class="edition-tools">'+e.tech.join(" · ")+"</p>":""}
      </div>
      <div class="edition-copy">
        ${e.role?'<p class="edition-role">'+e.role+"</p>":""}
        ${e.text.map(i=>"<p>"+H(i)+"</p>").join("")}
        ${p.length?`<div class="edition-links">${p.map(([i,d])=>`<a href="${d}" target="_blank" rel="noopener noreferrer">${i}${N}</a>`).join("")}</div>`:""}
        ${z(e)}
        ${f}
      </div>
    </article>
    <nav class="edition-next" aria-label="Other projects">${u(-1,"Previous")}${u(1,"Next")}</nav>`}function ae(e,t){e.innerHTML=te(t),document.title=t.title+" · Hollow 2D";const a=e.querySelector(".ember-line");if(a)return _(a);const r=e.querySelector("dialog");if(r){const s=e.querySelector(".edition-cut button");s.onclick=()=>r.showModal(),r.addEventListener("click",u=>{u.target===r&&r.close()})}const o=e.querySelector("video");return()=>{r?.open&&r.close(),o&&o.pause()}}const Q=Math.PI/180,X=e=>e.toFixed(2),K=(e,t)=>[X(300+e*Math.cos(t*Q)),X(300+e*Math.sin(t*Q))].join(" "),U=(e,t,a=0)=>"M"+K(e,a)+"L"+K(t,a),ie="M0 -12Q.6 -1.2 8 0Q.6 1.2 0 12Q-.6 1.2 -8 0Q-.6 -1.2 0 -12",b=(e,t,a)=>'<path d="'+ie+'" transform="translate('+K(e,t)+") scale("+a+')" />',S=(e,t)=>Array.from({length:e},(a,r)=>t(r)).join(""),k=(e,t="")=>'<circle cx="300" cy="300" r="'+e+'" '+t+"/>";function ne(e=3){return'<svg viewBox="0 0 180 25" aria-hidden="true" class="lunar-month">'+S(7,t=>{const a=12+26*t,r=t===3?'<circle r="8"/>':t===0||t===6?'<circle r="5" fill="none" stroke="currentColor"/>':'<path d="M0 -7A7 7 0 1 0 0 7 Q'+(t===1||t===5?-8:5)+' 0 0 -7Z" />';return'<g transform="translate('+a+" 12.5) scale("+(t>3?-1:1)+' 1)" class="'+(t===e?"wax":"")+'">'+r+"</g>"})+"</svg>"}function re(){const e=S(180,o=>U(o%15===0?232:o%5===0?239:245,251,o*2)),t=S(48,o=>U(o%3===0?158:173,181,o*7.5)),a=S(24,o=>b(o%3?218:219,7.5+15*o,o%3?.3:.62)),r=S(12,o=>'<g transform="rotate('+o*30+' 300 300)"><path d="M300 40l3 5-3 5-3-5Z"/><circle cx="300" cy="20" r="1.8"/></g>');return`<div class="instrument" aria-hidden="true">
    <div class="lunar-disc"></div>
    <svg viewBox="0 0 600 600" class="meridians" fill="none" stroke="currentColor" stroke-width=".85">
      ${k(273)}${k(259)}${k(254)}${k(198)}${k(183)}${k(191,'stroke-dasharray="1 5"')}
      <path d="M4 300H596 M300 4V596" stroke-opacity=".52"/>
      <path d="${t}"/>
      <g class="index-ring">
        <path d="${e}"/>${k(266,'stroke-dasharray="1 3.6"')}
        <g fill="currentColor" stroke="none">${r}${a}</g>
      </g>
      <g class="needle">
        ${k(284,'stroke-width=".65" stroke-dasharray="100 185 9 152"')}
        <path d="M300 24L300 44" stroke-width="1.8"/>
        <path fill="currentColor" d="M300 4L306 20 300 37 294 20Z"/>
        <circle cx="300" cy="566" r="5" fill="currentColor"/>
      </g>
    </svg>
    <img alt="" src="./folio/nocturne.webp" decoding="async" fetchpriority="high" width="1254" height="1254">
    <svg viewBox="0 0 600 600" class="cardinals" fill="currentColor">
      ${b(286,180,1.04)}${b(286,0,1.04)}${b(289,90,.82)}${b(151,255,.62)}
      ${b(127,280,.7)}${b(177,199,.49)}${b(184,326,.72)}
      ${b(202,136,.78)}${b(170,52,.8)}
    </svg>
  </div>`}const se={id:"archive",title:"Project Archive",cover:"./folio/ink-archive.webp",kind:"Collection"},oe=e=>e==="archive"?C:[...V,se],q=(e,t)=>(e%t+t)%t;function O(e,t,a){return q(e-t+Math.floor(a/2),a)-Math.floor(a/2)}const I=e=>String(e+1).padStart(2,"0"),le='<svg viewBox="0 0 64 16" aria-hidden="true"><path d="M0 8h23l9-7 9 7h23M23 8l9 7 9-7"/><circle cx="32" cy="8" r="2"/></svg>';function ce(e,t){const a=e.id==="archive"?'href="?view=2d&leaf=archive"':'href="'+Y(e.id)+'" target="_blank" rel="noopener"';return`<div class="leaf-card" data-id="${e.id}" data-slot="${t}">
    <a ${a} aria-label="Open ${e.title}${e.id==="archive"?"":" in a new tab"}">
      <span class="classification"><span>№ ${I(t)}</span>${e.kind||e.category}</span>
      <span class="woodcut"><img src="${e.cover}" alt="" draggable="false" decoding="async">${le}</span>
      <span class="caption">${e.title}</span>
      <span class="open-print">${e.id==="archive"?"Browse":"View project"} <span aria-hidden="true">↗</span></span>
    </a></div>`}function de(e,t,a,r){const o=Math.abs(e);return o<Math.abs(t)*.85?0:o>=15&&r*Math.sign(e)>.32||o>=Math.min(40,a*.12)?-Math.sign(e):0}function he(e,t,a){const r=e.closest("#paper"),o=e.closest(".plate-show");let s=null,u=!1;function p(){s=null,t.classList.remove("dragging"),t.style.removeProperty("--pull"),t.style.removeProperty("--travel")}r.addEventListener("pointerdown",i=>{if(o.hidden||!i.isPrimary||i.button!==0||(u=!1,i.target.closest(".plate-pager,.paper-head,.paper-foot")))return;const d=t.querySelector('[data-side="0"]')?.offsetWidth;d&&(s={id:i.pointerId,target:i.target,x:i.clientX,y:i.clientY,width:d,last:i.clientX,time:i.timeStamp,speed:0},i.pointerType==="mouse"&&i.target.setPointerCapture(i.pointerId))}),r.addEventListener("pointermove",i=>{if(i.pointerId!==s?.id)return;const d=i.clientX-s.x,v=i.clientY-s.y;if(!u){if(Math.max(Math.abs(d),Math.abs(v))<6)return;u=!0}if(!s.drag){if(Math.abs(d)<Math.abs(v)*.85){p();return}if(Math.abs(d)<6)return;s.drag=!0,t.classList.add("dragging")}const g=i.timeStamp-s.time;g>=12&&(s.speed=(i.clientX-s.last)/g,s.last=i.clientX,s.time=i.timeStamp);const n=Math.max(-1,Math.min(1,d/s.width));t.style.setProperty("--pull",n),t.style.setProperty("--travel",Math.abs(n))});function f(i){if(s?.id!==i.pointerId||i.type==="lostpointercapture"&&i.target!==s.target)return;const d=i.clientX-s.x,v=i.clientY-s.y,g=i.timeStamp-s.time,n=g>90?0:g>=12&&i.clientX!==s.last?(i.clientX-s.last)/g:s.speed,l=i.type==="pointerup"?de(d,v,s.width,n):0;(l||Math.max(Math.abs(d),Math.abs(v))>=6)&&(u=!0),p(),l&&a(l)}for(const i of["pointerup","pointercancel","lostpointercapture"])r.addEventListener(i,f);return window.addEventListener("blur",p),t.addEventListener("dragstart",i=>i.preventDefault()),t.addEventListener("mousedown",i=>{i.target.closest(".leaf-card")?.dataset.side!=="0"&&i.preventDefault()}),t.addEventListener("click",i=>{u&&i.detail&&(i.preventDefault(),i.stopImmediatePropagation())},!0),()=>{p(),u=!1}}function ue(e,t){const a=e.querySelector(".deck"),r=e.querySelector("input"),o=e.querySelector('[role="status"]'),s={};let u,p,f,i,d=0,v;function g(c){const h=u.length;i=f==null?c:q(i+O(c,f,h),a.children.length),f=q(c,h),s[p]=f;const m=a.contains(document.activeElement),w=a.children[i];m&&(w.removeAttribute("aria-hidden"),w.firstElementChild.focus({preventScroll:!0}));for(const[P,j]of Array.from(a.children).entries()){const D=O(P,i,a.children.length);j.dataset.side=D,j.setAttribute("aria-hidden",D!==0?"true":"false"),j.firstElementChild.tabIndex=D===0?0:-1}r.value=f+1,r.style.setProperty("--progress",100*f/(h-1)+"%"),r.previousElementSibling.textContent=I(f),o.textContent=f+1+" of "+h+" · "+u[f].title,r.setAttribute("aria-valuetext",o.textContent)}const n=c=>g(f+c),l=he(e,a,n);function $(c,h){p=c===C?"archive":"work",u=c,l(),f=null,d=0;const m=u.map(ce).join("");a.innerHTML=u.length<5?m+m:m,r.max=c.length,r.nextElementSibling.textContent=I(c.length-1);const w=c.findIndex(P=>P.id===h);g(w>=0?w:s[p]||0)}return e.querySelector(".earlier").onclick=()=>n(-1),e.querySelector(".later").onclick=()=>n(1),r.addEventListener("input",()=>g(+r.value-1)),a.addEventListener("click",c=>{const h=c.target.closest(".leaf-card");if(!h||c.metaKey||c.ctrlKey||c.altKey||c.shiftKey)return;const m=+h.dataset.slot;m!==f?(c.preventDefault(),g(m)):u[m].id==="archive"&&(c.preventDefault(),t("archive"))}),a.addEventListener("wheel",c=>{c.ctrlKey||Math.abs(c.deltaX)<=Math.abs(c.deltaY)||(c.preventDefault(),clearTimeout(v),v=setTimeout(()=>{d=0},145),Math.abs(d)<45&&(d+=c.deltaX,Math.abs(d)>=45&&n(Math.sign(d))))},{passive:!1}),{step:n,set:$}}const T='<svg aria-hidden="true" viewBox="-8 -12 16 24"><path d="M0 -12Q.6 -1 8 0Q.6 1 0 12Q-.6 1 -8 0Q-.6 -1 0 -12Z"/></svg>',M='<svg aria-hidden="true" viewBox="0 0 42 18"><path d="M1 9h38m-9-7 10 7-10 7"/></svg>',x='<svg aria-hidden="true" viewBox="0 0 20 20"><path d="M3 17 17 3 M4 3h13v13"/></svg>',pe='<svg aria-hidden="true" viewBox="0 0 40 32"><circle cx="20" cy="16" r="12"/><ellipse cx="20" cy="16" rx="21" ry="4.5" transform="rotate(-30 20 16)"/></svg>',E='target="_blank" rel="noopener noreferrer"',L=()=>new URLSearchParams(location.search).get("leaf"),A=e=>"?view=2d"+(e?"&leaf="+e:"");function fe(){return[["work","Selected work"],["about","About"],["contact","Contact"],["resume",y.resumeLabel]].map(([t,a],r)=>`<a ${t==="resume"?'href="'+y.resume+'" download':'href="'+A(t)+'" data-leaf="'+t+'"'} data-index="${r}">
    <span class="ordinal">0${r+1}</span><span>${a}</span>${t==="resume"?x:M}
  </a>`).join("")}function G(e){return e?`<h2>Contact</h2>
    <p>${y.contact}</p>
    <a class="paper-email" href="mailto:${y.email}">${y.email}</a>
    <div class="letter-links">
      <button type="button" class="copy-ink">Copy email</button>
      <a ${E} href="${y.github}">GitHub ${x}</a>
      <a ${E} href="${y.linkedin}">LinkedIn ${x}</a>
    </div>`:`<h2>About me</h2>
    <p>${y.intro}</p><p>${y.education}</p>
    <div class="letter-links">
      <a href="${y.resume}" download>Resume ${x}</a>
      <a href="?play#classic">Text portfolio ${M}</a>
      <a ${E} href="${y.repositories}">GitHub ${x}</a>
    </div>`}function ge(e){const t=document.createElement("main");t.id="paper",t.hidden=!0,t.innerHTML=`<div class="print-rule" aria-hidden="true">${T.repeat(4)}</div>
    <div class="paper-head">
      <a class="imprint" href="?view=2d" data-leaf="" aria-label="Hollow 2D home">
        <img src="./signet.svg" width="41" height="36" alt=""><span>Hollow</span>
      </a>
      ${ne()}
      <a class="return-sky" href="./#start">${pe} 3D View</a>
    </div>
    <div class="paper-body">
      ${re()}
      <section class="plate-notes" data-page="home">
        <h1 tabindex="-1">Harsh Khatri</h1>
        <p class="colophon">Developer ${T} Artist ${T} Writer</p>
        <nav class="leaf-menu" aria-label="2D portfolio">${fe()}</nav>
      </section>
      <section class="plate-notes" data-page="about" hidden>${G(!1)}</section>
      <section class="plate-notes" data-page="contact" hidden>${G(!0)}</section>
    </div>
    <section class="plate-show" data-page="work" aria-label="Projects" hidden>
      <h2></h2>
      <div class="plate-stage" role="region" aria-roledescription="carousel" aria-label="Project illustrations">
        <div class="deck"></div>
        <div class="plate-pager">
          <button type="button" class="earlier" aria-label="Previous project">${M}</button>
          <div class="plate-meter"><span aria-hidden="true"></span>
            <input type="range" min="1" value="1" aria-label="Project position">
            <span aria-hidden="true"></span>
          </div>
          <button type="button" class="later" aria-label="Next project">${M}</button>
        </div>
        <span class="sr" role="status"></span>
      </div>
    </section>
    <section class="print-detail" hidden></section>
    <div class="paper-foot">
      <span class="paper-town">${y.location}</span>
      <a class="return-menu" href="?view=2d" data-leaf="" hidden>${M}<span>Menu</span></a>
      <a class="collection-link" href="${A("archive")}" data-leaf="archive" hidden>Project Archive ${x}</a>
      <a class="work-back" href="${A("work")}" data-leaf="work" hidden>Selected work ${M}</a>
      <a class="all-repos" href="${y.repositories}" ${E} hidden>All repositories on GitHub ${x}</a>
      <a class="imprint-year" href="./credits.html" aria-label="Copyright and licences">© 2026</a>
    </div>`,document.body.append(t);const a=n=>t.querySelector(n),r=ue(a(".plate-stage"),u),o=a(".leaf-menu");function s(n){t.style.setProperty("--angle",n*30+27+"deg");for(const l of o.children)l.classList.toggle("chosen",l.dataset.index==n)}function u(n){history.pushState(null,"",A(n)),d(!0)}const p=a(".print-detail");p.addEventListener("click",n=>{if(n.defaultPrevented||n.button!==0||n.metaKey||n.ctrlKey||n.shiftKey||n.altKey)return;const l=n.target.closest(".edition-next a,.edition-index a");l&&(n.preventDefault(),history.pushState(null,"",l.href),d(!0))});let f;function i(){f?.(),f=null,p.replaceChildren()}function d(n=!1){i();const l=new URLSearchParams(location.search),$=Z(l.get("project")),c=L(),h=$?"project":["work","archive","contact","about"].includes(c)?c:"home",m=h==="work"||h==="archive";t.classList.toggle("paging",n),t.dataset.leaf=h,p.hidden=!$,$?f=ae(p,$):document.title="Harsh Khatri · Hollow 2D",a(".paper-body").hidden=m||!!$,a(".plate-show").hidden=!m;for(const w of t.querySelectorAll(".plate-notes"))w.hidden=w.dataset.page!==h;if(a(".paper-town").hidden=h!=="home",a(".return-menu").hidden=h==="home",a(".collection-link").hidden=h!=="work",a(".work-back").hidden=h!=="archive",a(".all-repos").hidden=h!=="archive",a(".imprint-year").hidden=m,m&&(a(".plate-show h2").textContent=h==="work"?"Selected work":"Project Archive",r.set(oe(h),l.get("card"))),s(h==="contact"?2:h==="about"?1:0),n){const w=$?p.querySelector("h1"):m?a(".plate-show h2"):a("section:not([hidden]) h1")||a("section:not([hidden]) h2");w.tabIndex=-1,w.focus({preventScroll:!0}),scrollTo({top:0,behavior:"instant"})}}o.addEventListener("pointerover",n=>{const l=n.target.closest("[data-index]");l&&s(+l.dataset.index)}),o.addEventListener("focusin",n=>s(+n.target.dataset.index));for(const n of t.querySelectorAll("[data-leaf]"))n.addEventListener("click",l=>{l.metaKey||l.ctrlKey||l.shiftKey||l.altKey||(l.preventDefault(),(!p.hidden||n.dataset.leaf!==(L()||""))&&u(n.dataset.leaf))});a(".return-sky").addEventListener("click",e);const v=a(".copy-ink");let g;return v.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(y.email),v.textContent="Copied"}catch{window.getSelection()?.selectAllChildren(a(".paper-email")),v.textContent="Email selected"}clearTimeout(g),g=setTimeout(()=>{v.textContent="Copy email"},2500)}),addEventListener("keydown",n=>{if(!(t.hidden||t.inert||n.altKey||n.ctrlKey||n.metaKey)){if(!p.hidden){n.key==="Escape"&&!p.querySelector("dialog[open]")&&a(".edition-index a").click();return}if(n.key==="Escape"&&L()&&u(L()==="archive"?"work":""),!a(".plate-show").hidden&&!n.target.matches("input")&&(n.key==="ArrowLeft"||n.key==="ArrowRight")&&(n.preventDefault(),r.step(n.key==="ArrowLeft"?-1:1)),t.dataset.leaf==="home"&&(n.key==="ArrowDown"||n.key==="ArrowUp")){n.preventDefault();const l=Array.from(o.children),$=l.indexOf(document.activeElement);l[($<0?0:$+(n.key==="ArrowDown"?1:-1)+l.length)%l.length].focus()}}}),{el:t,reset:d,hideDetail:i}}export{ge as buildPaper};
