// Importing a timed-out module later must not attach a second set of controls.
function gameLoader(url){
  let attempt=0;
  return async()=>{
    let timer;
    try{
      const {mount}=await Promise.race([
        import(url+(attempt?"&retry="+attempt:"")),
        new Promise((_,reject)=>{timer=setTimeout(reject,8000)})
      ]);
      mount();
      return true;
    }catch{attempt++;return false}
    finally{clearTimeout(timer)}
  };
}
export function mountArcade(){
  const start = document.getElementById("arcade-start");
  if (start) {
    const status = document.getElementById("arcade-status");
    function showBest(){
      try {
        const n = Number(localStorage.getItem("gt-reaction-best"));
        if (Number.isSafeInteger(n) && n > 0)
          document.getElementById("arcade-best").textContent = n + " ms";
      } catch {}
    }
    showBest();
    function beforeMount(event){
      if(event.key==="gt-reaction-best")showBest();
    }
    window.addEventListener("storage",beforeMount);
    let loading = false, loaded = false;
    const load=gameLoader("./arcade-reflex.js?v=11");
    start.addEventListener("keydown", event => {
      if (event.repeat && event.key === "Enter") event.preventDefault();
    });
    start.addEventListener("click", async event => {
      if (loaded) return;
      event.stopImmediatePropagation();
      if (loading) return;
      loading = true;
      const focusAtRequest = document.activeElement;
      start.setAttribute("aria-busy","true");
      status.textContent = "Carregando desafio de reflexo…";
      loaded=await load();
      if(loaded)window.removeEventListener("storage",beforeMount);
      loading=false;
      start.removeAttribute("aria-busy");
      if(!loaded){
        status.textContent="O desafio não carregou. Selecione Jogar para tentar novamente.";
      }else if(document.hidden||document.activeElement!==focusAtRequest){
        status.textContent="Pronto para começar.";
      }else start.click();
    });
  }
  // The memory station is below the fold. Load it near the viewport, or immediately when requested.
  const memory = document.getElementById("gt-memory");
  if (memory) {
    const controls = memory.querySelectorAll("#memory-quick,#memory-start,#memory-challenge");
    const notice = memory.querySelector("#memory-status");
    let pending, loading = false, loaded = false;
    const load=gameLoader("./arcade-memory.js?v=10");
    async function loadMemory() {
      if (loading || loaded) return;
      loading=true;
      loaded=await load();
      loading=false;
      const play=pending;
      pending=null;
      if(!loaded)notice.textContent="A memória não carregou. Escolha um modo para tentar de novo.";
      else if(!play)return;
      else if(document.hidden||document.activeElement!==play.focus)notice.textContent="Pronto. Escolha um modo para jogar.";
      else play.control.click();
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
