// A página funciona sem câmera. Uma só leitura de layout por cena visível.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const nodes = document.querySelectorAll('.studio-view,.creator-hero,.creator-section,.ridge,.hero,.panel,.contact-block,.gt-explore,.breu,.life-card');
  const assetRoot = document.currentScript.src;
  const stills = new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries) if(isIntersecting){
      target.classList.add("ready");
      stills.unobserve(target);
    }
  },{rootMargin:"350px"});
  document.querySelectorAll(".life-card,.breu,#historia").forEach(node=>stills.observe(node));
  const cabin = document.querySelector('.studio-view');
  const booth = cabin?.querySelector('.booth');
  const connection = navigator.connection;
  const visible = new Set();
  let frame = 0, ready = false, load;
  const clamp = n => Math.max(0, Math.min(1,n));

  function prepare(spin=true) {
    if (!booth) return;
    if (!ready) {
      ready = true;
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.src = new URL('cabin.webp',assetRoot).href;
      booth.prepend(img);
    }
    if (spin && !load && canSpin()) {
      load = import('./fone.js').then(m=>m.mount(booth,canSpin,schedule))
        .catch(()=>{cabin.classList.add('still')});
    }
  }
  const tall = matchMedia('(min-height: 540px)');
  function canSpin(){
    return root.hasAttribute('data-serra') && tall.matches && !cabin.classList.contains('still');
  }
  if (booth) {
    // Não competir com o estúdio no primeiro carregamento.
    const watch = new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){
        if(scrollY>0) prepare();
        else if(innerWidth>700 && !connection?.saveData && cabin.getBoundingClientRect().top<innerHeight) prepare(false);
      }
    },{rootMargin:'120px 0px'});
    watch.observe(cabin);
    addEventListener('scroll',()=>{
      if(cabin.getBoundingClientRect().top<innerHeight+500 && cabin.getBoundingClientRect().bottom>0) prepare();
    },{once:true,passive:true});
  }
  function paint() {
    frame = 0;
    const h = innerHeight;
    const views = Array.from(visible, node=>[node,node.getBoundingClientRect()]);
    const stage = visible.has(cabin) && canSpin() ? booth.offsetHeight : 0;
    for (const [node, rect] of views) {
      const travel = clamp(-rect.top / Math.max(rect.height,1));
      const entrance = clamp((rect.top/h-.58)/.42);
      node.style.setProperty('--travel',travel.toFixed(3));
      node.style.setProperty('--enter',entrance.toFixed(3));
      node.style.setProperty('--pass',clamp((h-rect.top)/(h+rect.height)).toFixed(3));
      if(node===cabin && stage && scrollY>0){
        const progress=clamp((68-rect.top)/Math.max(rect.height-stage,1));
        if(rect.bottom>0 && rect.top<h && progress<.98) prepare();
        load?.then(show=>show?.(progress));
      }
    }
  }
  function schedule() {
    if(!frame && visible.size) frame=requestAnimationFrame(paint);
  }
  const observer = new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.target.classList.contains("creator-hero")) entry.target.classList.toggle("wet",entry.isIntersecting);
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
  // As seções de baixo mudam para dentro do quarto. Só carrega quando a pessoa começa a usar a página.
  const palco=()=>import('./palco.js?v=1').catch(()=>{});
  if(scrollY>0 || location.hash) palco();
  else {
    for(const sinal of ['scroll','wheel','touchstart','pointerdown','keydown']) addEventListener(sinal,palco,{once:true,passive:true});
    // O navegador cria um pointermove parado quando a página muda de tamanho. Esse não conta.
    addEventListener('pointermove',function mexeu(e){if(e.movementX || e.movementY){removeEventListener('pointermove',mexeu);palco()}},{passive:true});
  }
  new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['data-gt-motion']});
  reduce.addEventListener('change',sync);
  connection?.addEventListener?.('change',sync);
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  sync();
})();
