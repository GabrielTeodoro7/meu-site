(() => {
  "use strict";
  const root = document.getElementById("gt-arcade");
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const button = find("#arcade-target"), start = find("#arcade-start");
  const score = find("#arcade-score"), best = find("#arcade-best"), rhythm = find("#arcade-rhythm");
  const status = find("#arcade-status"), arena = find(".arcade-arena");
  let phase = "idle", points = null, record = null, timer, shown = 0;
  const recent = [];
  try {
    const n = Number(localStorage.getItem("gt-reaction-best"));
    if (Number.isSafeInteger(n) && n > 0) record = n;
  } catch {}

  function render() {
    score.textContent = points === null ? "—" : points + " ms";
    best.textContent = record === null ? "—" : record + " ms";
    if (!rhythm) return;
    rhythm.textContent = recent.length < 3
      ? "Ritmo da sessão: " + recent.length + " de 3 rodadas válidas."
      : "Ritmo da sessão: " + [...recent].sort((a,b) => a-b)[1] + " ms (mediana das últimas 3).";
  }
  render();

  function reset(message) {
    clearTimeout(timer);
    phase = "idle";
    arena.dataset.phase = phase;
    button.textContent = "Aguardando";
    button.disabled = true;
    start.disabled = false;
    status.textContent = message;
  }

  function ready() {
    phase = "ready";
    arena.dataset.phase = phase;
    shown = performance.now();
    button.textContent = "AGORA!";
    status.textContent = "Agora! Toque ou pressione Enter.";
  }

  start.addEventListener("click", () => {
    clearTimeout(timer);
    phase = "wait";
    arena.dataset.phase = phase;
    start.disabled = true;
    button.disabled = false;
    button.textContent = "Espere…";
    status.textContent = "Aguarde o sinal AGORA!";
    button.focus({preventScroll:true});
    timer = setTimeout(ready, 1200 + Math.random() * 2200);
  });

  button.addEventListener("click", () => {
    if (phase === "wait") {
      reset("Queimou a largada! A rodada não contou.");
      start.focus({preventScroll:true});
      return;
    }
    if (phase !== "ready") return;
    points = Math.max(1, Math.round(performance.now() - shown));
    recent.push(points);
    if (recent.length > 3) recent.shift();
    const isRecord = record === null || points < record;
    if (isRecord) {
      record = points;
      try { localStorage.setItem("gt-reaction-best", String(record)); } catch {}
    }
    reset(points + " ms. " + (isRecord ? "Novo recorde pessoal!" : "Rodada concluída."));
    render();
    start.focus({preventScroll:true});
  });

  // The memory station is below the fold. Load it near the viewport, or immediately when requested.
  const memory = document.getElementById("gt-memory");
  if (memory) {
    const controls = memory.querySelectorAll("#memory-start,#memory-challenge");
    const notice = memory.querySelector("#memory-status");
    let pending, loading = false, loaded = false;
    function loadMemory() {
      if (loading || loaded) return;
      loading = true;
      const script = document.createElement("script");
      script.src = "./arcade-memory.js?v=2";
      script.onload = () => {
        loaded = true;
        const play = pending;
        pending = null;
        if (play) play.click();
      };
      script.onerror = () => {
        loading = false;
        pending = null;
        notice.textContent = "A memória não carregou. Escolha um modo para tentar de novo.";
        script.remove();
      };
      document.head.append(script);
    }
    controls.forEach(control => {
      control.addEventListener("click", e => {
        if (loaded) return;
        e.stopImmediatePropagation();
        pending = control;
        notice.textContent = "Carregando Memória de Sinais…";
        loadMemory();
      });
      control.disabled = false;
    });
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        loadMemory();
      }, {rootMargin:"160px"});
      observer.observe(memory);
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && phase !== "idle") reset("Rodada cancelada. Volte quando quiser.");
  });
})();
