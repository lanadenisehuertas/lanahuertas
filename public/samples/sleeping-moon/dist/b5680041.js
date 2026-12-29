(()=>{const{$:o,$$:c}=SM,n=e=>String(e).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;"),f={Jan:"January",Feb:"February",Mar:"March",Apr:"April",May:"May",Jun:"June",Jul:"July",Aug:"August",Sep:"September",Oct:"October",Nov:"November",Dec:"December"},M=e=>String(e).replace(/^([A-Z][a-z]{2})\b/,t=>f[t]||t),S=e=>e.map(n).join(", ").replace(/, ([^,]*)$/," and $1"),k=e=>/^[A-Z][a-z]/.test(e)?e.charAt(0).toLowerCase()+e.slice(1):e,a=BRAND,p=DATA.brands.length,x=DATA.brands[(BRAND_AT+p-1)%p],A=DATA.brands[(BRAND_AT+1)%p],[b,,r,h]=a.imgs[0],$=a.imgs.slice(1),m=a.imgs.map(([,e,t,s],i)=>({src:e,w:t,h:s,alt:`${a.name}, piece ${i+1}`,cap:a.name})),T='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3h8v8M13 3L3 13"/></svg>',g=e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)),E=(e,t,s)=>"#"+g(e).map((i,d)=>Math.round(i+(g(t)[d]-i)*s).toString(16).padStart(2,"0")).join(""),v={"--ground":a.ground,"--ink":a.ink,"--text":"#f1ede3","--mark":"#fff1c9","--rule":E(a.ground,a.ink,.55)};Object.entries(v).forEach(([e,t])=>document.body.style.setProperty(e,t)),document.querySelector('meta[name="theme-color"]')?.setAttribute("content",a.ground),document.body.insertAdjacentHTML("afterbegin",`<div class="b-world" aria-hidden="true">${SM.scene(a.slug)}</div>`);const u=(e,t)=>{const[s,,i,d]=e.imgs[0];return`<a class="near" href="brand.html?b=${e.slug}" data-line="${n(e.name)}">
      <span class="pic box" data-kind="photo" data-cell="1.4" style="aspect-ratio:${i} / ${d}"><img class="full" src="${s}" srcset="${srcsetOf(s,i)}" sizes="auto, (max-width: 760px) 46vw, (max-aspect-ratio: 1/1) 46vw, 24vw" width="${i}" height="${d}" alt="" loading="lazy" decoding="async"></span>
      <span class="n-line"><i>${t}.</i> ${n(e.name)}</span></a>`};o("#page").innerHTML=`
  <section class="stop b-stop" id="spec" data-label="Brands">
    <div class="b-board${a.name.split(" ").some(e=>e.length>9)?" b-long":""}">
      <div class="b-text">
        <h1 class="pk-name b-name">${n(a.name)}</h1>
        <p class="pk-meta">${a.job?n(a.job)+"<br>":""}${n(a.org)}, ${n(M(a.date))}</p>
        <p class="say">${n(a.brief)}</p>
        <p class="say">${n(a.roles.map((e,t)=>t?k(e):e).join(", "))}. In ${S(a.tools)}.</p>
        <div class="swatches">${a.palette.map(e=>`<button class="swatch" type="button" style="--c:${e}" data-hex="${e}" aria-label="Copy ${e}"><i></i>${e.toLowerCase()}</button>`).join("")}</div>
        ${a.href?`<a class="go" href="${a.href}" target="_blank" rel="noopener">See the campaign post ${T}<span class="vh"> (opens a new tab)</span></a>`:""}
      </div>
      <div class="b-work">
        <button class="kv" type="button" id="kv" style="--a:${(r/h).toFixed(4)}" aria-label="Open the ${n(a.name)} key visual large">
          <span class="pic" data-kind="photo" data-main><img class="full" src="${b}" srcset="${srcsetOf(b,r)}" sizes="${kvSizes(r/h,48)}" width="${r}" height="${h}" alt="${n(a.name)}, the key visual" fetchpriority="high"></span></button>
      </div>
    </div>
  </section>
  ${$.length?`<section class="stop b-stop" id="sheet" data-label="Brands" aria-labelledby="sheet-h">
    <h2 class="vh" id="sheet-h">More pieces from ${n(a.name)}</h2>
    <div class="b-board b-sheet">
      <div class="b-wall">${$.map(([e,,t,s],i)=>`<button class="piece" type="button" data-i="${i+1}" style="aspect-ratio:${t} / ${s}" aria-label="Open piece ${i+2} of ${a.imgs.length} large">
        <img src="${e}" srcset="${srcsetOf(e,t)}" sizes="auto, (max-width: 760px) 46vw, (max-aspect-ratio: 1/1) 46vw, 24vw" width="${t}" height="${s}" alt="" loading="lazy" decoding="async"></button>`).join("")}</div>
    </div>
  </section>`:""}
  <section class="stop b-stop b-end" id="onward" data-label="Brands" aria-labelledby="onward-h">
    <h2 class="vh" id="onward-h">The brands either side</h2>
    <div class="b-board b-onward">
      <div class="b-text"><a class="go" href="/#brands">All eleven brands</a></div>
      <div class="b-near">${u(x,"Before")}${u(A,"After")}</div>
    </div>
  </section>`,c(".b-stop").forEach(e=>Object.entries(v).forEach(([t,s])=>e.style.setProperty(t,s)));const l=o(".b-world");SM.pictures(l).forEach(e=>e.load().then(()=>{e.show=1,e.draw()}).catch(()=>{}));let y=0,w=-1;SM.scrub(()=>{w!==SM.placedGen&&(w=SM.placedGen,y=document.documentElement.scrollHeight);const e=Math.max(1,y-SM.vh),s=(SM.y/e*2-1).toFixed(3);l._f!==s&&(l._f=s,l.style.setProperty("--f",s))}),SM.dress(o("#page")),SM.pictures(o("#page")),o("#kv").addEventListener("click",()=>SM.view(m,0)),c(".piece").forEach(e=>e.addEventListener("click",()=>SM.view(m,+e.dataset.i))),c(".near").forEach(e=>SM.wakeable(e,{line:e.dataset.line})),c(".swatch").forEach(e=>e.addEventListener("click",async()=>{const t=e.lastChild;try{await navigator.clipboard.writeText(e.dataset.hex),t.data="Copied",SM.say(`Copied ${e.dataset.hex}`)}catch{SM.say(e.dataset.hex)}clearTimeout(e._t),e._t=setTimeout(()=>{t.data=e.dataset.hex.toLowerCase(),SM.say()},1800)})),SM.start()})();
