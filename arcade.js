export function mountArcade(){
  const start = document.getElementById("arcade-start");
  if (start) {
    const status = document.getElementById("arcade-status");
    try {
      const n = Number(localStorage.getItem("gt-reaction-best"));
      if (Number.isSafeInteger(n) && n > 0)
        document.getElementById("arcade-best").textContent = n + " ms";
    } catch {}
    let loading = false, loaded = false;
    start.addEventListener("keydown", event => {
      if (event.repeat && event.key === "Enter") event.preventDefault();
    });
    start.addEventListener("click", event => {
      if (loaded) return;
      event.stopImmediatePropagation();
      if (loading) return;
      loading = true;
      const focusAtRequest = document.activeElement;
      start.setAttribute("aria-busy","true");
      status.textContent = "Carregando desafio de reflexo…";
      const script = document.createElement("script");
      script.src = "./arcade-reflex.js?v=7";
      script.onload = () => {
        loaded = true;
        start.removeAttribute("aria-busy");
        if (document.hidden || document.activeElement !== focusAtRequest) {
          status.textContent = "Pronto para começar.";
          return;
        }
        start.click();
      };
      script.onerror = () => {
        loading = false;
        start.removeAttribute("aria-busy");
        status.textContent = "O desafio não carregou. Selecione Jogar para tentar novamente.";
        script.remove();
      };
      document.head.append(script);
    });
  }
  // The memory station is below the fold. Load it near the viewport, or immediately when requested.
  const memory = document.getElementById("gt-memory");
  if (memory) {
    const controls = memory.querySelectorAll("#memory-quick,#memory-start,#memory-challenge");
    const notice = memory.querySelector("#memory-status");
    let pending, loading = false, loaded = false;
    function loadMemory() {
      if (loading || loaded) return;
      loading = true;
      const script = document.createElement("script");
      script.src = "./arcade-memory.js?v=5";
      script.onload = () => {
        loaded = true;
        const play = pending;
        pending = null;
        if (!play) return;
        if (document.hidden || document.activeElement !== play.focus) {
          notice.textContent = "Pronto. Escolha um modo para jogar.";
          return;
        }
        play.control.click();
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
        pending = {control, focus: document.activeElement};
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

}
