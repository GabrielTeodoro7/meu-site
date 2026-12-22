(() => {
  "use strict";
  const root = document.documentElement;
  const panel = document.querySelector("#gt-prefs");
  const accent = panel.querySelector("#gt-accent");
  const motion = panel.querySelector("#gt-motion-pref");
  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  accent.value = read("gt-accent") || "amber";
  if (!accent.value) accent.value = "amber";
  motion.checked = read("gt-motion-pref") !== "off";
  function apply() {
    root.dataset.accent = accent.value;
    root.dataset.gtMotion = motion.checked ? "on" : "off";
  }
  apply();
  panel.addEventListener("change", () => {
    apply();
    try {
      localStorage.setItem("gt-motion-pref", root.dataset.gtMotion);
      localStorage.setItem("gt-accent", accent.value);
    } catch { /* Continua válido até recarregar a página. */ }
  });
  document.querySelector("#gt-customize").onclick = () => panel.showModal();
})();
