(function(){
"use strict";
const tabs=[...document.querySelectorAll("[data-tab]")], panels=[...document.querySelectorAll(".panel")], menu=document.getElementById("menu-toggle"), nav=document.getElementById("site-nav");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
function closeMenu(){nav.classList.remove("open");menu.setAttribute("aria-expanded","false");}
menu.addEventListener("click",()=>{const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeMenu();});
function showTab(name,scroll){if(!panels.some(p=>p.id==="panel-"+name))return;tabs.forEach(t=>{const active=t.dataset.tab===name;t.classList.toggle("active",active);t.setAttribute("aria-pressed",String(active));});panels.forEach(p=>{const active=p.id==="panel-"+name;p.classList.toggle("active",active);p.hidden=!active;});closeMenu();const panel=document.getElementById("panel-"+name);if(!reduced.matches&&panel.animate)panel.animate([{opacity:0,transform:"translateY(12px)"},{opacity:1,transform:"none"}],{duration:320,easing:"cubic-bezier(.2,.8,.2,1)"});if(scroll){history.replaceState(null,"","#"+name);}if(scroll)panel.scrollIntoView({behavior:reduced.matches?"instant":"smooth",block:"start"});if(name==="projetos")loadProjects();if(name==="resenha")loadPosts();}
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
  let projectsRequested = false;
  function loadProjects() {
    if (projectsRequested || !reposEl) return;
    projectsRequested = true;
    loadProjectStats();
    fetch("https://api.github.com/users/GabrielTeodoro7/repos?sort=updated&per_page=100")
      .then(function (res) { if (!res.ok) throw new Error("GitHub API: " + res.status); return res.json(); })
      .then(function (repos) {
        repos.sort(function (a, b) { return new Date(b.updated_at) - new Date(a.updated_at); });
        reposEl.innerHTML = repos.map(repoCard).join("") ||
          "<p class='muted'>Nenhum repositório público encontrado.</p>";
        
        
      })
      .catch(function () {
        reposEl.innerHTML = "<p class='muted'>Não consegui carregar os repositórios agora. " +
          "Veja os destaques abaixo ou acesse <a href='https://github.com/GabrielTeodoro7' target='_blank' rel='noopener'>github.com/GabrielTeodoro7</a>.</p>";
      });
  }

  function loadProjectStats() {
    const stats = document.getElementById("github-stats");
    if (!stats) return;
    fetch("https://api.github.com/users/GabrielTeodoro7")
      .then(res => { if (!res.ok) throw Error(); return res.json(); })
      .then(profile => {
        const metrics = [["Repositórios públicos", profile.public_repos], ["Seguidores", profile.followers], ["Seguindo", profile.following]];
        for (const [label, value] of metrics) {
          if (!Number.isInteger(value)) continue;
          const card = document.createElement("article");
          card.className = "card";
          const title = document.createElement("h3");
          title.textContent = String(value);
          const desc = document.createElement("p");
          desc.textContent = label;
          card.append(title, desc);
          stats.append(card);
        }
      })
      .catch(() => { stats.textContent = "Estatísticas temporariamente indisponíveis."; });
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
