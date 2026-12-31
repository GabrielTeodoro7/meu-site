// A página funciona sem câmera. Uma só leitura de layout por cena visível.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const nodes = document.querySelectorAll('.creator-hero,.creator-section,.ridge,.hero,.panel,.contact-block,.gt-explore,.life-card');
  const stills = new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries) if(isIntersecting){
      target.classList.add("ready");
      stills.unobserve(target);
    }
  },{rootMargin:"350px"});
  document.querySelectorAll(".life-card,#historia").forEach(node=>stills.observe(node));
  const connection = navigator.connection;
  const visible = new Set();
  let frame = 0;
  const clamp = n => Math.max(0, Math.min(1,n));

  function paint() {
    frame = 0;
    const h = innerHeight;
    const views = Array.from(visible, node=>[node,node.getBoundingClientRect()]);
    for (const [node, rect] of views) {
      const travel = clamp(-rect.top / Math.max(rect.height,1));
      const entrance = clamp((rect.top/h-.58)/.42);
      node.style.setProperty('--travel',travel.toFixed(3));
      node.style.setProperty('--enter',entrance.toFixed(3));
      node.style.setProperty('--pass',clamp((h-rect.top)/(h+rect.height)).toFixed(3));
    }
  }
  function schedule() {
    if(!frame && visible.size) frame=requestAnimationFrame(paint);
  }
  const observer = new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    schedule();
  },{rootMargin:'80px'});
  function sync() {
    observer.disconnect();
    visible.clear();
    const enabled=root.dataset.gtMotion==='sempre' || !reduce.matches && root.dataset.gtMotion!=='off' && !connection?.saveData;
    root.toggleAttribute('data-serra',enabled);
    const switcher=document.getElementById('anima');
    if(switcher) switcher.textContent=switcher.title=enabled?'Parar animação':'Ligar animação';
    if(enabled) nodes.forEach(node=>observer.observe(node));
  }
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-gt-motion']});
  reduce.addEventListener('change',sync);
  connection?.addEventListener?.('change',sync);
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  sync();
  // O quarto. Com a animação ligada ele entra assim que a página termina de carregar. Parada, só quando a pessoa começa a usar.
  // Sem o arquivo do quarto, a passagem ficaria vazia.
  // A folha e a cena podem chegar depois que a pessoa já saiu do destino inicial.
  const esperaLeitura=new AbortController();
  let saiuDoHash=null;
  function saiuDoDestino(e){
    if(e.defaultPrevented||e.target?.closest?.("dialog"))return;
    if(e.type==="wheel"&&(e.ctrlKey||!e.deltaY))return;
    if(e.type==="keydown"&&(!["PageDown","PageUp","Home","End","ArrowDown","ArrowUp"].includes(e.key)||
      e.target?.closest?.("input,textarea,select,[contenteditable]")))return;
    saiuDoHash=location.hash;
  }
  for(const t of ["wheel","touchmove","keydown"])addEventListener(t,saiuDoDestino,{passive:true,signal:esperaLeitura.signal});
  // Um toque pode começar antes de o módulo do quarto chegar.
  let toque=null,prazo;
  const op={capture:true,passive:true,signal:esperaLeitura.signal};
  addEventListener("pointerdown",e=>{
    if(!e.isPrimary||!e.target.closest?.("button,a,input,select,summary"))return;
    clearTimeout(prazo);toque=e.pointerId;
    prazo=setTimeout(()=>toque=null,5000);
  },op);
  for(const t of ["pointerup","pointercancel","blur"])addEventListener(t,e=>{
    if(t==="blur"?e.target!==window:e.pointerId!==toque)return;
    clearTimeout(prazo);prazo=setTimeout(()=>toque=null,50);
  },op);
  const cancelar=()=>{esperaLeitura.abort();clearTimeout(prazo);toque=null};
  let carregando;
  // Uma rodada iniciada antes da montagem tem prioridade sobre o salto inicial.
  const palco=()=>carregando??=import('./palco.js?v=17')
    .then(m=>m.iniciar(()=>{cancelar();return document.activeElement?.matches(".creator-arcade button")?location.hash:saiuDoHash},cancelar,()=>toque!==null))
    .catch(()=>{cancelar();document.querySelector('.studio-view')?.remove()});
  if(scrollY>0 || location.hash) palco();
  else {
    if(root.hasAttribute('data-serra')) addEventListener('load',()=>(self.requestIdleCallback||setTimeout)(palco));
    for(const sinal of ['scroll','wheel','touchstart','pointerdown','keydown']) addEventListener(sinal,palco,{once:true,passive:true});
    // O navegador cria um pointermove parado quando a página muda de tamanho. Esse não conta.
    addEventListener('pointermove',function mexeu(e){if(e.movementX || e.movementY){removeEventListener('pointermove',mexeu);palco()}},{passive:true});
  }
})();
