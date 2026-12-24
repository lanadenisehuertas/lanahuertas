(()=>{const{$:o,$$:w}=SM,y=s=>String(s).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;"),_=s=>String(s).padStart(2,"0"),P=s=>{const d=document.createElement("template");return d.innerHTML=s.trim(),d.content.firstElementChild};if(o("#m-about")){const s=o("#m-about"),d="I make the pictures people remember a brand by: posters, key visuals, films and apps.",S="Tell me what yours should wake up as.",k=[["2026",[{t:"UI/UX design intern, Eden Holdings Philippines",w:"August to December 2026",p:["Wireframes, user flows and Figma prototypes","Design system and UI libraries","AI-assisted research"]},{t:"1st runner-up, ImaGnation: GCash Innovation Challenge",w:"2026",p:[]},{t:"PMI Project Management Ready",w:"March 2026",p:[]}]],["2025",[{t:"IT Specialist: Python, Certiport",w:"July 2025",p:[]},{t:"Android Development with Kotlin, LinkedIn Learning",w:"November 2025",p:[]}]],["2023",[{t:"Computer Science, FEU Tech",w:"2023 to 2027",p:["Software Engineering","Elite Scholar and DOST Scholar"]},{t:"Creatives head, Student Coordinating Council and ACM FEU Tech",w:"2023 to 2025",p:["Campus events and interschool competitions","Instagram, Facebook and TikTok campaigns"]},{t:"Freelance graphic designer and video editor",w:"2023 to 2026",p:["Brand assets for clients","Premiere Pro, After Effects and Canva templates"]},{t:"Regional Science High School III, high honors",w:"2023",p:[]}]],["2022",[{t:"Editing head, CybeRS Robotics Club",w:"2022 to 2023",p:["Co-founded it and built its identity","Led a 10-member editing team"]}]],["2020",[{t:"Multimedia editor, Lord Jesus Fellowship Church",w:"2020 to 2025",p:["Weekly videos and graphics","Facebook, Instagram and YouTube"]}]],["2019",[{t:"First graphics and video edits",w:"2019 to 2023",p:["School and community projects","Where the Adobe habit started"]}]]],$=[["Design","UI/UX principles, design systems, typography and visual hierarchy, brand identity, print and digital design, Figma, Photoshop, Illustrator and Canva."],["Programming","Python, JavaScript and TypeScript, Kotlin for Android, Java, PHP, Next.js and Tailwind CSS."],["Backend and data","Supabase, REST API design, Git and GitHub, Electron, PyInstaller, multivariate anomaly detection, Hotelling's T² and EWMA baselines."],["Video editing","Premiere Pro, After Effects, motion graphics, colour grading, export and compression."],["Social media","Facebook, Instagram, TikTok, X (Twitter), content calendars, organic growth and engagement, copywriting and adapting to each brand's voice."],["Ways of working","Project management, cross-team and remote coordination, scheduling and digital asset management."],["AI tools","ChatGPT and Claude, for research, brainstorming and workflow."]],h=k.slice().reverse(),p=h.length,v=t=>.14+t/(p-1)*.86;s.innerHTML=`
    <div class="me" id="me">
      <div class="mirror">
        <span class="pic box me-pic" data-kind="photo" data-main><img class="full" src="/work/lana-portrait.webp" width="1136" height="1200" alt="Lana Huertas leaning on a railing at night" loading="lazy"></span>
        <span class="pic m-frame" data-kind="paint"><img class="full" src="art/mirror.webp" width="1000" height="1323" alt="" loading="lazy"></span>
      </div>
      <div class="me-say">
        <p class="display">${d}</p>
        <p class="display kick">${S}</p>
        <p class="me-roles">UI/UX, graphics, video and code. Manila.</p>
      </div>
    </div>

    <section class="cal" aria-labelledby="cal-h">
      <div class="cal-sky">
        <div class="cal-intro">
          <h3 class="cal-h" id="cal-h">Year by year</h3>
          <p class="cal-key">One moon a year, full by now.</p>
        </div>
        <div class="cal-pin">
          <span class="pic cal-moon" data-kind="moon" data-enter="manual" data-phase="${v(0).toFixed(3)}"><img class="full" src="art/moon-plain.webp" srcset="art/w/samples/sleeping-moon/art/moon-plain-320.webp 320w, art/moon-plain.webp 640w" sizes="(pointer: coarse) and (max-width: 600px) 100px, 640px" width="640" height="640" alt="" loading="lazy"></span>
          <div class="cal-year" aria-hidden="true"><div class="cal-roll">${h.map(([t])=>`<span>${t}</span>`).join("")}</div></div>
          <nav class="cal-moons" aria-label="Go to a year">${h.map(([t],e)=>`<a class="mo" href="#yr-${t}" data-k="${e}" aria-label="${t}">
            <span class="pic mo-pic" data-kind="moon" data-phase="${v(e).toFixed(3)}"><img class="full" src="art/moon-plain.webp" srcset="art/w/samples/sleeping-moon/art/moon-plain-320.webp 320w, art/moon-plain.webp 640w" sizes="(pointer: coarse) and (max-width: 600px) 100px, 640px" width="640" height="640" alt="" loading="lazy"></span><span class="mo-y">${t}</span></a>`).join("")}</nav>
        </div>
      </div>
      <ol class="yrs">${h.map(([t,e])=>`<li class="yr" id="yr-${t}">
        <h4 class="yr-n">${t}</h4>
        <ol class="yr-list">${e.map(c=>`<li>
          <p class="e-t">${y(c.t)}</p>
          <p class="e-w">${y(c.w)}</p>
          ${c.p.length?`<ul>${c.p.map(f=>`<li>${y(f)}</li>`).join("")}</ul>`:""}
        </li>`).join("")}</ol>
      </li>`).join("")}</ol>
    </section>

    <section class="idx" aria-labelledby="idx-h">
      <h3 class="idx-h" id="idx-h">What I work with</h3>
      <button class="go idx-more" type="button" aria-expanded="false" aria-controls="idx-fold"><span>All the skills, in words</span><i class="idx-moon" aria-hidden="true"></i></button>
      <div class="idx-fold" id="idx-fold" hidden><div class="idx-text">${$.map(([t,e])=>`<p><i>${t}<span class="idx-stop">:</span></i> ${y(e)}</p>`).join("")}</div></div>
    </section>`,SM.pictures(s);const g=[...w(".me-say > p",s),o(".idx-h",s)],b=s.closest("main > section"),a=()=>!!b&&!SM.where(b).near;SM.scrub(()=>{if(a())return;const t=SM.vh;g.forEach(e=>{(e._gen!==SM.placedGen||e._w!==SM.vw)&&(e._gen=SM.placedGen,e._w=SM.vw,e._top=e.getBoundingClientRect().top+scrollY);const c={top:e._top-SM.y};if(c.top>t*1.6&&e._v==="0.000")return;const f=SM.smooth(Math.min(1,Math.max(0,(t-c.top)/(t*.42)))),l=f.toFixed(3);e._v!==l&&(e._v=l,e.style.setProperty("--in",l))})});const n=w(".yr",s),i=o(".cal-roll",s),m=w(".mo",s),u=SM.bitmap(o(".cal-moon",s)),T=m.map(t=>SM.bitmap(t));u&&SM.whenNear(s,()=>u.load().then(()=>u.setShow(1)).catch(()=>{})),m.forEach((t,e)=>{SM.wakeable(t,{line:`Go to ${h[e][0]}`}),t.addEventListener("click",c=>{c.preventDefault(),SM.glide(n[e].getBoundingClientRect().top+scrollY-SM.vh*.32)})});let I=-1;const M=t=>{if(t._gen!==SM.placedGen||t._w!==SM.vw){const e=t.getBoundingClientRect();t._gen=SM.placedGen,t._w=SM.vw,t._top=e.top+SM.y,t._h=e.height}return t._top-SM.y};SM.scrub(()=>{if(a()||M(n[0])>SM.vh*2||M(n[p-1])+n[p-1]._h<-SM.vh)return;const e=SM.vh*.36,c=SM.vh*(SM.COLUMN.matches?.16:.2),f=SM.vh*.06;let l=0;for(let r=1;r<p;r++)l+=SM.smooth(Math.min(1,Math.max(0,(e+f-M(n[r]))/c)));l=Math.min(p-1,l),u?.setPhase(v(0)+l/(p-1)*.86),u?.setFloor(SM.smooth(Math.max(0,l-(p-2)))),i.style.transform=`translate3d(0, ${(-l*100/p).toFixed(3)}%, 0)`,T.forEach((r,x)=>r?.setFloor(1-Math.min(1,Math.abs(l-x))));const C=Math.round(l);C!==I&&(I=C,m.forEach((r,x)=>x===C?r.setAttribute("aria-current","true"):r.removeAttribute("aria-current"))),n.forEach(r=>{const E=SM.smooth(Math.min(1,Math.max(0,(SM.vh-M(r))/(SM.vh*.5)))).toFixed(3);r._v!==E&&(r._v=E,r.style.setProperty("--in",E))})})}if(o("#m-talk")){const s=o("#m-talk"),d="lanadenisehuertas@gmail.com",S='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3h8v8M13 3L3 13"/></svg>',k=[["brands","Brands",420,271],["posters","Posters",216,420],["films","Films",420,382],["products","Products",213,420],["about","About",320,420],["contact","Write to me",420,351]],$=([a,n,i,m])=>`<a href="${a==="contact"?"#t-mail":"#"+a}" aria-label="${n}"><span class="pic" data-kind="paint" data-lift="1" style="--ar:${i} / ${m}"><img class="full" src="art/px/c_${a}.webp" width="${i}" height="${m}" alt="" loading="lazy"></span></a>`;s.innerHTML=`<div class="dawnboard">
      <div class="t-head">
        <h2 class="t-big">Write to me</h2>
        <p class="t-mail" id="t-mail"><a class="t-addr" href="mailto:${d}">${d}</a><button class="go" type="button" id="t-copy">Copy the address</button></p>
        <nav class="t-links" aria-label="Elsewhere">
          <a class="go" href="https://www.linkedin.com/in/lana-denise-huertas/" target="_blank" rel="noopener">LinkedIn ${S}<span class="vh"> (opens a new tab)</span></a>
          <a class="go" href="https://github.com/lanadenisehuertas/" target="_blank" rel="noopener">GitHub ${S}<span class="vh"> (opens a new tab)</span></a>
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
        <nav class="t-six" aria-label="The rooms, awake">${k.map($).join("")}</nav>
      </div>
      <p class="t-back"><a class="go" href="#moon" id="t-top">Back to the moon</a></p>
    </div>`;const h=o("#env"),p=o("#talk"),v=SM.pictures(o(".t-six",s));SM.whenNear(s,()=>v.forEach(a=>a.load().then(()=>{a.show=1,a.draw()}).catch(()=>{}))),SM.scrub(()=>{const a=SM.where(p);if(!a.near)return;const n=SM.smooth(Math.min(1,Math.max(0,(a.arrive-.3)/.65))),i=n.toFixed(3);h._v!==i&&(h._v=i,h.style.setProperty("--up",i),v.forEach((m,u)=>m.setFloor(Math.max(0,Math.min(1,n*1.6-u*.1)))))}),SM.pictures(s),w(".t-six a",s).forEach(a=>{SM.wakeable(a,{line:a.getAttribute("aria-label")}),a.addEventListener("click",n=>{if(n.preventDefault(),a.hash==="#t-mail"){o(".t-mail",s)?.scrollIntoView({block:"center",behavior:SM.quiet()?"auto":"smooth"});return}const i=a.getBoundingClientRect();SM.travel(a.hash.slice(1),{x:i.left+i.width/2,y:i.top+i.height/2})})}),w(".type",s).forEach(SM.type);const g=o("#t-copy");let b=0;g.addEventListener("click",async()=>{let a=!0;try{await navigator.clipboard.writeText(d)}catch{a=!1}if(!a){const n=Object.assign(document.createElement("textarea"),{value:d,readOnly:!0});n.setAttribute("aria-hidden","true"),n.style.cssText="position:fixed;left:-9999px;top:0;opacity:0",document.body.append(n),n.select();try{a=document.execCommand("copy")}catch{a=!1}if(n.remove(),g.focus({preventScroll:!0}),!a){const i=document.createRange();i.selectNodeContents(o(".t-addr",s)),getSelection().removeAllRanges(),getSelection().addRange(i)}}clearTimeout(b),g.textContent=a?"Copied":"Copy the address",a&&g.animate([{transform:"scale(1)"},{transform:"scale(0.97)"},{transform:"scale(1)"}],{duration:220,easing:"cubic-bezier(0.34, 1.56, 0.64, 1)"}),SM.say(a?"Copied":`The address is ${d}`),b=setTimeout(()=>{g.textContent="Copy the address",SM.say()},a?2e3:4e3)}),o("#t-top").addEventListener("click",a=>{a.preventDefault();const n=a.currentTarget.getBoundingClientRect();SM.travel("moon",{x:n.left+n.width/2,y:n.top+n.height/2})})}})();
