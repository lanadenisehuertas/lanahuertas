(()=>{const{$:c,$$:i}=SM,n=e=>String(e).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;"),w={Jan:"January",Feb:"February",Mar:"March",Apr:"April",May:"May",Jun:"June",Jul:"July",Aug:"August",Sep:"September",Oct:"October",Nov:"November",Dec:"December"},S=e=>String(e).replace(/^([A-Z][a-z]{2})\b/,t=>w[t]||t),M=e=>e.map(n).join(", ").replace(/, ([^,]*)$/," and $1"),k=e=>/^[A-Z][a-z]/.test(e)?e.charAt(0).toLowerCase()+e.slice(1):e,a=BRAND,p=DATA.brands.length,A=DATA.brands[(BRAND_AT+p-1)%p],x=DATA.brands[(BRAND_AT+1)%p],[b,,r,h]=a.imgs[0],$=a.imgs.slice(1),m=a.imgs.map(([,e,t,s],o)=>({src:e,w:t,h:s,alt:`${a.name}, piece ${o+1}`,cap:a.name})),g=e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)),j=(e,t,s)=>"#"+g(e).map((o,d)=>Math.round(o+(g(t)[d]-o)*s).toString(16).padStart(2,"0")).join(""),u={"--ground":a.ground,"--ink":a.ink,"--text":"#f1ede3","--mark":"#fff1c9","--rule":j(a.ground,a.ink,.55)};Object.entries(u).forEach(([e,t])=>document.body.style.setProperty(e,t)),document.querySelector('meta[name="theme-color"]')?.setAttribute("content",a.ground),document.body.insertAdjacentHTML("afterbegin",`<div class="b-world" aria-hidden="true">${SM.scene(a.slug)}</div>`);const v=(e,t)=>{const[s,,o,d]=e.imgs[0];return`<a class="near" href="brand.html?b=${e.slug}" data-line="${n(e.name)}">
      <span class="pic box" data-kind="photo" data-cell="1.4" style="aspect-ratio:${o} / ${d}"><img class="full" src="${s}" srcset="${srcsetOf(s,o)}" sizes="auto, (max-width: 760px) 46vw, (max-aspect-ratio: 1/1) 46vw, 24vw" width="${o}" height="${d}" alt="" loading="lazy" decoding="async"></span>
      <span class="n-line"><i>${t}.</i> ${n(e.name)}</span></a>`};c("#page").innerHTML=`
  <section class="stop b-stop" id="spec" data-label="Brands">
    <div class="b-board${a.name.split(" ").some(e=>e.length>9)?" b-long":""}">
      <div class="b-text">
        <h1 class="pk-name b-name">${n(a.name)}</h1>
        <p class="pk-meta">${a.job?n(a.job)+"<br>":""}${n(a.org)}, ${n(S(a.date))}</p>
        <p class="say">${n(a.brief)}</p>
        <p class="say">${n(a.roles.map((e,t)=>t?k(e):e).join(", "))}. In ${M(a.tools)}.</p>
        <div class="swatches">${a.palette.map(e=>`<button class="swatch" type="button" style="--c:${e}" data-hex="${e}" aria-label="Copy ${e}"><i></i>${e.toLowerCase()}</button>`).join("")}</div>
        ${a.href?`<a class="go" href="${a.href}" target="_blank" rel="noopener">See the campaign post<span class="vh"> (opens a new tab)</span></a>`:""}
      </div>
      <div class="b-work">
        <button class="kv" type="button" id="kv" style="--a:${(r/h).toFixed(4)}" aria-label="Open the ${n(a.name)} ${a.job?"picture":"key visual"} large">
          <span class="pic" data-kind="photo" data-main><img class="full" src="${b}" srcset="${srcsetOf(b,r)}" sizes="${kvSizes(r/h,48)}" width="${r}" height="${h}" alt="${n(a.name)}${a.job?"":", the key visual"}" fetchpriority="high"></span></button>
      </div>
    </div>
  </section>
  ${$.length?`<section class="stop b-stop" id="sheet" data-label="Brands" aria-labelledby="sheet-h">
    <h2 class="vh" id="sheet-h">More pieces from ${n(a.name)}</h2>
    <div class="b-board b-sheet">
      <div class="b-wall">${$.map(([e,,t,s],o)=>`<button class="piece" type="button" data-i="${o+1}" style="aspect-ratio:${t} / ${s}" aria-label="Open piece ${o+2} of ${a.imgs.length} large">
        <img src="${e}" srcset="${srcsetOf(e,t)}" sizes="auto, (max-width: 760px) 46vw, (max-aspect-ratio: 1/1) 46vw, 24vw" width="${t}" height="${s}" alt="" loading="lazy" decoding="async"></button>`).join("")}</div>
    </div>
  </section>`:""}
  <section class="stop b-stop b-end" id="onward" data-label="Brands" aria-labelledby="onward-h">
    <h2 class="vh" id="onward-h">The brands either side</h2>
    <div class="b-board b-onward">
      <div class="b-text"><a class="go" href="/#brands">All eleven brands</a></div>
      <div class="b-near">${v(A,"Before")}${v(x,"After")}</div>
    </div>
  </section>`,i(".b-stop").forEach(e=>Object.entries(u).forEach(([t,s])=>e.style.setProperty(t,s)));const l=c(".b-world");SM.pictures(l).forEach(e=>e.load().then(()=>{e.show=1,e.draw()}).catch(()=>{}));let y=0,f=-1;SM.scrub(()=>{f!==SM.placedGen&&(f=SM.placedGen,y=document.documentElement.scrollHeight);const e=Math.max(1,y-SM.vh),s=(SM.y/e*2-1).toFixed(3);l._f!==s&&(l._f=s,l.style.setProperty("--f",s))}),SM.dress(c("#page")),SM.pictures(c("#page")),c("#kv").addEventListener("click",()=>SM.view(m,0)),i(".piece").forEach(e=>e.addEventListener("click",()=>SM.view(m,+e.dataset.i))),i(".near").forEach(e=>SM.wakeable(e,{line:e.dataset.line})),i(".swatch").forEach(e=>e.addEventListener("click",async()=>{const t=e.lastChild;try{await navigator.clipboard.writeText(e.dataset.hex),t.data="Copied",SM.say(`Copied ${e.dataset.hex}`)}catch{SM.say(e.dataset.hex)}clearTimeout(e._t),e._t=setTimeout(()=>{t.data=e.dataset.hex.toLowerCase(),SM.say()},1800)})),SM.start()})();
