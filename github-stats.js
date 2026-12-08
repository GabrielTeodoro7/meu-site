/* Contador ao vivo do GitHub — Modo Pro / pro.html (rodada 15 min, 2026-12-08).
   Lê a API pública do GitHub: repo/star/seguidor novo aparece sem post manual.
   Verificado na API pública em 2026-12-08: 7 repos, 2 stars, 3 linguagens, 0 seguidores.
   Arquivo próprio e isolado (IIFE): só toca #github-stats-live, não mexe no #github-stats do hub.js. */
(function () {
  "use strict";
  var statsEl = document.getElementById("github-stats-live");
  if (!statsEl) return;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var statsValues = { repos: null, stars: null, followers: null, langs: null };

  function statCard(value, label) {
    var shown = (value === null || value === undefined) ? "…" : value;
    var target = (value === null || value === undefined) ? 0 : value;
    return '<article class="card stat"><h3 data-target="' + target + '">' + shown + "</h3>" +
      "<p>" + label + "</p></article>";
  }

  function renderStats() {
    statsEl.innerHTML =
      statCard(statsValues.repos, "repositórios públicos") +
      statCard(statsValues.stars, "stars no GitHub") +
      statCard(statsValues.langs, "linguagens") +
      statCard(statsValues.followers, "seguidores");
  }

  function animateStats() {
    if (statsValues.repos === null) return;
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

  function loadProjectStats() {
    renderStats();
    Promise.all([
      fetch("https://api.github.com/users/GabrielTeodoro7").then(function (res) { if (!res.ok) throw new Error("GitHub API: " + res.status); return res.json(); }),
      fetch("https://api.github.com/users/GabrielTeodoro7/repos?sort=updated&per_page=100").then(function (res) { if (!res.ok) throw new Error("GitHub API: " + res.status); return res.json(); })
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

  loadProjectStats();
})();
