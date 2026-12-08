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

  // ---- Animações: CSS-first + IntersectionObserver (sem depender do GSAP) ----
  // O problema antigo: o reveal era gsap.from com ScrollTrigger — só disparava ao
  // rolar, e o conteúdo das abas ocultas quase nunca aparecia, então a página
  // parecia parada. Agora o reveal é vanilla: o JS adiciona .reveal (sem JS,
  // nada fica escondido) e o IntersectionObserver adiciona .in quando o elemento
  // entra na tela — inclusive quando uma aba é aberta.
  // GSAP fica só como extra (parallax leve), com guarda, e NUNCA usa gsap.from
  // (que pode deixar elementos com opacity 0 se algo falhar).
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var revealObserver = null;
  function initReveal() {
    if (reduced || !("IntersectionObserver" in window)) {
      document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { entry.target.classList.add("in"); revealObserver.unobserve(entry.target); }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    }
    document.querySelectorAll(".reveal:not(.in)").forEach(function (el) { revealObserver.observe(el); });
  }
  var revealVariants = ["from-left", "from-right", "flip", "from-bottom", "zoom"];
  function markReveal(root) {
    var idx = 0;
    (root || document).querySelectorAll(".panel h2, .panel h3, .panel .muted, .panel .lede, .card, .post, .hero-actions").forEach(function (el) {
      if (!el.classList.contains("reveal")) {
        el.classList.add("reveal");
        // Entrada diferente por elemento: lados, giro 3D, zoom — em cascata
        el.classList.add(revealVariants[idx % revealVariants.length]);
        idx++;
      }
    });
    initReveal();
  }
  // Índice de cascata dos cards (entrada um por vez ao abrir a aba)
  function indexCards(root) {
    (root || document).querySelectorAll(".card").forEach(function (card, i) {
      card.style.setProperty("--card-i", i);
    });
  }
  function attachTilt(card) {
    if (card._tiltAttached || reduced) return;
    card._tiltAttached = true;
    // Tilt via variáveis CSS (--rx/--ry): não briga com a flutuação do card,
    // que anima --float-y. O transform do CSS combina as três.
    card.addEventListener("mousemove", function (e) {
      var r = card.getBoundingClientRect();
      var rx = ((e.clientY - r.top) / r.height - 0.5) * -8;
      var ry = ((e.clientX - r.left) / r.width - 0.5) * 8;
      card.style.setProperty("--rx", rx.toFixed(2) + "deg");
      card.style.setProperty("--ry", ry.toFixed(2) + "deg");
    });
    card.addEventListener("mouseleave", function () {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  }
  // ---- Palavra gigante que muda por seção (scrollytelling, igual aos vídeos) ----
  // Cada aba troca a palavra gigante do hero, como o vídeo em que a palavra
  // muda a cada seção ao rolar. Texto duplicado para o loop do marquee.
  var megaWords = {
    aovivo: ["AO VIVO • KICK • AO VIVO • KICK • ", "LIVE • GAMES • LIVE • GAMES • "],
    sobre: ["GABRIEL TEODORO • GAMES • TECH • GABRIEL TEODORO • GAMES • TECH • ", "MUAY THAI • CÓDIGO • BOTAFOGO • MUAY THAI • CÓDIGO • BOTAFOGO • "],
    projetos: ["PROJETOS • CÓDIGO • PROJETOS • CÓDIGO • ", "JAVA • JAVASCRIPT • CYBER • JAVA • JAVASCRIPT • CYBER • "],
    resenha: ["RESENHA • IDEIAS • RESENHA • IDEIAS • ", "BASTIDORES • FOTOS • BASTIDORES • FOTOS • "],
    conquistas: ["CONQUISTAS • VITÓRIAS • CONQUISTAS • VITÓRIAS • ", "CERTIFICADOS • TROFÉUS • CERTIFICADOS • TROFÉUS • "]
  };
  function swapMegaWord(name) {
    var w = megaWords[name]; if (!w) return;
    var m1 = document.querySelector(".mega-word"); if (m1) m1.textContent = w[0];
    var m2 = document.querySelector(".mega-word2"); if (m2) m2.textContent = w[1];
  }
  // ---- Título palavra por palavra (NÃO letra por letra) ----
  // O bug das "letras se comendo": cada letra era um span inline-block com
  // giro/escala próprios — isso destrói o kerning e empurra a letra vizinha
  // para cima da outra. Agora cada PALAVRA é um span só, com entrada suave
  // (só translateY, sem giro), e as letras ficam intactas dentro da palavra.
  function splitHeroWords() {
    if (reduced) return;
    document.querySelectorAll(".hero-line").forEach(function (line) {
      if (line.querySelector(".w")) return;
      var words = line.textContent.trim().split(/\s+/);
      line.textContent = "";
      words.forEach(function (word, wi) {
        var s = document.createElement("span");
        s.className = "w"; s.style.setProperty("--i", wi);
        s.textContent = word;
        line.appendChild(s);
        line.appendChild(document.createTextNode(" "));
      });
    });
  }
  // ---- Intro / splash: tela de abertura antes de entrar no site ----
  // Orb + palavras gigantes + nome se montando + barra do J.A.R.V.I.S.
  // Sai sozinha em ~2s com abertura de cortina; clica para pular.
  // Se o JS falhar, o CSS (introFallback, 4.2s) some com ela sozinho.
  function initIntro() {
    var intro = document.getElementById("intro");
    if (!intro) { document.body.classList.add("site-ready"); return; }
    if (reduced) { intro.remove(); document.body.classList.add("site-ready"); return; }
    var done = false;
    var bar = document.getElementById("intro-bar-fill");
    var pct = document.getElementById("intro-pct");
    var progress = 0;
    var timer = setInterval(function () {
      progress = Math.min(100, progress + 5);
      if (bar) bar.style.width = progress + "%";
      if (pct) pct.textContent = progress;
      if (progress >= 100) { clearInterval(timer); finishIntro(); }
    }, 90);
    function finishIntro() {
      if (done) return; done = true;
      clearInterval(timer);
      intro.classList.add("leaving");
      document.body.classList.add("site-ready");
      setTimeout(function () { if (intro.parentNode) intro.parentNode.removeChild(intro); }, 850);
    }
    intro.addEventListener("click", finishIntro);
    // Segurança: nunca travar o site na intro
    setTimeout(finishIntro, 3200);
  }
  // ---- Parallax do mouse no hero (vanilla, com guarda) ----
  function initParallax() {
    if (reduced || !window.matchMedia("(pointer: fine)").matches) return;
    var hero = document.querySelector(".hero"); if (!hero) return;
    var wraps = hero.querySelectorAll(".mega-wrap, .mega-wrap2, .mega-wrap3");
    hero.addEventListener("mousemove", function (e) {
      var r = hero.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width - 0.5;
      var ny = (e.clientY - r.top) / r.height - 0.5;
      hero.style.transform = "translate(" + (nx * 5).toFixed(1) + "px," + (ny * 4).toFixed(1) + "px)";
      wraps.forEach(function (w, i) {
        var f = (i + 1) * 4;
        w.style.transform = "translate(" + (-nx * f).toFixed(1) + "px," + (-ny * f * 0.6).toFixed(1) + "px)";
      });
    });
    hero.addEventListener("mouseleave", function () {
      hero.style.transform = "";
      wraps.forEach(function (w) { w.style.transform = ""; });
    });
  }
  function initAnimations() {
    initIntro();
    splitHeroWords();
    initParallax();
    indexCards(document);
    markReveal(document);
    document.querySelectorAll(".card").forEach(attachTilt);
    if (!window.gsap || reduced) return;
    // Extra opcional: parallax leve do hero. gsap.to (não .from) — nada some se falhar.
    if (window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      window.gsap.to(".hero", { y: -40, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6 } });
    }
  }
  // Troca de aba com entrada forte (slide + scale) + palavra gigante da seção
  var _showTab = showTab;
  showTab = function (name) {
    _showTab(name);
    swapMegaWord(name);
    // Flash colorido varrendo a tela na troca de aba
    var flash = document.querySelector(".tab-flash");
    if (flash && !reduced) {
      flash.classList.remove("go");
      void flash.offsetWidth;
      flash.classList.add("go");
    }
    var panel = document.getElementById("panel-" + name);
    if (panel) {
      indexCards(panel);
      // Re-dispara a animação de entrada do painel
      panel.style.animation = "none";
      void panel.offsetWidth;
      panel.style.animation = "";
      markReveal(panel);
      // O observer dispara sozinho quando o painel fica visível; este fallback
      // garante que o conteúdo da aba aberta apareça mesmo sem rolar.
      setTimeout(function () {
        panel.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
      }, 60);
    }
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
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
        markReveal(reposEl);
        reposEl.querySelectorAll(".card").forEach(attachTilt);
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
        markReveal(postsEl);
      })
      .catch(function () {
        postsEl.innerHTML = "<p class='muted'>Ainda não há posts. O Gabriel vai publicar o primeiro em breve.</p>";
      });
  }
})();
