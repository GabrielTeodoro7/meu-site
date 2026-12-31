export function mount(){
  "use strict";
  const root = document.getElementById("gt-arcade")?.closest("section");
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const button = find("#arcade-target"), start = find("#arcade-start");
  const score = find("#arcade-score"), best = find("#arcade-best"), rhythm = find("#arcade-rhythm");
  const status = find("#arcade-status"), arena = find(".arcade-arena");
  let phase = "idle", points = null, record = null, timer, shown = 0;
  const recent = [], startLabel = start.textContent;
  function readBest() {
    try {
      const n = Number(localStorage.getItem("gt-reaction-best"));
      if (Number.isSafeInteger(n) && n > 0) record = Math.min(n, record ?? Infinity);
      return true;
    } catch { return false; }
  }
  readBest();
  window.addEventListener("storage",event=>{
    if(event.key!=="gt-reaction-best")return;
    const previous=record;
    if(readBest()&&record!==previous)best.textContent=record+" ms";
  });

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
    start.textContent = startLabel;
    status.textContent = message;
  }

  function ready() {
    phase = "ready";
    arena.dataset.phase = phase;
    shown = performance.now();
    button.textContent = "AGORA!";
    status.textContent = "Agora! Toque ou pressione Enter.";
  }

  // A held Enter follows focus from Start to the target. Require a fresh press.
  button.addEventListener("keydown", event => {
    if (event.repeat && event.key === "Enter") event.preventDefault();
  });

  function focusInView(control) {
    control.focus({preventScroll:true});
    const bounds = control.getBoundingClientRect();
    const header = document.querySelector(".creator-header");
    const top = Math.max(0, header?.getBoundingClientRect().bottom ?? 0);
    const bottom = document.documentElement.clientHeight;
    if (bounds.top < top || bounds.bottom > bottom) {
      // Move before the reaction timer starts, including with reduced motion.
      window.scrollBy({top: (bounds.top + bounds.bottom - top - bottom) / 2, behavior:"instant"});
    }
  }

  function cancel() {
    reset("Rodada cancelada. Seu recorde foi mantido.");
    focusInView(start);
  }

  root.addEventListener("keydown", event => {
    if (event.key !== "Escape" || phase === "idle" || (event.target !== button && event.target !== start)) return;
    event.preventDefault();
    cancel();
  });

  start.addEventListener("click", () => {
    if (phase !== "idle") { cancel(); return; }
    clearTimeout(timer);
    phase = "wait";
    arena.dataset.phase = phase;
    start.textContent = "Cancelar rodada";
    button.disabled = false;
    button.textContent = "Espere…";
    status.textContent = "Aguarde o sinal AGORA!";
    focusInView(button);
    timer = setTimeout(ready, 1200 + Math.random() * 2200);
  });

  button.addEventListener("click", () => {
    if (phase === "wait") {
      reset("Queimou a largada! A rodada não contou.");
      focusInView(start);
      return;
    }
    if (phase !== "ready") return;
    points = Math.max(1, Math.round(performance.now() - shown));
    recent.push(points);
    if (recent.length > 3) recent.shift();
    const canSave = readBest();
    const delta = record === null ? null : points - record;
    const isRecord = delta === null || delta < 0;
    let result = delta === null ? "Novo recorde pessoal!"
      : delta < 0 ? "Novo recorde pessoal: " + (-delta) + " ms mais rápido!"
      : delta === 0 ? "Você igualou seu recorde pessoal!"
      : "Você ficou a " + delta + " ms do seu recorde.";
    if (isRecord) {
      record = points;
      let saved = false;
      if (canSave) {
        try {
          localStorage.setItem("gt-reaction-best", String(record));
          saved = true;
        } catch { /* Mantém a marca na sessão. */ }
      }
      if (!saved) result = "Melhor tempo só nesta aba. O navegador não conseguiu salvar.";
    }
    reset(points + " ms. " + result);
    render();
    focusInView(start);
  });

  let returnFocusAt = null;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (phase !== "idle") {
        returnFocusAt = document.activeElement === button ? location.href : null;
        reset("Rodada cancelada. Volte quando quiser.");
      }
      return;
    }
    const shouldReturn = returnFocusAt === location.href && phase === "idle" &&
      (document.activeElement === document.body || document.activeElement === button);
    returnFocusAt = null;
    if (shouldReturn) focusInView(start);
  });
}
