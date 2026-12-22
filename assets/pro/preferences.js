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
  motion.checked = gtAnima();
  accent.addEventListener("change", () => save("gt-accent", root.dataset.accent = accent.value));

  // "sempre" registra que a pessoa pediu animação mesmo com o aparelho pedindo menos movimento.
  function animate(on) {
    root.dataset.gtMotion = on ? "on" : "off";
    if (on && !gtAnima()) root.dataset.gtMotion = "sempre";
    motion.checked = on;
    save("gt-motion-pref", root.dataset.gtMotion);
  }
  // fotos.js mantém o ponto da leitura. Sem ele, a troca acontece do mesmo jeito.
  const swap = () => import("./fotos.js?v=2").then(photos => photos.trocar(animate), () => animate(!gtAnima()));
  motion.addEventListener("change", swap);
  document.querySelector("#anima").addEventListener("click", swap);
  document.querySelector("#gt-customize").onclick = () => panel.showModal();
})();
