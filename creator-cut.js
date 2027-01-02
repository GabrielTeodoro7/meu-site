// The moving set is an enhancement; native scrolling and the static page always work.
const hero=document.querySelector(".creator-hero");
const stage=document.querySelector(".creator-stage");
const live=document.querySelector("#aovivo");
const clips=document.querySelector("#conteudo .section-head");
const root=document.documentElement;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const sheet=document.createElement("link");
sheet.rel="stylesheet";
sheet.href=new URL("./creator-cut.css",import.meta.url).href+"?v=14";
// WebKit pode soltar o foco ao concluir o salto inicial para #conteudo.
const video=document.querySelector("#creator-watch"),closeVideo=document.querySelector("#watch-close");
function restoreVideoFocus(){
  if(video.open&&document.hasFocus()&&document.activeElement===document.body)closeVideo.focus({preventScroll:true});
}
sheet.addEventListener("load",restoreVideoFocus,{once:true});
closeVideo.addEventListener("blur",event=>{
  if(!event.relatedTarget&&video.open&&performance.now()<3000)requestAnimationFrame(restoreVideoFocus);
});
document.head.append(sheet);

let frame=0;
const clamp=value=>Math.min(1,Math.max(0,value));
function paint(){
  frame=0;
  if(reduced.matches||root.dataset.gtMotion==="off"){
    delete root.dataset.creatorCamera;
    return;
  }
  const height=window.innerHeight;
  const opening=clips.getBoundingClientRect();
  const cut=clamp((height*.12-hero.getBoundingClientRect().top)/(height*.86));
  const reveal=clamp((height*.9-opening.top)/(height*.48));
  hero.style.setProperty("--flight",cut.toFixed(3));
  stage.style.setProperty("--cut",cut.toFixed(3));
  clips.style.setProperty("--reveal",reveal.toFixed(3));
  root.dataset.creatorCamera="";
}
function update(){
  if(!frame)frame=requestAnimationFrame(paint);
}
window.addEventListener("scroll",update,{passive:true});
window.addEventListener("resize",update);
window.addEventListener("hashchange",update);
reduced.addEventListener("change",update);
new MutationObserver(update).observe(root,{attributes:true,attributeFilter:["data-gt-motion"]});
update();


// Don't insert a player above a visitor who is still scrolling to a different section.
const deck=live.querySelector(".live-stage"),stream=live.querySelector("#live-links");
{
  const canObserve=typeof IntersectionObserver==="function";
  let inView=!canObserve,delay,mounted=false,pending=false,attempt=0,retry;
  const playerStatus=document.createElement("span");
  playerStatus.id="kick-player-status";
  playerStatus.setAttribute("role","status");
  playerStatus.setAttribute("aria-label","Player da KICK");
  playerStatus.style.cssText="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap";
  deck.append(playerStatus);
  // The verified channel can play even when the separate schedule is unavailable.
  const allowed=()=>!document.hidden&&inView&&!mounted&&stream.querySelector('a[href="https://kick.com/souoth"]');
  function offer(label){
    if(!retry){
      retry=document.createElement("button");
      retry.className="btn ghost";
      retry.type="button";
      retry.style.cssText="min-height:44px;margin-top:8px";
      retry.onclick=e=>load(true,e.detail>0);
      deck.append(retry);
    }
    if(retry.textContent!==label)retry.textContent=label;
  }
  const preference="gt-kick-off";
  let stopped=false;
  try{stopped=sessionStorage.getItem(preference)==="1"}catch{}
  function remember(open){
    try{
      if(open)sessionStorage.removeItem(preference);
      else sessionStorage.setItem(preference,"1");
    }catch{}
  }
  const limited=()=>stopped||navigator.connection?.saveData||["2g","slow-2g"].includes(navigator.connection?.effectiveType);
  async function load(manual=false,pointer=false){
    if(!allowed()||pending)return;
    if(!manual&&navigator.onLine===false)return;
    if(!manual&&limited())return offer("Carregar player da KICK");
    pending=true;
    const startY=scrollY;
    let reconnected=false;
    const markOnline=()=>{reconnected=true};
    if(!manual)addEventListener("online",markOnline,{once:true});
    if(retry){
      retry.setAttribute("aria-disabled","true");
      playerStatus.textContent="Carregando o player da KICK.";
    }
    let deadline, failed=false;
    try{
      // A stalled module must not leave the player pending indefinitely.
      const module=await Promise.race([
        import("./kick-player.js?v=9"+(attempt?"&retry="+attempt:"")),
        new Promise((_,reject)=>{deadline=setTimeout(reject,8000)})
      ]);
      const box=deck.getBoundingClientRect();
      const controlFocused=retry&&document.activeElement===retry;
      if(!manual&&navigator.onLine===false)return;
      if(!allowed()||(!controlFocused&&(box.bottom<=0||box.top>=innerHeight)))return;
      if(!manual&&limited())return offer("Carregar player da KICK");
      const heading=module.mount(live,remember);
      if(stopped)remember(true);
      mounted=true;
      visibility?.disconnect();
      channels.disconnect();
      removeEventListener("scroll",schedule);
      removeEventListener("online",schedule);
      document.removeEventListener("visibilitychange",schedule);
      const target=retry?.getBoundingClientRect();
      const reveal=controlFocused||(manual&&document.activeElement===document.body&&target.bottom>0&&target.top<innerHeight);
      retry?.remove();
      if(reveal){
        heading.focus({preventScroll:true});
        if(controlFocused&&Math.abs(scrollY-startY)>1&&(target.bottom<=0||target.top>=innerHeight))return;
        if(pointer)return module.revealTouch(live);
        heading.scrollIntoView({block:"start",behavior:"instant"});
      }
    }catch{
      attempt++;
      if(!manual&&reconnected&&attempt===1){queueMicrotask(schedule);return;}
      // Se a rede caiu durante o import automático, o evento online retoma a carga.
      if(!manual&&navigator.onLine===false)return;
      if(allowed()){
        failed=true;
        offer("Tentar carregar o player novamente");
        playerStatus.textContent="O player da KICK não carregou. Você pode tentar novamente.";
      }
    }finally{
      removeEventListener("online",markOnline);
      clearTimeout(deadline);
      if(!failed)playerStatus.textContent="";
      pending=false;
      retry?.removeAttribute("aria-disabled");
    }
  }
  function schedule(){
    clearTimeout(delay);
    if(!allowed()||retry||pending)return;
    if(!canObserve||limited())offer("Carregar player da KICK");
    else delay=setTimeout(load,460);
  }
  const visibility=canObserve?new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;schedule()},{threshold:.15}):null;
  const channels=new MutationObserver(schedule);
  channels.observe(stream,{childList:true});
  document.addEventListener("visibilitychange",schedule);
  addEventListener("online",schedule);
  if(visibility){
    visibility.observe(deck);
    addEventListener("scroll",schedule,{passive:true});
  }else schedule();
}
