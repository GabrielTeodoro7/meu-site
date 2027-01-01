(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const root = document.documentElement.dataset;
  const panel = $("gt-prefs");
  const accent = $("gt-accent");
  const motion = $("gt-motion-pref");
  function save(key, value) {
    try { localStorage.setItem(key, value); } catch {}
  }
  function syncAccent() {
    try { accent.value = localStorage.getItem(accent.id); } catch { accent.value="amber"; }
    root.accent = accent.value = accent.value || "amber";
  }
  syncAccent();
  accent.onchange = () => save(accent.id, root.accent = accent.value);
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
    if (local) save("gt-motion-pref", mode);
    motion.checked = on;
    pending = on;
    const apply = () => {
      if (!current()) return;
      root.gtMotion = mode;
      motion.checked = on;
    };
    if (gtAnima() === on) {
      apply();
      pending = null;
      return;
    }
    let expired = false;
    const finish = () => { if (current()) { pending = null; syncMotion(); } };
    const timer = setTimeout(() => { expired = true; apply(); finish(); }, 1000);
    import("./fotos.js?v=7").then(p => p.trocar(apply,on,() => current() && !expired))
      .catch(() => { if (!expired) apply(); })
      .finally(() => { clearTimeout(timer); finish(); });
  }
  addEventListener("storage", e => {
    try{if(e.storageArea!==localStorage)return}catch{return}
    if (e.key === null || e.key === accent.id) syncAccent();
    if (e.key==="gt-motion-pref" && e.newValue==="off" &&
        localStorage.getItem(e.key)==="off") changeMotion(false,false);
  });
  motion.addEventListener("change", () => changeMotion(motion.checked));
  $("anima").addEventListener("click", () => changeMotion(!(pending ?? gtAnima())));
  $("gt-customize").onclick = () => { syncMotion(); panel.showModal(); };
})();
