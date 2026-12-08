/* Gabriel Teodoro — blog / portfólio
   JavaScript vanilla, como no PedeON, Aprimore e LaunchControl.
   - Abas (Ao Vivo / Sobre mim / Projetos / Resenha / Conquistas)
     Removidas a pedido do Gabriel em 2026-12-08: Muay Thai, Jogos & Roblox, Jornada, Criativo.
     Ao Vivo é futura e leve: sem chat embutido — comentários ficam na Kick.
     Gabriel passa o contexto / ideias, J.A.R.V.I.S. propõe — sem inventar conteúdo dele.
   - Projetos: busca ao vivo em https://api.github.com/users/GabrielTeodoro7/repos
     e renderiza os repositórios — um repo novo aparece sem post manual.
   - Resenha: lê posts.json (arquivos em posts/), sem banco de dados.
   Visitantes são somente leitura: não há login de visitante nem comentários. */
(function () {
  "use strict";

  // ---- Abas ----
  var tabs = document.querySelectorAll(".tab");
  var panels = document.querySelectorAll(".panel");
  function showTab(name) {
    tabs.forEach(function (t) { t.classList.toggle("active", t.dataset.tab === name); });
    panels.forEach(function (p) { p.classList.toggle("active", p.id === "panel-" + name); });
  }
  tabs.forEach(function (t) {
    t.addEventListener("click", function () { showTab(t.dataset.tab); });
  });
  document.querySelectorAll("[data-goto]").forEach(function (b) {
    b.addEventListener("click", function () {
      showTab(b.dataset.goto);
      document.getElementById("panel-" + b.dataset.goto).scrollIntoView({ behavior: "smooth" });
    });
  });

  // ---- Animações: GSAP + ScrollTrigger (referências do Gabriel: MotionSites / scrollytelling) ----
  // Tudo com guarda: se o CDN falhar, o site continua 100% visível e funcional.
  // Sem vídeo de fundo, sem chat embutido — leve, como combinado.
  function initAnimations() {
    if (typeof window === "undefined" || !window.gsap) return;
    var gsap = window.gsap;
    if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    // Hero: entrada em CSS puro (styles.css) — não depende do GSAP, por isso
    // a prévia não fica seca mesmo se o CDN for bloqueado. GSAP só reforça.
    // Scroll storytelling: a palavra gigante desliza em CSS (megaSlide);
    // o GSAP aqui só faz o parallax leve do hero.
    if (window.ScrollTrigger) {
      gsap.to(".hero", { y: -40, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6 } });
    }

    // Scroll-reveal (ScrollTrigger): cada seção / card surge ao rolar, como o site Apple com GSAP
    // immediateRender:false para abas ocultas não ficarem invisíveis antes de serem abertas.
    if (window.ScrollTrigger) {
      gsap.utils.toArray(".panel h2, .panel .muted").forEach(function (el) {
        gsap.from(el, { opacity: 0, y: 26, duration: 0.7, ease: "power2.out", immediateRender: false,
          scrollTrigger: { trigger: el, start: "top 88%" } });
      });
      gsap.utils.toArray(".card, .post").forEach(function (el, i) {
        gsap.from(el, { opacity: 0, y: 30, duration: 0.65, delay: (i % 3) * 0.08, ease: "power2.out", immediateRender: false,
          scrollTrigger: { trigger: el, start: "top 92%" } });
      });
    }

    // 3D tilt nos cards (logo/cards em 3D, como a referência) — mouse, leve
    document.querySelectorAll(".card").forEach(function (card) {
      card.addEventListener("mousemove", function (e) {
        var r = card.getBoundingClientRect();
        var rx = ((e.clientY - r.top) / r.height - 0.5) * -7;
        var ry = ((e.clientX - r.left) / r.width - 0.5) * 7;
        card.style.transform = "translateY(-4px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
      });
      card.addEventListener("mouseleave", function () { card.style.transform = ""; });
    });

    // Orb 3D segue o mouse no topo (efeito J.A.R.V.I.S.)
    var orb = document.querySelector(".orb");
    var brand = document.querySelector(".brand");
    if (orb && brand) {
      brand.addEventListener("mousemove", function (e) {
        var r = brand.getBoundingClientRect();
        var ry = ((e.clientX - r.left) / r.width - 0.5) * 28;
        var rx = ((e.clientY - r.top) / r.height - 0.5) * -20;
        orb.style.transform = "rotateY(" + ry.toFixed(1) + "deg) rotateX(" + rx.toFixed(1) + "deg)";
      });
      brand.addEventListener("mouseleave", function () { orb.style.transform = ""; });
    }
  }
  // Troca de aba com transição suave
  var _showTab = showTab;
  showTab = function (name) {
    _showTab(name);
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    var panel = document.getElementById("panel-" + name);
    if (panel && window.gsap && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.gsap.fromTo(panel, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.45, ease: "power2.out", clearProps: "all" });
    }
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAnimations);
  } else { initAnimations(); }
  window.addEventListener("load", function () { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); });

  // ---- Projetos: GitHub API ao vivo ----
  var reposEl = document.getElementById("repos");
  function repoCard(r) {
    var lang = r.language ? " · " + r.language : "";
    var desc = r.description ? r.description : "Sem descrição.";
    var updated = r.updated_at ? new Date(r.updated_at).toLocaleDateString("pt-BR") : "";
    return '<article class="card repo"><h3>' + escapeHtml(r.name) + '</h3>' +
      "<p>" + escapeHtml(desc) + "</p>" +
      "<p><small>" + (r.private ? "Privado" : "Público") + lang + " · atualizado em " + updated + "</small></p>" +
      '<a href="' + escapeHtml(r.html_url) + '" target="_blank" rel="noopener">Ver no GitHub →</a></article>';
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  if (reposEl) {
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

  // ---- Resenha: posts.json ----
  var postsEl = document.getElementById("posts");
  if (postsEl) {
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
})();
