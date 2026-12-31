(() => {
  "use strict";
  const root = document.documentElement;
  const panel = document.getElementById("gt-prefs");
  const accent = panel.querySelector("#gt-accent");
  const motion = panel.querySelector("#gt-motion-pref");
  function save(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  }
  try { accent.value = localStorage.getItem("gt-accent") || "amber"; } catch {}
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
  function changeMotion(on, local=true) {
    const id = ++request;
    const current = () => id === request;
    const limited = navigator.connection?.saveData || reduced.matches;
    const mode = !on ? "off" : limited ? "sempre" : "on";
    // Salva antes de baixar as fotos.
    if (local) save("gt-motion-pref", mode);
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
  addEventListener("storage", e => {
    if (e.key==="gt-motion-pref" && e.newValue==="off" && e.storageArea===localStorage &&
        localStorage.getItem(e.key)==="off") changeMotion(false,false);
  });
  motion.addEventListener("change", () => changeMotion(motion.checked));
  document.getElementById("anima").addEventListener("click", () => changeMotion(!(pending ?? gtAnima())));
  document.getElementById("gt-customize").onclick = () => { syncMotion(); panel.showModal(); };
})();
