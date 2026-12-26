(function(){
"use strict";
const tabs=[...document.querySelectorAll("[data-tab]")], panels=[...document.querySelectorAll(".panel")], menu=document.getElementById("menu-toggle"), nav=document.getElementById("site-nav");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
function closeMenu(){nav.classList.remove("open");menu.setAttribute("aria-expanded","false");}
// Switch focus and visibility together, before CSS hides the previous control.
const compactMenu=matchMedia("(max-width:1200px)"), header=nav.closest(".topbar");
const liveLink=document.getElementById("pro-live-link");
function updateMenuLayout({matches:compact}){
  const active=document.activeElement;
  header.toggleAttribute("data-menu-compact",compact);
  if(!compact){
    closeMenu();
    if(active===menu||active===liveLink)tabs[0]?.focus({preventScroll:true});
  }else if(nav.contains(active)&&!nav.classList.contains("open")){
    menu.focus({preventScroll:true});
  }
}
compactMenu.addEventListener("change",updateMenuLayout);
updateMenuLayout(compactMenu);
menu.addEventListener("click",()=>{const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));});
document.addEventListener("keydown",e=>{
  if(e.key!=="Escape"||!nav.classList.contains("open"))return;
  const restore=nav.contains(document.activeElement);
  closeMenu();
  if(restore)menu.focus({preventScroll:true});
});
function focusPanelHeading(panel){
  const heading=panel.querySelector("h2")||panel;
  if(!heading.hasAttribute("tabindex")){
    heading.tabIndex=-1;
    heading.addEventListener("blur",()=>heading.removeAttribute("tabindex"),{once:true});
  }
  heading.focus({preventScroll:true});
}
function showTab(name,scroll,keyboard=false){
  const panel=panels.find(p=>p.id==="panel-"+name);
  if(!panel)return;
  // The full portfolio stays in document order, including without scripts.
  // Only the legacy Creator handoff is conditional.
  const handoff = document.getElementById("panel-aovivo");
  handoff.hidden = panel !== handoff;
  closeMenu();
  if(scroll){
    if(location.hash!=="#"+name)history.pushState(null,"","#"+name);
    // Keyboard jumps and distant destinations go straight to the target. A long
    // smooth jump through lazy content can leave the focused heading off screen.
    const near = Math.abs(panel.getBoundingClientRect().top) < 1.8 * innerHeight;
    const animate = near && !keyboard && gtAnima();
    panel.scrollIntoView({behavior:animate?"smooth":"instant",block:"start"});
    focusPanelHeading(panel);
  }
  if(name==="projetos")loadProjects();
  if(name==="resenha")loadPosts();
}
tabs.forEach(t=>t.addEventListener("click",event=>showTab(t.dataset.tab,true,event.detail===0)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",event=>showTab(b.dataset.goto,true,event.detail===0)));
document.addEventListener("click",e=>{if(!nav.contains(e.target)&&!menu.contains(e.target))closeMenu();});
document.addEventListener("focusin",e=>{if(!nav.contains(e.target)&&!menu.contains(e.target))closeMenu();});

  const contactLink = document.querySelector('.tabs a[href="#contato"]');
  const contact = document.getElementById("contato");
  contactLink.addEventListener("click",closeMenu);

  const reposEl=document.getElementById("repos"), postsEl=document.getElementById("posts");
  // A navegação e os estudos locais funcionam mesmo que o módulo dos índices falhe.
  function feed(name, section, retryId){
    import("./assets/pro/feeds.js?v=2").then(module=>module[name]()).catch(()=>{
      section.dataset.listState="failed";
      section.textContent="Não foi possível carregar a lista.";
      const retry=document.getElementById(retryId);
      retry.hidden=false;
      retry.onclick=()=>location.reload();
    });
  }
  function loadProjects(){feed("loadProjects",reposEl,"projects-retry")}
  function loadPosts(){feed("loadPosts",postsEl,"posts-retry")}
  function showHash() {
    const name=location.hash.slice(1);
    const heading=document.getElementById(name);
    if(heading?.matches("#featured-projects article.featured h3")){
      showTab("projetos",false);
      const search=document.getElementById("repo-search");
      if(heading.closest("[hidden]")&&search?.value){
        search.value="";
        search.dispatchEvent(new Event("input"));
      }
      heading.scrollIntoView({behavior:"instant",block:"center"});
      heading.focus({preventScroll:true});
      return true;
    }
    const panel=panels.find(p=>p.id==="panel-"+name);
    if(!panel)return false;
    showTab(name,false);
    if(name==="resenha"||name==="conquistas"||name==="sobre"){
      panel.scrollIntoView({behavior:"instant",block:"start"});
      focusPanelHeading(panel);
    }else if(name==="aovivo"||name==="projetos")panel.scrollIntoView({behavior:"instant",block:"start"});
    return true;
  }
  document.body.classList.add("enhanced");
  document.body.classList.toggle("tracking",gtAnima());
  // Resolve explicit project jumps synchronously. Hashchange otherwise races
  // the next Tab key and restores focus to a heading the reader already left.
  for (const link of document.querySelectorAll('a[href^="#projeto-"]')) {
    link.addEventListener("click", event=>{
      if(event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)return;
      event.preventDefault();
      if(location.hash !== link.hash)history.pushState(null,"",link.hash);
      showHash();
    });
  }
  if(!showHash())showTab("sobre",false);
  // Track the original bookmark only while the reader stays on it. Wait for
  // layout before observing earlier feeds.
  const landing = document.activeElement;
  const fragment = location.hash;
  const initialY = scrollY;
  const positioned = new Promise(resolve=>requestAnimationFrame(resolve))
    .then(()=>document.fonts?.ready)
    .then(()=>{
      if(!fragment || location.hash!==fragment || document.activeElement!==landing ||
        Math.abs(scrollY-initialY)>1 || !landing?.matches("main h2,main h3"))return;
      const isProject = landing.matches("h3");
      const destination = isProject ? landing : landing.closest(".panel");
      destination?.scrollIntoView({behavior:"instant",block:isProject?"center":"start"});
    });
  addEventListener("hashchange",()=>{if(!showHash()&&!location.hash)showTab("sobre",false)});

  // Changing a demo never sends a request or stores any data.
  for(const figure of document.querySelectorAll(".study")){
    const button = figure.querySelector(".simulate");
    const caption = figure.querySelector(".demo-caption");
    const start = caption.textContent;
    const action = button.textContent;
    button.addEventListener("click",()=>{
      const preview = figure.classList.toggle("preview");
      // No Aprimore, o botão e a chave de alto contraste são a mesma coisa.
      const contrast = figure.querySelector("[value=preview]");
      if(contrast)contrast.checked = preview;
      caption.textContent = preview ? caption.dataset.next : start;
      button.textContent = preview ? "Reiniciar" : action;
    });
    button.hidden = false;
  }

  // Controles do capítulo Aprimore: mesmas opções e limites do painel original.
  const access=document.querySelector(".acesso"), board=access.closest(".study");
  access.hidden=false;
  access.addEventListener("input",({target})=>{
    if(target.type==="range"){
      board.style.setProperty("--escala",target.value/100);
      access.querySelector("label b").textContent=target.value+"%";
    }else board.classList.toggle(target.value,target.checked);
  });

  // Scroll, keyboard shortcuts and explicit fragments share one set of requests.
  for (const [id,load] of [["repo-search",loadProjects],["post-search",loadPosts]]) {
    const search=document.getElementById(id);
    search.addEventListener("focus",()=>load(),{once:true});
    search.addEventListener("input",()=>load(),{once:true});
  }
  if ("IntersectionObserver" in window) {
    const lazy = new IntersectionObserver(entries=>{
      for (const {target,isIntersecting} of entries) {
        if(!isIntersecting)continue;
        lazy.unobserve(target);
        if(target===reposEl)loadProjects();
        if(target===postsEl)loadPosts();
      }
    // A destination just below an empty feed must not request the feed
    // behind the fixed navigation bar and push that destination away.
    }, {rootMargin:"-80px 0px 0px"});
    positioned.then(()=>{
      lazy.observe(reposEl);
      lazy.observe(postsEl);
    });
  } else {
    loadProjects();
    loadPosts();
  }

  // Chama cada parte quando ela chega perto da tela. Quem devolve false continua na espera.
  function near(parts,margin,run){
    if(!("IntersectionObserver" in window))return parts.forEach(run);
    const watch=new IntersectionObserver(entries=>{
      for(const {target,isIntersecting} of entries)if(isIntersecting&&run(target)!==false)watch.unobserve(target);
    },{rootMargin:margin+" 0px"});
    parts.forEach(part=>watch.observe(part));
    return watch;
  }

  // A busca, a navegação rápida e os atalhos por texto chegam com as partes da página que os usam.
  const scripts={},commandOpen=document.getElementById("command-open");
  const hubStatus=document.getElementById("pro-hub-status");
  const script=src=>scripts[src]??=new Promise(done=>{
    const tag=document.createElement("script");
    tag.onload=()=>done(true);
    tag.onerror=()=>{delete scripts[src];tag.remove();done(false);};
    tag.src=src;document.body.append(tag);
  }),hub=()=>script("hub.js?v=3").then(()=>{
    if(!commandOpen.onclick)return false;
    hubStatus.textContent="";
    hubStatus.hidden=true;
    return true;
  });
  const loadSearch=()=>script("search.js?v=5");
  near([document.getElementById("panel-projetos")],"100%",loadSearch);
  for(const finder of document.querySelectorAll("[data-search]")){
    const input=finder.querySelector('input[type="search"]');
    const status=finder.querySelector("[data-search-status]");
    const retry=finder.querySelector("[data-search-retry]");
    if(!input||!status||!retry)continue;
    let pending=false;
    function request(){
      if(pending||finder.dataset.searchReady)return;
      pending=true;
      retry.hidden=true;
      status.textContent="Preparando a busca…";
      loadSearch().then(()=>{
        pending=false;
        if(finder.dataset.searchReady)return;
        status.textContent="A busca não carregou. Você ainda pode navegar pela página.";
        retry.hidden=false;
      });
    }
    const start=()=>{if(retry.hidden)request();};
    input.addEventListener("focus",start);
    input.addEventListener("input",start);
    retry.addEventListener("click",()=>{
      request();
      input.focus({preventScroll:true});
    });
  }
  near([document.querySelector("footer")],"100%",hub);
  // Clique, Ctrl+K ou comando antes da hora: a página atende assim que o script carregar.
  const early=(el,type,again)=>{
    let pending=false;
    el.addEventListener(type,event=>{
      if(commandOpen.onclick)return;
      event.preventDefault();
      if(pending)return;
      pending=true;
      hubStatus.hidden=false;
      hubStatus.textContent="Carregando atalhos…";
      hub().then(ready=>{
        pending=false;
        if(!ready){
          hubStatus.textContent="Os atalhos não carregaram. Tente novamente.";
          return;
        }
        again();
      });
    });
  };
  early(commandOpen,"click",()=>commandOpen.click());
  const terminal=document.getElementById("terminal-form");
  early(terminal,"submit",()=>terminal.requestSubmit());
  document.addEventListener("keydown",event=>{
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"&&!commandOpen.onclick){event.preventDefault();commandOpen.click()}
  });

  // Os pôsteres ficam fora do primeiro carregamento. Sem JavaScript os
  // links continuam abrindo os arquivos e o navegador usa o lazy nativo.
  const posters=document.querySelectorAll(".film a");
  function reveal(link){
    if (link.querySelector("img"))return;
    const image=new Image(link.dataset.largura,link.dataset.altura);
    image.alt=link.dataset.description;
    image.decoding="async";
    image.src=link.href;
    link.querySelector(".film-crop").append(image);
  }
  near(posters,"55%",reveal);

  // As imagens de cada capítulo esperam em <noscript> até ele ficar a uma tela de distância.
  // O lazy nativo começa cedo demais aqui e pesaria na primeira visita.
  const chapters=document.querySelectorAll("#featured-projects article");
  function unpack(chapter){
    if(!gtAnima()&&chapter.matches(".pede"))return false;
    for(const pending of chapter.querySelectorAll("noscript.perto")){
      const box=document.createElement("template");
      box.innerHTML=pending.textContent;
      pending.replaceWith(box.content);
    }
  }
  const waiting=near(chapters,"100%",unpack);
  // Religada a animação, o PedeON volta a precisar das telas soltas.
  if(waiting)new MutationObserver(()=>{waiting.unobserve(chapters[0]);waiting.observe(chapters[0])})
    .observe(document.documentElement,{attributes:true,attributeFilter:["data-gt-motion"]});

  const viewer=document.getElementById("art-view");
  if (viewer?.showModal){
    const full=viewer.querySelector("a");
    const label=viewer.querySelector("strong");
    for(const link of posters)link.addEventListener("click",event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button)return;
      reveal(link);
      const photo=link.querySelector("img");
      if(photo.complete&&!photo.naturalWidth)return;
      event.preventDefault();
      const first=photo.parentElement.getBoundingClientRect();
      label.textContent=link.querySelector("span").textContent;
      full.href=link.href;
      full.replaceChildren(photo.cloneNode());
      link.focus({preventScroll:true});
      viewer.showModal();
      if(!gtAnima()||!viewer.animate)return;
      const last=full.getBoundingClientRect();
      const x=first.left+first.width/2-last.left-last.width/2;
      const y=first.top+first.height/2-last.top-last.height/2;
      viewer.animate([
        {transform:`translate(${x}px,${y}px) scale(${first.width/last.width})`},
        {transform:"none"}
      ],{duration:360,easing:"cubic-bezier(.2,.7,.2,1)"});
    });
    viewer.addEventListener("click",e=>{if(e.target===viewer)viewer.close()});
    viewer.addEventListener("close",()=>full.replaceChildren());
  }

  // A single, scroll-driven camera. Read all bounds before changing any layer.
  const hero = document.querySelector(".hero");
  const ascent = document.querySelector(".ascent");
  const scenes = new Set();
  const stages = [...document.querySelectorAll("[data-scene]")];
  const switcher = document.getElementById("anima");
  let frame = 0, pointer = 0;
  // Com animação entra a direção do filme. Sem ela, a mesma história vem em fotos.
  function stage(moving){
    switcher.textContent = switcher.title = moving ? "Parar animação" : "Ligar animação";
    const sheet = document.getElementById("fotos-css");
    if(sheet)sheet.media = moving ? "not all" : "all";
    if(moving)import("./assets/filme/direcao.js?v=4").catch(()=>{});
    else if(!navigator.connection?.saveData)import("./assets/pro/fotos.js?v=3").catch(()=>{});
  }
  function update(){
    frame = 0;
    const h = window.innerHeight;
    const moving = gtAnima();
    // A pending scroll frame can observe a media change before its event.
    // Reconcile the animation state in that same frame, even if delivery lags.
    if (document.body.classList.contains("tracking") !== moving) setTracking(moving);
    const selected = panels.filter(p=>!p.hidden && p.getBoundingClientRect().top<=h*.36).pop();
    const visible = moving ? [...scenes].map(scene=>{
      const figure = scene.querySelector(".study");
      return [scene,scene.getBoundingClientRect(),figure?.getBoundingClientRect()];
    }) : [];
    document.body.classList.toggle("at-peak",window.scrollY < 36);
    const atContact = contact.getBoundingClientRect().top <= h*.36;
    if(atContact)contactLink.setAttribute("aria-current","location");
    else contactLink.removeAttribute("aria-current");
    for(const tab of tabs){
      if(!atContact && selected?.id === "panel-"+tab.dataset.tab)tab.setAttribute("aria-current","location");
      else tab.removeAttribute("aria-current");
    }
    if(!moving)return;
    for(const [scene,box,object] of visible){
      if(!box.height || box.bottom<0 || box.top>h)continue;
      if(scene===ascent){
        const camera=Math.min(1,Math.max(0,-box.top / box.height));
        hero.classList.toggle("past-portrait",camera>=.26);
        hero.style.setProperty("--camera",camera.toFixed(4));
        hero.style.setProperty("--pointer",pointer.toFixed(3));
      }else{
        const delta = (h*.5 - (box.top+box.height*.5))/(h+box.height);
        scene.style.setProperty("--depth",delta.toFixed(4));
        if (object) {
          // A case can exceed one screen on a phone. Synchronize with the
          // physical study, so it assembles while it is actually in view.
          const center = (h - object.top - object.height*.5)/h;
          const progress = Math.min(1,Math.max(0,center));
          const t = progress*progress*(3-2*progress);
          scene.style.setProperty("--turn",(t-.5).toFixed(4));
        }
      }
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(update)}
  function setTracking(moving){
    document.body.classList.toggle("tracking",moving);
    stage(moving);
    if(!moving){
      for(const el of stages){
        el.style.removeProperty("--depth");
        el.style.removeProperty("--turn");
      }
      hero.style.removeProperty("--pointer");
      hero.style.removeProperty("--camera");
      hero.classList.remove("past-portrait");
    }
  }
  function reset(){
    setTracking(gtAnima());
    schedule();
  }
  if ("IntersectionObserver" in window){
    const observer = new IntersectionObserver(entries=>{
      for (const {target,isIntersecting} of entries) {
        if(isIntersecting)scenes.add(target);
        else scenes.delete(target);
      }
      schedule();
    });
    for(const el of stages)observer.observe(el);
  }else{
    for(const el of stages)scenes.add(el);
  }
  if("ResizeObserver" in window)new ResizeObserver(schedule).observe(document.querySelector("main"));
  addEventListener("scroll",schedule,{passive:true});
  addEventListener("resize",schedule);
  reduced.addEventListener("change", reset);
  new MutationObserver(reset).observe(document.documentElement,{attributes:true,attributeFilter:["data-gt-motion"]});
  if (matchMedia("(pointer:fine)").matches) {
    hero.addEventListener("pointermove",event=>{
      if(!gtAnima())return;
      pointer = (event.clientX/innerWidth-.5)*2;
      schedule();
    });
    hero.addEventListener("pointerleave",()=>{pointer=0;schedule()});
  }
  update();
  stage(gtAnima());

  // Keep the name and contact links available even if the portrait fails.
  const background = hero.querySelector(".pro-signature img");
  background.addEventListener("error",()=>hero.classList.add("no-photo"),{once:true});
  if(background.complete && !background.naturalWidth)hero.classList.add("no-photo");
})();
