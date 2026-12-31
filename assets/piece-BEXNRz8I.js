import{t as v,l as g}from"./embers-NlUSl4DV.js";import{f as h,g as b,w as p}from"./index-DuNxzSUg.js";function $(a){const t=[...a.querySelectorAll("video")],l=matchMedia("(prefers-reduced-motion: reduce)"),m=!!navigator.connection?.saveData,c=a.querySelector(".feedback");let s=l.matches||m;const r=new Set;function o(){for(const e of a.querySelectorAll(".motion"))e.setAttribute("aria-label",s?"Play film":"Pause film"),e.classList.toggle("paused",s);for(const e of t){if(s||!r.has(e)||document.hidden||e.hidden){e.pause();continue}e.muted=!0,e.hasAttribute("src")||(e.src="./films/"+e.dataset.film+".mp4"),e.paused&&e.play().catch(n=>{n.name==="NotAllowedError"&&!s&&(s=!0,o())})}}const u=new IntersectionObserver(e=>{for(const n of e)n.isIntersecting?r.add(n.target):r.delete(n.target);o()});for(const e of t)u.observe(e),e.onerror=()=>{e.removeAttribute("src"),e.load();const n=e.parentElement.querySelector(".motion");n.title="Film unavailable. Press to retry.",c.textContent="Film unavailable. Press play to retry.",s=!0,o()};for(const e of a.querySelectorAll(".motion"))e.onclick=()=>{c.textContent="",s=!s,o()};document.addEventListener("visibilitychange",o),addEventListener("pageshow",o),o(),l.addEventListener("change",()=>{s=l.matches||m,o()})}function y(a){return a.film?`<video muted loop playsinline preload="none" aria-label="${a.alt}" poster="${a.poster||a.cover}" data-film="${a.film}"></video>
    <button class="motion" type="button" aria-label="Pause film"><span></span></button>`:`<img src="${a.image||a.cover}" alt="${a.alt}">`}function x(a,t){document.title=t.title+" · Harsh Khatri",document.querySelector('meta[name="description"]')?.setAttribute("content",t.text.join(" "));const l=h.includes(t)?h:b,m=l.indexOf(t);function c(i,d){const f=l[(m+i+l.length)%l.length];return`<a href="${p(f.id)}"><small>${d}</small><span>${f.title}</span></a>`}const s=t.id==="book";a.className="piece",a.dataset.work=t.id,a.innerHTML=`
    <header><a class="signet" href="./#start" aria-label="Harsh Khatri home"><img src="./signet.svg" width="56" height="49" alt=""></a>
    <a class="all-work" href="${l===h?"?play#lab":"./#work"}">${l===h?"Project Archive":"Selected work"}</a></header>
    <main>
      <article>
        <div class="piece-heading"><small>${t.medium}</small><h1>${t.heading||t.title}</h1></div>
        ${s?v:`<div class="holder">
          <figure class="plate">${y(t)}
            <button class="enlarge" aria-label="Expand artwork" aria-haspopup="dialog">
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6"/></svg>
            </button>
          </figure>
        </div>`}
        <div class="notes">
          ${t.text.map(i=>`<p>${i}</p>`).join("")}
          ${t.tech.length&&t.id!=="book"?`<p class="materials">${t.tech.join(" · ")}</p>`:""}
          <div class="links">
            ${(t.links||[]).map(([i,d])=>`<a href="${d}"${d.startsWith("http")?' target="_blank" rel="noopener noreferrer"':""}>${i}</a>`).join("")}
          </div>
          <p class="feedback" role="status"></p>
          ${(t.details||[]).map(([i,d])=>`<details><summary>${i}</summary><p>${d}</p></details>`).join("")}
        </div>
      </article>
      <nav class="browse" aria-label="Other work">${c(-1,"Previous")}${c(1,"Next")}</nav>
    </main>
    <dialog aria-label="${t.title} artwork"><button class="dismiss">Close</button></dialog>`;const r=i=>a.querySelector(i);if(s){g(r(".ember-line"));return}const o=r(".holder"),u=r(".plate"),e=r("dialog"),n=r(".enlarge");t.film&&$(a),n.onclick=()=>{n.hidden=!0,e.prepend(u),e.showModal(),document.documentElement.classList.add("viewing"),r(".dismiss").focus()},r(".dismiss").onclick=()=>e.close(),e.onclose=()=>{o.append(u),document.documentElement.classList.remove("viewing"),n.hidden=!1,n.focus({preventScroll:!0})}}export{x as displayPiece};
