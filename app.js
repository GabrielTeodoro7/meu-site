(function(){
"use strict";
const tabs=[...document.querySelectorAll("[data-tab]")], panels=[...document.querySelectorAll(".panel")], menu=document.getElementById("menu-toggle"), nav=document.getElementById("site-nav");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
function closeMenu(){nav.classList.remove("open");menu.setAttribute("aria-expanded","false");}
// Keep this breakpoint aligned with the collapsed Pro navigation in responsive.css.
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
function showTab(name,scroll){if(!panels.some(p=>p.id==="panel-"+name))return;tabs.forEach(t=>{const active=t.dataset.tab===name;t.classList.toggle("active",active);t.setAttribute("aria-pressed",String(active));});panels.forEach(p=>{const active=p.id==="panel-"+name;p.classList.toggle("active",active);p.hidden=!active;});closeMenu();const panel=document.getElementById("panel-"+name);if(scroll&&location.hash!=="#"+name){history.pushState(null,"","#"+name);}if(scroll)panel.scrollIntoView({behavior:reduced.matches||document.documentElement.dataset.gtMotion==="off"?"instant":"smooth",block:"start"});if(scroll){
  const heading=panel.querySelector("h2")||panel;
  if(!heading.hasAttribute("tabindex")){
    heading.tabIndex=-1;
    heading.addEventListener("blur",()=>heading.removeAttribute("tabindex"),{once:true});
  }
  heading.focus({preventScroll:true});
}if(name==="projetos"){loadProjects();}if(name==="resenha")loadPosts();}
tabs.forEach(t=>t.addEventListener("click",()=>showTab(t.dataset.tab,true)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.goto,true)));
document.addEventListener("click",e=>{if(!nav.contains(e.target)&&!menu.contains(e.target))closeMenu();});
document.addEventListener("focusin",e=>{if(!nav.contains(e.target)&&!menu.contains(e.target))closeMenu();});

  // ---- Projetos: GitHub API ao vivo ----
  var reposEl = document.getElementById("repos");
  function repoCard(r) {
    var lang = r.language ? " · " + escapeHtml(r.language) : "";
    var desc = r.description ? r.description : "Sem descrição.";
    var repoUrl = "https://github.com/GabrielTeodoro7/" + encodeURIComponent(r.name);
    var updated = r.updated_at ? new Date(r.updated_at).toLocaleDateString("pt-BR") : "";
    return '<article class="card repo"><h3>' + escapeHtml(r.name) + '</h3>' +
      "<p>" + escapeHtml(desc) + "</p>" +
      "<p><small>" + (r.private ? "Privado" : "Público") + lang + " · atualizado em " + updated + "</small></p>" +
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
        return repos.filter(r => typeof r?.name === "string" && r.name.trim() && r.private !== true);
      });
    loadProjectStats(reposPromise);
    reposPromise.then(function (repos) {
      repos.sort(function (a, b) { return new Date(b.updated_at) - new Date(a.updated_at); });
      reposEl.innerHTML = repos.map(repoCard).join("") ||
        "<p class='muted'>Nenhum repositório público encontrado.</p>";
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
  function printStats(values, pending=false) {
    const labels = ["Repositórios públicos", "Estrelas nos repositórios listados", "Linguagens nos repositórios listados", "Seguidores"];
    const cards = labels.map((label, i) => {
      const card = document.createElement("article");
      card.className = "card stat";
      const value = document.createElement("h3"), name = document.createElement("p");
      value.textContent = pending ? "…" : values[i] === null ? "—" : String(values[i]);
      if (!pending && values[i] === null) value.setAttribute("aria-label","Indisponível");
      if (!pending && values[i] !== null) value.dataset.target = String(values[i]);
      name.textContent = label;
      card.append(value, name);
      return card;
    });
    statsEl.replaceChildren(...cards);
  }
  function animateStats() {
    if (reduced.matches || document.documentElement.dataset.gtMotion === "off") return;
    statsEl.querySelectorAll("h3[data-target]").forEach(el => {
      const target = Number(el.dataset.target);
      if (!target) return;
      let start;
      function step(ts) {
        if (!el.isConnected) return;
        if (reduced.matches || document.documentElement.dataset.gtMotion === "off") {
          el.textContent = String(target);
          return;
        }
        start ??= ts;
        const p = Math.min(1, (ts - start) / 1200);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }
  function loadProjectStats(reposPromise) {
    if (!statsEl) return;
    const id = ++statsRequest;
    printStats([], true);
    Promise.allSettled([
      fetchJSON("https://api.github.com/users/GabrielTeodoro7"),
      reposPromise
    ]).then(([profile, list]) => {
      if (id !== statsRequest) return;
      const user = profile.status === "fulfilled" ? profile.value : null;
      const repos = list.status === "fulfilled" ? list.value : null;
      const stars = repos && repos.every(r => isCount(r.stargazers_count))
        ? count(repos.reduce((total,r) => total + r.stargazers_count, 0)) : null;
      const languages = repos && repos.every(r => r.language === null || typeof r.language === "string")
        ? new Set(repos.map(r => r.language?.trim()).filter(Boolean)).size : null;
      printStats([count(user?.public_repos), stars, languages, count(user?.followers)]);
      animateStats();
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
    if(name==="aovivo"||name==="projetos")panel.scrollIntoView({behavior:"instant",block:"start"});
    return true;
  }
  if(!showHash())showTab("sobre",false);
  addEventListener("hashchange",()=>{if(!showHash()&&!location.hash)showTab("sobre",false)});
})();
