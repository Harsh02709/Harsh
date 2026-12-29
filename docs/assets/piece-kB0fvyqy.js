import{f as u,g as f,w as v}from"./index-B97Te5Uk.js";function g(a){const t=[...a.querySelectorAll("video")],r=matchMedia("(prefers-reduced-motion: reduce)"),m=!!navigator.connection?.saveData,d=a.querySelector(".feedback");let n=r.matches||m;const c=new Set;function l(){for(const e of a.querySelectorAll(".motion"))e.setAttribute("aria-label",n?"Play film":"Pause film"),e.classList.toggle("paused",n);for(const e of t){if(n||!c.has(e)||document.hidden||e.hidden){e.pause();continue}e.muted=!0,e.hasAttribute("src")||(e.src="./films/"+e.dataset.film+".mp4"),e.paused&&e.play().catch(s=>{s.name==="NotAllowedError"&&!n&&(n=!0,l())})}}const o=new IntersectionObserver(e=>{for(const s of e)s.isIntersecting?c.add(s.target):c.delete(s.target);l()});for(const e of t)o.observe(e),e.onerror=()=>{e.removeAttribute("src"),e.load();const s=e.parentElement.querySelector(".motion");s.title="Film unavailable. Press to retry.",d.textContent="Film unavailable. Press play to retry.",n=!0,l()};for(const e of a.querySelectorAll(".motion"))e.onclick=()=>{d.textContent="",n=!n,l()};document.addEventListener("visibilitychange",l),addEventListener("pageshow",l),l(),r.addEventListener("change",()=>{n=r.matches||m,l()})}function b(a){return a.film?`<video muted loop playsinline preload="none" aria-label="${a.alt}" poster="${a.poster||a.cover}" data-film="${a.film}"></video>
    <button class="motion" type="button" aria-label="Pause film"><span></span></button>`:`<img src="${a.image||a.cover}" alt="${a.alt}">`}function $(a,t){document.title=t.title+" · Harsh Khatri",document.querySelector('meta[name="description"]')?.setAttribute("content",t.text.join(" "));const r=u.includes(t)?u:f,m=r.indexOf(t);function d(s,i){const h=r[(m+s+r.length)%r.length];return`<a href="${v(h.id)}"><small>${i}</small><span>${h.title}</span></a>`}a.className="piece",a.dataset.work=t.id,a.innerHTML=`
    <header><a class="signet" href="./#start" aria-label="Harsh Khatri home"><img src="./signet.svg" width="56" height="49" alt=""></a>
    <a class="all-work" href="${r===u?"?play#lab":"./#work"}">${r===u?"Project Archive":"Selected work"}</a></header>
    <main>
      <article>
        <div class="piece-heading"><small>${t.medium}</small><h1>${t.heading||t.title}</h1></div>
        <div class="holder">
          <figure class="plate">${b(t)}
            <button class="enlarge" aria-label="Expand artwork" aria-haspopup="dialog">
              <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6"/></svg>
            </button>
          </figure>
        </div>
        <div class="notes">
          ${t.text.map(s=>`<p>${s}</p>`).join("")}
          ${t.tech.length&&t.id!=="book"?`<p class="materials">${t.tech.join(" · ")}</p>`:""}
          <div class="links">
            ${(t.links||[]).map(([s,i])=>`<a href="${i}"${i.startsWith("http")?' target="_blank" rel="noopener noreferrer"':""}>${s}</a>`).join("")}
          </div>
          <p class="feedback" role="status"></p>
          ${(t.details||[]).map(([s,i])=>`<details><summary>${s}</summary><p>${i}</p></details>`).join("")}
        </div>
      </article>
      <nav class="browse" aria-label="Other work">${d(-1,"Previous")}${d(1,"Next")}</nav>
    </main>
    <dialog aria-label="${t.title} artwork"><button class="dismiss">Close</button></dialog>`;const n=s=>a.querySelector(s),c=n(".holder"),l=n(".plate"),o=n("dialog"),e=n(".enlarge");t.film&&g(a),e.onclick=()=>{e.hidden=!0,o.prepend(l),o.showModal(),document.documentElement.classList.add("viewing"),n(".dismiss").focus()},n(".dismiss").onclick=()=>o.close(),o.onclose=()=>{c.append(l),document.documentElement.classList.remove("viewing"),e.hidden=!1,e.focus({preventScroll:!0})}}export{$ as displayPiece};
