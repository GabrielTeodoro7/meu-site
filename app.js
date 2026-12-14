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
function focusPanelHeading(panel){
  const heading=panel.querySelector("h2")||panel;
  if(!heading.hasAttribute("tabindex")){
    heading.tabIndex=-1;
    heading.addEventListener("blur",()=>heading.removeAttribute("tabindex"),{once:true});
  }
  heading.focus({preventScroll:true});
}
function showTab(name,scroll){
  const panel=panels.find(p=>p.id==="panel-"+name);
  if(!panel)return;
  tabs.forEach(t=>{
    const active=t.dataset.tab===name;
    t.classList.toggle("active",active);
    t.setAttribute("aria-pressed",String(active));
  });
  panels.forEach(p=>{
    const active=p===panel;
    p.classList.toggle("active",active);
    p.hidden=!active;
  });
  closeMenu();
  if(scroll){
    if(location.hash!=="#"+name)history.pushState(null,"","#"+name);
    panel.scrollIntoView({behavior:reduced.matches||document.documentElement.dataset.gtMotion==="off"?"instant":"smooth",block:"start"});
    focusPanelHeading(panel);
  }
  if(name==="projetos")loadProjects();
  if(name==="resenha")loadPosts();
}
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
    if(name==="resenha"||name==="conquistas"){
      panel.scrollIntoView({behavior:"instant",block:"start"});
      focusPanelHeading(panel);
    }else if(name==="aovivo"||name==="projetos")panel.scrollIntoView({behavior:"instant",block:"start"});
    return true;
  }
  if(!showHash())showTab("sobre",false);
  addEventListener("hashchange",()=>{if(!showHash()&&!location.hash)showTab("sobre",false)});
})();
