(() => {
  "use strict";
  const root = document.documentElement;
  const panel = document.querySelector("#gt-prefs");
  const accent = panel.querySelector("#gt-accent");
  const motion = panel.querySelector("#gt-motion-pref");
  function save(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Continua válido até recarregar a página. */ }
  }
  try { accent.value = localStorage.getItem("gt-accent") || "amber"; } catch { /* Sem armazenamento, fica o padrão. */ }
  if (!accent.value) accent.value = "amber";
  root.dataset.accent = accent.value;
  accent.addEventListener("change", () => save("gt-accent", root.dataset.accent = accent.value));

  let request = 0;
  let pending = null;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function syncMotion() {
    if (pending === null) motion.checked = gtAnima();
  }
  syncMotion();
  reduced.addEventListener("change", syncMotion);
  function changeMotion(on) {
    const id = ++request;
    const current = () => id === request;
    const limited = navigator.connection?.saveData || reduced.matches;
    const mode = !on ? "off" : limited ? "sempre" : "on";
    // Salva antes de baixar as fotos.
    save("gt-motion-pref", mode);
    motion.checked = on;
    pending = on;
    const apply = () => {
      if (!current()) return;
      root.dataset.gtMotion = mode;
      motion.checked = on;
    };
    if (gtAnima() === on) {
      apply();
      pending = null;
      return;
    }
    let expired = false;
    const finish = () => { if (current()) { pending = null; syncMotion(); } };
    // Pausa mesmo que as fotos não respondam.
    const timer = setTimeout(() => { expired = true; apply(); finish(); }, 1000);
    import("./fotos.js?v=7").then(p => p.trocar(apply,on,() => current() && !expired))
      .catch(() => { if (!expired) apply(); })
      .finally(() => { clearTimeout(timer); finish(); });
  }
  motion.addEventListener("change", () => changeMotion(motion.checked));
  document.querySelector("#anima").addEventListener("click", () => changeMotion(!(pending ?? gtAnima())));
  document.querySelector("#gt-customize").onclick = () => { syncMotion(); panel.showModal(); };
})();
