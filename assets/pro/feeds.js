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
// Reuse the author's one-line descriptions even when the GitHub field is empty.
const summaries=new Map([
  ["meu-site","Universo GT, meu portfólio profissional e o espaço de lives do TH."],
  ["gabrielteodoro7","Meu perfil de desenvolvedor no GitHub."]
]);
for(const article of document.querySelectorAll("#featured-projects .case-copy")){
  const repo=article.querySelector("a")?.pathname.split("/").pop();
  const text=article.querySelector(".case-summary")?.textContent;
  if(repo && text)summaries.set(repo.toLowerCase(),text);
}
function repoCard(r) {
  var lang = r.language ? " · " + escapeHtml(r.language) : "";
  const desc = summaries.get(r.name.toLowerCase()) || r.description ||
    (r.language ? "Repositório de código em " + r.language + "." : "Arquivos públicos do projeto no GitHub.");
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
export function loadProjects(retry=false) {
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
export function loadPosts(retry=false) {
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
