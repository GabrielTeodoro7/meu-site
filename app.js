(function(){
"use strict";
const tabs=[...document.querySelectorAll("[data-tab]")], panels=[...document.querySelectorAll(".panel")], menu=document.getElementById("menu-toggle"), nav=document.getElementById("site-nav");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
function closeMenu(){nav.classList.remove("open");menu.setAttribute("aria-expanded","false");}
menu.addEventListener("click",()=>{const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));});
document.addEventListener("keydown",e=>{
  if(e.key!=="Escape"||!nav.classList.contains("open"))return;
  const restore=nav.contains(document.activeElement);
  closeMenu();
  if(restore)menu.focus({preventScroll:true});
});
function showTab(name,scroll){const moveFocus=scroll&&nav.classList.contains("open")&&nav.contains(document.activeElement);if(!panels.some(p=>p.id==="panel-"+name))return;tabs.forEach(t=>{const active=t.dataset.tab===name;t.classList.toggle("active",active);t.setAttribute("aria-pressed",String(active));});panels.forEach(p=>{const active=p.id==="panel-"+name;p.classList.toggle("active",active);p.hidden=!active;});closeMenu();const panel=document.getElementById("panel-"+name);if(!reduced.matches&&panel.animate)panel.animate([{opacity:0,transform:"translateY(12px)"},{opacity:1,transform:"none"}],{duration:320,easing:"cubic-bezier(.2,.8,.2,1)"});if(scroll){history.replaceState(null,"","#"+name);}if(scroll)panel.scrollIntoView({behavior:reduced.matches?"instant":"smooth",block:"start"});if(moveFocus){
  const heading=panel.querySelector("h2")||panel;
  if(!heading.hasAttribute("tabindex")){
    heading.tabIndex=-1;
    heading.addEventListener("blur",()=>heading.removeAttribute("tabindex"),{once:true});
  }
  heading.focus({preventScroll:true});
}if(name==="projetos"){loadProjects();animateStats();}if(name==="resenha")loadPosts();}
tabs.forEach(t=>t.addEventListener("click",()=>showTab(t.dataset.tab,true)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>showTab(b.dataset.goto,true)));
document.addEventListener("click",e=>{if(!nav.contains(e.target)&&!menu.contains(e.target))closeMenu();});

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
  const projectsRetry = document.getElementById("projects-retry");
  let projectsState = "idle";
  if (projectsRetry) projectsRetry.onclick = () => loadProjects(true);
  function loadProjects(retry=false) {
    if (!reposEl || (projectsState !== "idle" && !(retry && projectsState === "failed"))) return;
    projectsState = "loading";
    projectsRetry?.setAttribute("aria-disabled","true");
    reposEl.innerHTML = "<p class='muted'>Carregando repositórios do GitHub…</p>";
    const reposPromise = fetch("https://api.github.com/users/GabrielTeodoro7/repos?sort=updated&per_page=100")
      .then(function (res) {
        if (!res.ok) throw new Error("GitHub API: " + res.status);
        return res.json();
      }).then(function (repos) {
        if (!Array.isArray(repos)) throw new Error("Lista de repositórios indisponível");
        return repos.filter(r => typeof r?.name === "string" && r.name.trim() && r.private !== true);
      });
    loadProjectStats(reposPromise);
    reposPromise.then(function (repos) {
      repos.sort(function (a, b) { return new Date(b.updated_at) - new Date(a.updated_at); });
      reposEl.innerHTML = repos.map(repoCard).join("") ||
        "<p class='muted'>Nenhum repositório público encontrado.</p>";
      projectsState = "loaded";
      if (projectsRetry) {
        if (document.activeElement === projectsRetry) reposEl.focus({preventScroll:true});
        projectsRetry.hidden = true;
        projectsRetry.removeAttribute("aria-disabled");
      }
    }).catch(function () {
      projectsState = "failed";
      reposEl.innerHTML = "<p class='muted'>Não consegui carregar os repositórios agora. " +
        "Veja os destaques abaixo ou acesse <a href='https://github.com/GabrielTeodoro7' target='_blank' rel='noopener'>github.com/GabrielTeodoro7</a>.</p>";
      if (projectsRetry) {
        projectsRetry.hidden = false;
        projectsRetry.removeAttribute("aria-disabled");
      }
    });
  }

  // ---- Contador ao vivo: estatísticas do GitHub (ideia 5, 2026-12-08) ----
  // 4 cards animados (repos, stars, linguagens, seguidores) puxando da API
  // pública do GitHub — repo/star/seguidor novo aparece sem post manual.
  // Verificado na API pública em 2026-12-08: 7 repos, 2 stars, 3 linguagens, 0 seguidores.
  var statsEl = document.getElementById("github-stats");
  var statsValues = { repos: null, stars: null, followers: null, langs: null };
  function statCard(value, label) {
    var shown = (value === null || value === undefined) ? "…" : value;
    var target = (value === null || value === undefined) ? 0 : value;
    return '<article class="card stat"><h3 data-target="' + target + '">' + shown + "</h3>" +
      "<p>" + label + "</p></article>";
  }
  function renderStats() {
    if (!statsEl) return;
    statsEl.innerHTML =
      statCard(statsValues.repos, "Repositórios públicos") +
      statCard(statsValues.stars, "stars no GitHub") +
      statCard(statsValues.langs, "linguagens") +
      statCard(statsValues.followers, "seguidores");
  }
  function animateStats() {
    if (!statsEl || statsValues.repos === null) return;
    var nums = statsEl.querySelectorAll("h3[data-target]");
    nums.forEach(function (el) {
      var target = parseInt(el.getAttribute("data-target"), 10) || 0;
      if (reduced.matches) { el.textContent = target; return; }
      var start = null, dur = 1200;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min(1, (ts - start) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased);
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }
  function loadProjectStats(reposPromise) {
    if (!statsEl) return;
    renderStats();
    Promise.all([
      fetch("https://api.github.com/users/GabrielTeodoro7").then(function (res) { if (!res.ok) throw new Error("GitHub API: " + res.status); return res.json(); }),
      reposPromise
    ]).then(function (results) {
      var u = results[0], repos = results[1];
      var stars = 0, langs = {};
      repos.forEach(function (r) { stars += r.stargazers_count || 0; if (r.language) langs[r.language] = true; });
      statsValues.repos = u.public_repos;
      statsValues.followers = u.followers;
      statsValues.stars = stars;
      statsValues.langs = Object.keys(langs).length;
      renderStats();
      animateStats();
    }).catch(function () { statsEl.innerHTML = ""; });
  }

  // ---- Resenha: posts.json ----
  var postsEl = document.getElementById("posts");
  let postsRequested = false;
  function loadPosts() {
    if (postsRequested || !postsEl) return;
    postsRequested = true;
    fetch("posts.json")
      .then(function (res) { if (!res.ok) throw new Error("posts.json: " + res.status); return res.json(); })
      .then(function (posts) {
        postsEl.innerHTML = posts.map(function (p) {
          return '<article class="post"><time>' + escapeHtml(p.date || "") + '</time>' +
            "<h3>" + escapeHtml(p.title || "") + "</h3>" +
            "<p>" + escapeHtml(p.text || "") + "</p></article>";
        }).join("") || "<p class='muted'>Ainda não há posts. O Gabriel vai publicar o primeiro em breve.</p>";
        
      })
      .catch(function () {
        postsEl.innerHTML = "<p class='muted'>Ainda não há posts. O Gabriel vai publicar o primeiro em breve.</p>";
      });
  }
  const initial=location.hash.slice(1);showTab(panels.some(p=>p.id==="panel-"+initial)?initial:"sobre",false);
})();
