(function(){
"use strict";
const tabs=[...document.querySelectorAll("[data-tab]")], panels=[...document.querySelectorAll(".panel")], menu=document.getElementById("menu-toggle"), nav=document.getElementById("site-nav");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
function closeMenu(){nav.classList.remove("open");menu.setAttribute("aria-expanded","false");}
// Keep this breakpoint aligned with the collapsed Pro navigation in pro-touch.css.
matchMedia("(width > 1200px)").addEventListener("change",({matches})=>{
  if(matches)closeMenu();
});
menu.addEventListener("click",()=>{const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));});
document.addEventListener("keydown",e=>{
  if(e.key!=="Escape"||!nav.classList.contains("open"))return;
  const restore=nav.contains(document.activeElement);
  closeMenu();
  if(restore)menu.focus({preventScroll:true});
});
function focusPanelHeading(panel){
  const heading=panel.querySelector("h2")||panel;
  if(!heading.hasAttribute("tabindex")){
    heading.tabIndex=-1;
    heading.addEventListener("blur",()=>heading.removeAttribute("tabindex"),{once:true});
  }
  heading.focus({preventScroll:true});
}
function showTab(name,scroll,keyboard=false){
  const panel=panels.find(p=>p.id==="panel-"+name);
  if(!panel)return;
  // The full portfolio stays in document order, including without scripts.
  // Only the legacy Creator handoff is conditional.
  const handoff = document.getElementById("panel-aovivo");
  handoff.hidden = panel !== handoff;
  closeMenu();
  if(scroll){
    if(location.hash!=="#"+name)history.pushState(null,"","#"+name);
    // Keyboard jumps and distant destinations go straight to the target. A long
    // smooth jump through lazy content can leave the focused heading off screen.
    const near = Math.abs(panel.getBoundingClientRect().top) < 1.8 * innerHeight;
    const animate = near && !keyboard && !reduced.matches && document.documentElement.dataset.gtMotion!=="off";
    panel.scrollIntoView({behavior:animate?"smooth":"instant",block:"start"});
    focusPanelHeading(panel);
  }
  if(name==="projetos")loadProjects();
  if(name==="resenha")loadPosts();
}
tabs.forEach(t=>t.addEventListener("click",event=>showTab(t.dataset.tab,true,event.detail===0)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",event=>showTab(b.dataset.goto,true,event.detail===0)));
document.addEventListener("click",e=>{if(!nav.contains(e.target)&&!menu.contains(e.target))closeMenu();});
document.addEventListener("focusin",e=>{if(!nav.contains(e.target)&&!menu.contains(e.target))closeMenu();});

  // ---- Projetos: GitHub API ao vivo ----
  var reposEl = document.getElementById("repos");
  // The complete set stays searchable even when only the latest three are shown.
  const more = document.getElementById("repos-more");
  const searchBox = document.getElementById("repo-search");
  function visibleRepos() {
    const rows = reposEl.querySelectorAll("article");
    const compact = rows.length > 3 && !searchBox.value.trim();
    const expanded = more.getAttribute("aria-expanded") === "true";
    more.hidden = !compact;
    reposEl.classList.toggle("compact",compact && !expanded);
    more.textContent = expanded ? "Mostrar só os mais recentes" : "Ver todos os repositórios (" + rows.length + ")";
  }
  searchBox.addEventListener("input",visibleRepos);
  more.addEventListener("click",()=>{
    const expand = more.getAttribute("aria-expanded") !== "true";
    more.setAttribute("aria-expanded",String(expand));
    visibleRepos();
    if(expand)reposEl.querySelector("article:nth-of-type(4) a")?.focus();
    else more.scrollIntoView({block:"nearest"});
  });
  const contactLink = document.querySelector('.tabs a[href="#contato"]');
  const contact = document.getElementById("contato");
  contactLink.addEventListener("click",closeMenu);
  function repoCard(r) {
    var lang = r.language ? " · " + escapeHtml(r.language) : "";
    var desc = r.description ? r.description : "Sem descrição.";
    var repoUrl = "https://github.com/GabrielTeodoro7/" + encodeURIComponent(r.name);
    const date = new Date(r.updated_at);
    const updated = r.updated_at && Number.isFinite(date.getTime()) ? " · atualizado em " + date.toLocaleDateString("pt-BR") : "";
    return '<article class="card repo"><h3>' + escapeHtml(r.name) + '</h3>' +
      "<p>" + escapeHtml(desc) + "</p>" +
      "<p><small>" + "Público" + lang + updated + "</small></p>" +
      '<a href="' + escapeHtml(repoUrl) + '" target="_blank" rel="noopener">Ver no GitHub →</a></article>';
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  async function fetchJSON(url, options={}) {
    const controller = new AbortController();
    const deadline = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(url, {...options, signal:controller.signal});
      if (!response.ok) throw new Error("Resposta indisponível");
      return await response.json();
    } finally {
      clearTimeout(deadline);
    }
  }
  const projectsRetry = document.getElementById("projects-retry");
  let projectsState = "idle";
  if (projectsRetry) projectsRetry.onclick = () => loadProjects(true);
  function loadProjects(retry=false) {
    if (!reposEl || (projectsState !== "idle" && !(retry && projectsState === "failed"))) return;
    projectsState = "loading";
    reposEl.dataset.listState = "loading";
    projectsRetry?.setAttribute("aria-disabled","true");
    reposEl.innerHTML = "<p class='muted'>Carregando repositórios do GitHub…</p>";
    const reposPromise = fetchJSON("https://api.github.com/users/GabrielTeodoro7/repos?sort=updated&per_page=100")
      .then(function (repos) {
        if (!Array.isArray(repos)) throw new Error("Lista de repositórios indisponível");
        // Only the official education project belongs in the portfolio.
        return repos.filter(r => typeof r?.name === "string" && r.name.trim() && r.private !== true &&
          (!/^aprimore[._ -]*[0-9]/i.test(r.name.trim()) || r.name.trim().toLowerCase()==="aprimore6.0"));
      });
    loadProjectStats(reposPromise);
    reposPromise.then(function (repos) {
      repos.sort(function (a, b) { return new Date(b.updated_at) - new Date(a.updated_at); });
      reposEl.innerHTML = repos.map(repoCard).join("") ||
        "<p class='muted'>Nenhum repositório público encontrado.</p>";
      visibleRepos();
      projectsState = "loaded";
      reposEl.dataset.listState = "loaded";
      if (projectsRetry) {
        if (document.activeElement === projectsRetry) reposEl.focus({preventScroll:true});
        projectsRetry.hidden = true;
        projectsRetry.removeAttribute("aria-disabled");
      }
    }).catch(function () {
      projectsState = "failed";
      reposEl.dataset.listState = "failed";
      reposEl.innerHTML = "<p class='muted'>Não consegui carregar os repositórios agora. " +
        "Veja os projetos selecionados ou acesse <a href='https://github.com/GabrielTeodoro7' target='_blank' rel='noopener'>github.com/GabrielTeodoro7</a>.</p>";
      if (projectsRetry) {
        projectsRetry.hidden = false;
        projectsRetry.removeAttribute("aria-disabled");
      }
    });
  }

  // GitHub returns profile totals and one page of public repositories independently.
  const statsEl = document.getElementById("github-stats");
  let statsRequest = 0;
  const isCount = n => Number.isSafeInteger(n) && n >= 0;
  const count = n => isCount(n) ? n : null;
  let statsValues;
  function buildStats() {
    const labels = ["Repositórios públicos", "Estrelas nos repositórios listados", "Linguagens nos repositórios listados", "Seguidores"];
    return labels.map(label => {
      const card = document.createElement("article");
      card.className = "card stat";
      const value = document.createElement("h3"), name = document.createElement("p");
      value.textContent = "…";
      value.setAttribute("aria-label", "Carregando");
      name.textContent = label;
      card.append(value, name);
      statsEl.append(card);
      return value;
    });
  }
  function setMetric(index, value) {
    const heading = statsValues[index];
    const text = value === null ? "—" : String(value);
    if (heading.textContent === text) return;
    if (value === null) heading.setAttribute("aria-label", "Indisponível");
    else heading.removeAttribute("aria-label");
    heading.textContent = text;
  }
  function loadProjectStats(reposPromise) {
    if (!statsEl) return;
    const id = ++statsRequest;
    statsValues ??= buildStats();
    // Show each pair as soon as that source settles, without resetting the other pair.
    fetchJSON("https://api.github.com/users/GabrielTeodoro7").catch(() => null).then(user => {
      if (id !== statsRequest) return;
      setMetric(0, count(user?.public_repos));
      setMetric(3, count(user?.followers));
    });
    reposPromise.catch(() => null).then(repos => {
      if (id !== statsRequest) return;
      const stars = repos && repos.every(r => isCount(r.stargazers_count))
        ? count(repos.reduce((total,r) => total + r.stargazers_count, 0)) : null;
      const languages = repos && repos.every(r => r.language === null || typeof r.language === "string")
        ? new Set(repos.map(r => r.language?.trim()).filter(Boolean)).size : null;
      setMetric(1, stars);
      setMetric(2, languages);
    });
  }

  // ---- Resenha: posts.json ----
  const postsEl = document.getElementById("posts");
  const postsRetry = document.getElementById("posts-retry");
  let postsState = "idle";
  if(postsRetry) postsRetry.onclick=()=>loadPosts(true);
  function loadPosts(retry=false) {
    if(!postsEl || postsState!=="idle" && !(retry && postsState==="failed")) return;
    postsState="loading";
    postsEl.dataset.listState = "loading";
    postsRetry?.setAttribute("aria-disabled","true");
    postsEl.innerHTML="<p class='muted'>Carregando publicações…</p>";
    fetchJSON("posts.json",{cache:"no-cache"})
      .then(posts=>{
        if(!Array.isArray(posts)||!posts.every(p=>typeof p?.title==="string"&&typeof p.text==="string"))throw Error();
        postsEl.innerHTML=posts.map(p=>'<article class="post"><time>'+escapeHtml(p.date||"")+'</time>'+
          "<h3>"+escapeHtml(p.title)+"</h3><p>"+escapeHtml(p.text)+"</p></article>").join("")||
          "<p class='muted'>Nenhuma publicação disponível.</p>";
        postsState="loaded";
        postsEl.dataset.listState = "loaded";
        if(postsRetry){
          if(document.activeElement===postsRetry)postsEl.focus({preventScroll:true});
          postsRetry.hidden=true;
          postsRetry.removeAttribute("aria-disabled");
        }
      })
      .catch(()=>{
        postsState="failed";
        postsEl.dataset.listState = "failed";
        postsEl.innerHTML="<p class='muted'>Não consegui carregar a Resenha agora.</p>";
        if(postsRetry){postsRetry.hidden=false;postsRetry.removeAttribute("aria-disabled");}
      });
  }
  function showHash() {
    const name=location.hash.slice(1);
    const heading=document.getElementById(name);
    if(heading?.matches("#featured-projects article.featured h3")){
      showTab("projetos",false);
      const search=document.getElementById("repo-search");
      if(heading.closest("[hidden]")&&search?.value){
        search.value="";
        search.dispatchEvent(new Event("input"));
      }
      heading.scrollIntoView({behavior:"instant",block:"center"});
      heading.focus({preventScroll:true});
      return true;
    }
    const panel=panels.find(p=>p.id==="panel-"+name);
    if(!panel)return false;
    showTab(name,false);
    if(name==="resenha"||name==="conquistas"||name==="sobre"){
      panel.scrollIntoView({behavior:"instant",block:"start"});
      focusPanelHeading(panel);
    }else if(name==="aovivo"||name==="projetos")panel.scrollIntoView({behavior:"instant",block:"start"});
    return true;
  }
  document.body.classList.add("enhanced");
  document.body.classList.toggle("tracking",motionAllowed());
  // Resolve explicit project jumps synchronously. Hashchange otherwise races
  // the next Tab key and restores focus to a heading the reader already left.
  for (const link of document.querySelectorAll('a[href^="#projeto-"]')) {
    link.addEventListener("click", event=>{
      if(event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
      event.preventDefault();
      if(location.hash !== link.hash)history.pushState(null,"",link.hash);
      showHash();
    });
  }
  if(!showHash())showTab("sobre",false);
  // Track the original bookmark only while the reader stays on it. Wait for
  // layout (including the newly drawn contours) before observing earlier feeds.
  const landing = document.activeElement;
  const fragment = location.hash;
  const initialY = scrollY;
  const positioned = new Promise(resolve=>requestAnimationFrame(resolve))
    .then(()=>document.fonts?.ready)
    .then(()=>{
      if(!fragment || location.hash!==fragment || document.activeElement!==landing ||
        Math.abs(scrollY-initialY)>1 || !landing?.matches("main h2,main h3"))return;
      const isProject = landing.matches("h3");
      const destination = isProject ? landing : landing.closest(".panel");
      destination?.scrollIntoView({behavior:"instant",block:isProject?"center":"start"});
    });
  addEventListener("hashchange",()=>{if(!showHash()&&!location.hash)showTab("sobre",false)});

  // Changing a demo never sends a request or stores any data.
  for(const figure of document.querySelectorAll(".study")){
    const button = figure.querySelector(".simulate");
    const caption = figure.querySelector(".demo-caption");
    const start = caption.textContent;
    const action = button.textContent;
    button.addEventListener("click",()=>{
      const preview = figure.classList.toggle("preview");
      caption.textContent = preview ? caption.dataset.next : start;
      button.textContent = preview ? "Reiniciar" : action;
    });
    button.hidden = false;
  }

  // Scroll, keyboard shortcuts and explicit fragments share one set of requests.
  for (const [id,load] of [["repo-search",loadProjects],["post-search",loadPosts]]) {
    const search=document.getElementById(id);
    search.addEventListener("focus",()=>load(),{once:true});
    search.addEventListener("input",()=>load(),{once:true});
  }
  if ("IntersectionObserver" in window) {
    const lazy = new IntersectionObserver(entries=>{
      for (const {target,isIntersecting} of entries) {
        if(!isIntersecting)continue;
        lazy.unobserve(target);
        if(target===reposEl)loadProjects();
        if(target===postsEl)loadPosts();
      }
    // A destination just below an empty feed must not request the feed
    // behind the fixed navigation bar and push that destination away.
    }, {rootMargin:"-80px 0px 0px"});
    positioned.then(()=>{
      lazy.observe(reposEl);
      lazy.observe(postsEl);
    });
  } else {
    loadProjects();
    loadPosts();
  }

  // A single, scroll-driven camera. Read all bounds before changing any layer.
  const hero = document.querySelector(".hero");
  const ascent = document.querySelector(".ascent");
  const scenes = new Set();
  const stages = [...document.querySelectorAll("[data-scene]")];
  let frame = 0, pointer = 0;
  function motionAllowed(){
    return !reduced.matches && document.documentElement.dataset.gtMotion!=="off" &&
      !navigator.connection?.saveData;
  }
  function update(){
    frame = 0;
    const h = window.innerHeight;
    const moving = motionAllowed();
    // A pending scroll frame can observe a media change before its event.
    // Reconcile the animation state in that same frame, even if delivery lags.
    if (document.body.classList.contains("tracking") !== moving) setTracking(moving);
    const selected = panels.filter(p=>!p.hidden && p.getBoundingClientRect().top<=h*.36).pop();
    const visible = moving ? [...scenes].map(scene=>{
      const figure = scene.querySelector(".study");
      return [scene,scene.getBoundingClientRect(),figure?.getBoundingClientRect()];
    }) : [];
    document.body.classList.toggle("at-peak",window.scrollY < 36);
    const atContact = contact.getBoundingClientRect().top <= h*.36;
    if(atContact)contactLink.setAttribute("aria-current","location");
    else contactLink.removeAttribute("aria-current");
    for(const tab of tabs){
      if(!atContact && selected?.id === "panel-"+tab.dataset.tab)tab.setAttribute("aria-current","location");
      else tab.removeAttribute("aria-current");
    }
    if(!moving)return;
    for(const [scene,box,object] of visible){
      if(!box.height || box.bottom<0 || box.top>h)continue;
      if(scene===ascent){
        hero.style.setProperty("--camera",Math.min(1,Math.max(0,-box.top / box.height)).toFixed(4));
        hero.style.setProperty("--pointer",pointer.toFixed(3));
      }else{
        const delta = (h*.5 - (box.top+box.height*.5))/(h+box.height);
        scene.style.setProperty("--depth",delta.toFixed(4));
        if (object) {
          // A case can exceed one screen on a phone. Synchronize with the
          // physical study, so it assembles while it is actually in view.
          const center = (h - object.top - object.height*.5)/h;
          const progress = Math.min(1,Math.max(0,center));
          const t = progress*progress*(3-2*progress);
          scene.style.setProperty("--turn",(t-.5).toFixed(4));
        }
      }
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(update)}
  function setTracking(moving){
    document.body.classList.toggle("tracking",moving);
    if(!moving){
      for(const el of stages){
        el.style.removeProperty("--depth");
        el.style.removeProperty("--turn");
      }
      hero.style.removeProperty("--pointer");
      hero.style.removeProperty("--camera");
    }
  }
  function reset(){
    setTracking(motionAllowed());
    schedule();
  }
  if ("IntersectionObserver" in window){
    const observer = new IntersectionObserver(entries=>{
      for (const {target,isIntersecting} of entries) {
        if(isIntersecting)scenes.add(target);
        else scenes.delete(target);
      }
      schedule();
    });
    for(const el of stages)observer.observe(el);
  }else{
    for(const el of stages)scenes.add(el);
  }
  if("ResizeObserver" in window)new ResizeObserver(schedule).observe(document.querySelector("main"));
  addEventListener("scroll",schedule,{passive:true});
  addEventListener("resize",schedule);
  reduced.addEventListener("change", reset);
  new MutationObserver(reset).observe(document.documentElement,{attributes:true,attributeFilter:["data-gt-motion"]});
  if (matchMedia("(pointer:fine)").matches) {
    hero.addEventListener("pointermove",event=>{
      if(!motionAllowed())return;
      pointer = (event.clientX/innerWidth-.5)*2;
      schedule();
    });
    hero.addEventListener("pointerleave",()=>{pointer=0;schedule()});
  }
  update();

  // Original relief study. Lines are built once; the complete plane moves on scroll.
  const ridges = document.querySelector(".contours");
  for(let i=0;i<29;i++){
    const line = document.createElementNS("http://www.w3.org/2000/svg","path");
    let d="";
    for(let x=0;x<=720;x+=8){
      const y = 184 + i*5.4 - (150-3*i)*Math.exp(-((x-327-i*4)**2)/10500)
        - 96*Math.exp(-((x-555+i*3)**2)/8400) - 65*Math.exp(-((x-110-i*2)**2)/8400)
        + 8*Math.sin(x*.044+i*.2) + 3*Math.sin(x*.13+i*.32);
      d+=(x?"L":"M")+(10+x)+" "+Math.round(y);
    }
    line.setAttribute("d",d);
    if(i===8)line.setAttribute("stroke","#ff924d");
    ridges.append(line);
  }
  const skyline = ridges.cloneNode(true);
  skyline.setAttribute("class","sky-lines");
  skyline.setAttribute("preserveAspectRatio","none");
  hero.append(skyline);
  // Cross-fade the outline with the landscape only after the local photo decodes.
  const background = hero.querySelector(".pro-signature img");
  background.addEventListener("error",()=>hero.classList.add("no-photo"),{once:true});
  if(background.complete && !background.naturalWidth)hero.classList.add("no-photo");
})();
