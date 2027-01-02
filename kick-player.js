// Only the channel authorized for Universo GT; never turn user input into an embed URL.
export function mount(section,onChange=()=>{}){
  const config="https://player.kick.com/souoth?autoplay=false&muted=true";
  const panel=document.createElement("div");
  panel.className="card";
  panel.style.marginBlockStart="16px";
  const title=document.createElement("h3");
  title.textContent="Assista aqui";
  title.tabIndex=-1;
  const notice=document.createElement("p");
  notice.className="muted";
  notice.textContent="O player oficial exibe a transmissão quando ela está no ar.";
  const frame=document.createElement("iframe");
  frame.title="Player oficial da KICK: transmissão do TH";
  frame.loading="lazy";
  frame.referrerPolicy="no-referrer";
  frame.allowFullscreen=true;
  frame.allow="fullscreen; camera 'none'; microphone 'none'; geolocation 'none'";
  Object.assign(frame.style,{display:"block",width:"100%",aspectRatio:"16 / 9",height:"auto",minHeight:"180px",border:"0",borderRadius:"12px",background:"#171618"});
  frame.src=config;
  const fallback=document.createElement("a");
  fallback.className="btn ghost";
  fallback.href="https://kick.com/souoth";
  fallback.target="_blank";
  fallback.rel="noopener noreferrer";
  fallback.textContent="Abrir o canal na KICK ↗";
  // Um iframe externo pode ficar em branco mesmo após o módulo carregar.
  // Só o visitante pede nova conexão; não inferir status da live pelo evento load.
  const actions=document.createElement("div"),retry=document.createElement("button");
  actions.style.cssText="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px";
  retry.type="button";
  retry.className="btn ghost";
  retry.textContent="Recarregar player da KICK";
  retry.style.cssText="min-height:44px;white-space:normal";
  retry.onclick=event=>{
    frame.src=config;
    retry.focus({preventScroll:true});
    if(event.detail>0&&(event.pointerType==="touch"||innerHeight<=600))revealTouch(section);
  };
  actions.append(fallback);
  // Remover o iframe encerra a reprodução, inclusive se o áudio estiver ligado.
  const toggle=document.createElement("button");
  toggle.type="button";
  toggle.className="btn ghost";
  toggle.style.cssText="min-height:44px;white-space:normal;margin-bottom:12px";
  const slot=document.createElement("div");
  slot.id="kick-player-slot";
  toggle.setAttribute("aria-controls",slot.id);
  // A âncora inicial pode receber foco entre pressionar e soltar Espaço.
  if(location.hash==="#aovivo"){
    let held=false,recovered=false;
    const cancel=()=>{held=recovered=false};
    toggle.addEventListener("keydown",e=>{
      if(e.key!==" ")cancel();
      else if(!e.repeat)held=slot.contains(frame)&&!e.defaultPrevented;
    });
    for(const type of ["keyup","pointerdown","hashchange","blur"])addEventListener(type,cancel);
    section.addEventListener("focus",e=>{
      if(!held||e.relatedTarget!==toggle||location.hash!=="#aovivo")return cancel();
      recovered=true;
      toggle.focus({preventScroll:true});
    });
    toggle.addEventListener("keyup",e=>{
      if(recovered&&slot.contains(frame)&&e.key===" "&&!e.defaultPrevented){
        e.preventDefault();
        cancel();
        toggle.click();
      }
    });
  }
  function setOpen(open){
    toggle.setAttribute("aria-expanded",String(open));
    toggle.textContent=open?"Desligar player da KICK":"Reabrir player da KICK";
    if(open){
      slot.append(frame);
      actions.append(retry);
    }else{
      frame.remove();
      retry.remove();
    }
  }
  toggle.onclick=event=>{
    const open=!slot.contains(frame);
    setOpen(open);
    onChange(open);
    if(open&&event.detail>0&&(event.pointerType==="touch"||innerHeight<=600))revealTouch(section);
  };
  setOpen(true);
  panel.append(title,notice,toggle,slot,actions);
  section.append(panel);
  return title;
}

// Acompanhar somente quem abriu por toque e continuou no vídeo.
let tracking;
export function revealTouch(section){
  tracking?.abort();
  const controller=new AbortController();
  tracking=controller;
  const {signal}=controller,stop=()=>controller.abort();
  const slot=section.querySelector("#kick-player-slot");
  const wide=matchMedia("(orientation:landscape)");
  let landscape=wide.matches,changing=false;
  function align(){
    if(landscape&&innerHeight<=600)slot.scrollIntoView({block:"end",behavior:"instant"});
    else slot.parentElement.querySelector("h3").scrollIntoView({block:"start",behavior:"instant"});
  }
  function check(){
    if(changing||wide.matches!==landscape)return;
    const box=slot.getBoundingClientRect();
    if(box.bottom<=0||box.top>=innerHeight||!slot.firstChild)stop();
  }
  align();
  addEventListener("scroll",check,{passive:true,signal});
  for(const type of ["keydown","pointerdown","wheel","touchstart","hashchange","pagehide"])
    addEventListener(type,stop,{passive:true,signal});
  wide.addEventListener?.("change",()=>{
    landscape=wide.matches;
    changing=true;
    requestAnimationFrame(()=>{
      if(signal.aborted||!slot.firstChild||document.hidden||document.fullscreenElement)return stop();
      align();
      changing=false;
    });
  },{signal});
}
