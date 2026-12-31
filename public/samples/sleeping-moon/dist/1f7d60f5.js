(()=>{const{$:o,$$:w}=SM,S=e=>String(e).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;"),T=e=>String(e).padStart(2,"0"),P=e=>{const c=document.createElement("template");return c.innerHTML=e.trim(),c.content.firstElementChild};if(o("#m-about")){const e=o("#m-about"),c="I make the pictures people remember a brand by: posters, key visuals, films and apps.",M=[["2026",[{t:"UI/UX design intern, Eden Holdings Philippines",w:"August to December 2026",p:["Wireframes, user flows and Figma prototypes","Design system and UI libraries","AI-assisted research"]},{t:"1st runner-up, ImaGnation: GCash Innovation Challenge",w:"2026",p:[]},{t:"PMI Project Management Ready",w:"March 2026",p:[]}]],["2025",[{t:"IT Specialist: Python, Certiport",w:"July 2025",p:[]},{t:"Android Development with Kotlin, LinkedIn Learning",w:"November 2025",p:[]}]],["2023",[{t:"Computer Science, FEU Tech",w:"2023 to 2027",p:["Software Engineering","Elite Scholar and DOST Scholar"]},{t:"Creatives head, Student Coordinating Council and ACM FEU Tech",w:"2023 to 2025",p:["Campus events and interschool competitions","Instagram, Facebook and TikTok campaigns"]},{t:"Freelance graphic designer and video editor",w:"2023 to 2026",p:["Brand assets for clients","Premiere Pro, After Effects and Canva templates"]},{t:"Regional Science High School III, high honors",w:"2023",p:[]}]],["2022",[{t:"Editing head, CybeRS Robotics Club",w:"2022 to 2023",p:["Co-founded it and built its identity","Led a 10-member editing team"]}]],["2020",[{t:"Multimedia editor, Lord Jesus Fellowship Church",w:"2020 to 2025",p:["Weekly videos and graphics","Facebook, Instagram and YouTube"]}]],["2019",[{t:"First graphics and video edits",w:"2019 to 2023",p:["School and community projects","Where the Adobe habit started"]}]]],x=[["Design","UI/UX principles, design systems, typography and visual hierarchy, brand identity, print and digital design, Figma, Photoshop, Illustrator and Canva."],["Programming","Python, JavaScript and TypeScript, Kotlin for Android, Java, PHP, Next.js and Tailwind CSS."],["Backend and data","Supabase, REST API design, Git and GitHub, Electron, PyInstaller, multivariate anomaly detection, Hotelling's T² and EWMA baselines."],["Video editing","Premiere Pro, After Effects, motion graphics, colour grading, export and compression."],["Social media","Facebook, Instagram, TikTok, X (Twitter), content calendars, organic growth and engagement, copywriting and adapting to each brand's voice."],["Ways of working","Project management, cross-team and remote coordination, scheduling and digital asset management."],["AI tools","ChatGPT and Claude, for research, brainstorming and workflow."]],p=M.slice().reverse(),d=p.length,b=a=>.14+a/(d-1)*.86;e.innerHTML=`
    <div class="me" id="me">
      <div class="mirror">
        <span class="pic box me-pic" data-kind="photo" data-main><img class="full" src="/work/lana-portrait.webp" width="1136" height="1200" alt="Lana Huertas leaning on a railing at night" loading="lazy"></span>
        <span class="pic m-frame" data-kind="paint"><img class="full" src="art/mirror.webp" width="1000" height="1323" alt="" loading="lazy"></span>
      </div>
      <div class="me-say">
        <p class="display">${c}</p>
        <p class="me-roles">UI/UX, graphics, video and code. Manila, PH.</p>
      </div>
    </div>

    <section class="cal" aria-labelledby="cal-h">
      <div class="cal-sky">
        <div class="cal-intro">
          <h3 class="cal-h" id="cal-h">Year by year</h3>
        </div>
        <div class="cal-pin">
          <span class="pic cal-moon" data-kind="moon" data-enter="manual" data-phase="${b(0).toFixed(3)}"><img class="full" src="art/moon-plain.webp" srcset="art/w/samples/sleeping-moon/art/moon-plain-320.webp 320w, art/moon-plain.webp 640w" sizes="(pointer: coarse) and (max-width: 600px) 100px, 640px" width="640" height="640" alt="" loading="lazy"></span>
          <div class="cal-year" aria-hidden="true"><div class="cal-roll">${p.map(([a])=>`<span>${a}</span>`).join("")}</div></div>
          <nav class="cal-moons" aria-label="Go to a year">${p.map(([a],s)=>`<a class="mo" href="#yr-${a}" data-k="${s}" aria-label="${a}">
            <span class="pic mo-pic" data-kind="moon" data-phase="${b(s).toFixed(3)}"><img class="full" src="art/moon-plain.webp" srcset="art/w/samples/sleeping-moon/art/moon-plain-320.webp 320w, art/moon-plain.webp 640w" sizes="(pointer: coarse) and (max-width: 600px) 100px, 640px" width="640" height="640" alt="" loading="lazy"></span><span class="mo-y">${a}</span></a>`).join("")}</nav>
        </div>
      </div>
      <ol class="yrs">${p.map(([a,s])=>`<li class="yr" id="yr-${a}">
        <h4 class="yr-n">${a}</h4>
        <ol class="yr-list">${s.map(l=>`<li>
          <p class="e-t">${S(l.t)}</p>
          <p class="e-w">${S(l.w)}</p>
          ${l.p.length?`<ul>${l.p.map(y=>`<li>${S(y)}</li>`).join("")}</ul>`:""}
        </li>`).join("")}</ol>
      </li>`).join("")}</ol>
    </section>

    <section class="idx" aria-labelledby="idx-h">
      <h3 class="idx-h" id="idx-h">What I work with</h3>
      <button class="go idx-more" type="button" aria-expanded="false" aria-controls="idx-fold"><span>List of skills</span><i class="idx-moon" aria-hidden="true"></i></button>
      <div class="idx-fold" id="idx-fold" hidden><div class="idx-text">${x.map(([a,s])=>`<p><i>${a}<span class="idx-stop">:</span></i> ${S(s)}</p>`).join("")}</div></div>
    </section>`,SM.pictures(e);const f=[...w(".me-say > p",e),o(".idx-h",e)],h=e.closest("main > section"),v=()=>!!h&&!SM.where(h).near;SM.measure(()=>{v()||f.forEach(t)});const t=a=>{(a._gen!==SM.placedGen||a._w!==SM.vw)&&(a._gen=SM.placedGen,a._w=SM.vw,a._top=a.getBoundingClientRect().top+SM.y)};SM.scrub(()=>{if(v())return;const a=SM.vh;f.forEach(s=>{t(s);const l={top:s._top-SM.y};if(l.top>a*1.6&&s._v==="0.000")return;const y=SM.smooth(Math.min(1,Math.max(0,(a-l.top)/(a*.42)))),r=y.toFixed(3);s._v!==r&&(s._v=r,s.style.setProperty("--in",r))})});const n=w(".yr",e),i=o(".cal-roll",e),m=w(".mo",e),u=SM.bitmap(o(".cal-moon",e)),I=m.map(a=>SM.bitmap(a));u&&SM.whenNear(e,()=>u.load().then(()=>u.setShow(1)).catch(()=>{})),m.forEach((a,s)=>{SM.wakeable(a,{line:`Go to ${p[s][0]}`}),a.addEventListener("click",l=>{l.preventDefault(),SM.glide(n[s].getBoundingClientRect().top+scrollY-SM.vh*.32)})});let E=-1;const k=a=>{if(a._gen!==SM.placedGen||a._w!==SM.vw){const s=a.getBoundingClientRect();a._gen=SM.placedGen,a._w=SM.vw,a._top=s.top+SM.y,a._h=s.height}return a._top-SM.y};SM.scrub(()=>{if(v()||k(n[0])>SM.vh*2||k(n[d-1])+n[d-1]._h<-SM.vh)return;const s=SM.vh*.36,l=SM.vh*(SM.COLUMN.matches?.16:.2),y=SM.vh*.06;let r=0;for(let g=1;g<d;g++)r+=SM.smooth(Math.min(1,Math.max(0,(s+y-k(n[g]))/l)));r=Math.min(d-1,r),u?.setPhase(b(0)+r/(d-1)*.86),u?.setFloor(SM.smooth(Math.max(0,r-(d-2)))),i.style.transform=`translate3d(0, ${(-r*100/d).toFixed(3)}%, 0)`,I.forEach((g,C)=>g?.setFloor(1-Math.min(1,Math.abs(r-C))));const $=Math.round(r);$!==E&&(E=$,m.forEach((g,C)=>C===$?g.setAttribute("aria-current","true"):g.removeAttribute("aria-current")))})}if(o("#m-talk")){const e=o("#m-talk"),c="lanadenisehuertas@gmail.com",M=[["brands","Brands",420,271],["posters","Posters",216,420],["films","Films",420,382],["products","Products",213,420],["about","About",320,420],["contact","Write to me",420,351]],x=([t,n,i,m])=>`<a href="${t==="contact"?"#t-mail":"#"+t}" aria-label="${n}"><span class="pic" data-kind="paint" data-lift="1" style="--ar:${i} / ${m}"><img class="full" src="art/px/c_${t}.webp" width="${i}" height="${m}" alt="" loading="lazy"></span></a>`;e.innerHTML=`<div class="dawnboard">
      <div class="t-head">
        <h2 class="t-big">Write to me</h2>
        <p class="t-mail" id="t-mail"><a class="t-addr" href="mailto:${c}">${c}</a><button class="go" type="button" id="t-copy">Copy the address</button></p>
        <nav class="t-links" aria-label="Elsewhere">
          <a class="go" href="https://www.linkedin.com/in/lana-denise-huertas/" target="_blank" rel="noopener">LinkedIn<span class="vh"> (opens a new tab)</span></a>
          <a class="go" href="https://github.com/lanadenisehuertas/" target="_blank" rel="noopener">GitHub<span class="vh"> (opens a new tab)</span></a>
          <a class="go" href="/works">Full portfolio</a>
          <a class="go" href="/cv">CV</a>
        </nav>
      </div>
      <div class="env" id="env">
        <img class="env-back" src="art/px/env-back.webp" width="815" height="1035" alt="" loading="lazy">
        <div class="letter"></div>
        <img class="env-front" src="art/px/env-front.webp" width="815" height="1035" alt="" loading="lazy">
      </div>
      <div class="t-dawn">
        <canvas class="t-sun" aria-hidden="true"></canvas>
        <canvas class="t-hills" aria-hidden="true"></canvas>
        <nav class="t-six" aria-label="The rooms, awake">${M.map(x).join("")}</nav>
      </div>
      <p class="t-back"><a class="go" href="#moon" id="t-top">Back to top</a></p>
    </div>`;const p=o("#env"),d=o(".letter",p),b=o("#talk"),f=SM.pictures(o(".t-six",e));SM.whenNear(e,()=>f.forEach(t=>t.load().then(()=>{t.show=1,t.draw()}).catch(()=>{}))),SM.scrub(()=>{const t=SM.where(b);if(!t.near)return;const n=SM.smooth(Math.min(1,Math.max(0,(t.arrive-.3)/.65))),i=n.toFixed(3);p._v!==i&&(p._v=i,d.style.setProperty("--up",i),f.forEach((m,u)=>m.setFloor(Math.max(0,Math.min(1,n*1.6-u*.1)))))}),SM.pictures(e),w(".t-six a",e).forEach(t=>{SM.wakeable(t,{line:t.getAttribute("aria-label")}),t.addEventListener("click",n=>{if(n.preventDefault(),t.hash==="#t-mail"){o(".t-mail",e)?.scrollIntoView({block:"center",behavior:SM.quiet()?"auto":"smooth"});return}const i=t.getBoundingClientRect();SM.travel(t.hash.slice(1),{x:i.left+i.width/2,y:i.top+i.height/2})})}),w(".type",e).forEach(SM.type);const h=o("#t-copy");let v=0;h.addEventListener("click",async()=>{let t=!0;try{await navigator.clipboard.writeText(c)}catch{t=!1}if(!t){const n=Object.assign(document.createElement("textarea"),{value:c,readOnly:!0});n.setAttribute("aria-hidden","true"),n.style.cssText="position:fixed;left:-9999px;top:0;opacity:0",document.body.append(n),n.select();try{t=document.execCommand("copy")}catch{t=!1}if(n.remove(),h.focus({preventScroll:!0}),!t){const i=document.createRange();i.selectNodeContents(o(".t-addr",e)),getSelection().removeAllRanges(),getSelection().addRange(i)}}clearTimeout(v),h.textContent=t?"Copied":"Copy the address",t&&h.animate([{transform:"scale(1)"},{transform:"scale(0.97)"},{transform:"scale(1)"}],{duration:220,easing:"cubic-bezier(0.34, 1.56, 0.64, 1)"}),SM.say(t?"Copied":`The address is ${c}`),v=setTimeout(()=>{h.textContent="Copy the address",SM.say()},t?2e3:4e3)}),o("#t-top").addEventListener("click",t=>{t.preventDefault();const n=t.currentTarget.getBoundingClientRect();SM.travel("moon",{x:n.left+n.width/2,y:n.top+n.height/2})})}})();
