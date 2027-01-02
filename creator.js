(()=>{"use strict";
const $=id=>document.getElementById(id),node=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
async function within(p,ms){
  let timer;
  try{return await Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(reject,ms)})])}
  finally{clearTimeout(timer)}
}
const games=$("gt-arcade")?.closest(".creator-arcade");
if(games){
  const controls=[...games.querySelectorAll("#arcade-start,#memory-start,#memory-quick,#memory-challenge")];
  let loading=false,ready=false,pending=null,attempt=0;
  async function loadArcade(){
    if(loading||ready)return;
    loading=true;
    try{
      const {mountArcade}=await within(import("./arcade.js?v=20"+(attempt?"&retry="+attempt:"")),8000);
      mountArcade();
      ready=true;
    }catch{attempt++}finally{loading=false}
    const play=pending;
    pending=null;
    if(!play)return;
    play.button.removeAttribute("aria-busy");
    if(!ready){
      play.status.textContent="Arcade indisponível. Escolha um modo para tentar novamente.";
      return;
    }
    play.status.textContent=play.button.id==="arcade-start"?"Pronto para começar.":"Pronto. Escolha um modo para jogar.";
    if(!document.hidden&&document.activeElement===play.focus)play.button.click();
  }
  games.addEventListener("click",e=>{
    const button=e.target.closest("button");
    if(ready||!controls.includes(button))return;
    e.stopImmediatePropagation();
    const status=$(button.id==="arcade-start"?"arcade-status":"memory-status");
    if(pending){pending.button.removeAttribute("aria-busy");pending.status.textContent=pending.idle}
    pending={button,status,idle:status.textContent,focus:document.activeElement};
    button.setAttribute("aria-busy","true");
    status.textContent="Carregando Arcade…";
    loadArcade();
  },true);
  games.addEventListener("keydown",e=>{
    if(!ready&&e.repeat&&e.key==="Enter"&&controls.includes(e.target))e.preventDefault();
  },true);
  controls.forEach(button=>{button.disabled=false;});
  if("IntersectionObserver" in window){
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();loadArcade();}
    },{rootMargin:"160px"});
    observer.observe(games);
  }
}
const mq=matchMedia('(min-width:701px)');function motion(){if(!mq.matches)return;document.querySelector('[href^="styles.css?"]').insertAdjacentHTML('afterend','<link rel="stylesheet" href="desktop-motion.css?v=6">');mq.removeEventListener('change',motion)}mq.addEventListener('change',motion);motion();
function scene(){
  if(navigator.onLine===false)return addEventListener("online",scene,{once:true});
  removeEventListener("scroll",scene);
  let back=false;
  const online=()=>{back=true};
  const retry=()=>import("./creator-cut.js?v=32&retry=1").catch(()=>{});
  addEventListener("online",online,{once:true});
  import("./creator-cut.js?v=32").catch(()=>{
    if(back&&navigator.onLine!==false)retry();
    else addEventListener("online",retry,{once:true});
  }).finally(()=>removeEventListener("online",online));
}
addEventListener("scroll",scene,{once:true,passive:true});
if(location.hash==="#aovivo")scene();
const menu=$("creator-menu"),nav=$("creator-nav"),header=nav.closest(".creator-header");
menu.onclick=()=>menu.setAttribute("aria-expanded",String(nav.classList.toggle("open")));
function closeMenu(restoreFocus=false){
  if(!nav.classList.contains("open"))return;
  nav.classList.remove("open");
  menu.setAttribute("aria-expanded","false");
  if(restoreFocus)menu.focus({preventScroll:true});
}
const compactMenu=matchMedia("(max-width:1100px)");
function updateMenuLayout({matches:compact}){
  const active=document.activeElement;
  header.toggleAttribute("data-menu-compact",compact);
  if(!compact){
    closeMenu();
    if(active===menu)nav.querySelector("a[href]")?.focus({preventScroll:true});
  }else if(nav.contains(active)&&!nav.classList.contains("open")){
    menu.focus({preventScroll:true});
  }
}
const nativeMenu=header.querySelector(".creator-native-menu");
function adoptMenu(){
  if(compactMenu.matches&&(nativeMenu?.open||nativeMenu?.contains(document.activeElement)))return;
  header.setAttribute("data-menu-ready","");
}
compactMenu.addEventListener("change",event=>{updateMenuLayout(event);adoptMenu();});
nativeMenu?.addEventListener("toggle",adoptMenu);
nativeMenu?.addEventListener("focusout",()=>queueMicrotask(adoptMenu));
document.addEventListener("click",e=>{
  if(nav.contains(e.target)||menu.contains(e.target))return;
  closeMenu(nav.contains(document.activeElement));
});
document.addEventListener("focusin",e=>{
  if(!nav.contains(e.target)&&!menu.contains(e.target))closeMenu();
});
nav.addEventListener("click",e=>{
  const link=e.target.closest("a");
  if(!link||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!nav.classList.contains("open"))return;
  const target=$(link.hash.slice(1));
  const heading=target?.querySelector("h2,h3");
  closeMenu();
  if(!heading)return;
  e.preventDefault();
  if(location.hash!==link.hash)history.pushState(null,"",link.hash);
  target.scrollIntoView({behavior:"instant",block:"start"});
  if(!heading.hasAttribute("tabindex")){
    heading.tabIndex=-1;
    heading.addEventListener("blur",()=>heading.removeAttribute("tabindex"),{once:true});
  }
  heading.focus({preventScroll:true});
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape")closeMenu(nav.contains(document.activeElement));
});
// Preserve o menu nativo em uso.
updateMenuLayout(compactMenu);
adoptMenu();
const allowed={kick:["kick.com"],youtube:["youtube.com","youtu.be"],instagram:["instagram.com"],tiktok:["tiktok.com"],twitch:["twitch.tv"]};
function url(value,platform){try{const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password||u.port)return null;const hosts=platform?allowed[platform]:Object.values(allowed).flat();return hosts?.some(h=>u.hostname===h||u.hostname.endsWith("."+h))?u.href:null}catch{return null}}
function link(name,href,primary=false){const a=node("a",name+" ↗","btn "+(primary?"primary":"ghost"));a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a}
const labels={kick:"KICK",youtube:"YouTube",instagram:"Instagram",tiktok:"TikTok",twitch:"Twitch"},cats={games:"Games",fe:"Fé",lifestyle:"Lifestyle",resenha:"Resenha"};
let config={},posts=[],filter="todos",timer,clipsKnown=false,feedReady=false,configPending=true,postsPending=true;
const savedKey="gt-saved-v1",limit=node("p","Limite de 500 favoritos. Remova um para salvar outro.");
limit.role="alert";
const favorites=()=>$("creator-feed").querySelectorAll("[data-save-content]");
let saved=new Set(),savedStore,tabOnly=false;
const savedNotice="A lista fica só nesta aba. O navegador não deixou guardar os favoritos.";
function readSaved(){
  try{
    savedStore=localStorage;
    const v=JSON.parse(savedStore.getItem(savedKey)??"[]");
    if(Array.isArray(v)&&v.length<=500&&v.every(k=>typeof k==="string"))return new Set(v);
  }catch{}
  savedStore=undefined;
  return saved;
}
saved=readSaved();
window.addEventListener("storage",event=>{
  if(!savedStore||event.storageArea!==savedStore||(event.key!==savedKey&&event.key!==null))return;
  refreshSaved();
});
window.addEventListener("pageshow",event=>{
  if(event.persisted&&savedStore)refreshSaved();
});
function refreshSaved(){
  const previous=saved;
  saved=readSaved();
  if(savedStore&&previous.size===saved.size&&[...saved].every(k=>previous.has(k)))return;
  if(filter==="salvos"){repaint();return}
  syncSaved();
}
function syncSaved(){
  limit.remove();
  favorites().forEach(button=>{
    const card=button.closest("[data-content-key]");
    syncFavorite(button,saved.has(card.dataset.contentKey));
  });
}
const search=$("creator-search"),watch=$("creator-watch"),player=$("watch-player"),watchAlternative=$("watch-alternative");
function key(p){return p.url&&url(p.url)?url(p.url):String(p.date||"")+"|"+String(p.title||"")}
function ytId(value){try{const u=new URL(value),h=u.hostname.replace(/^www\./,"");let id=h==="youtu.be"?u.pathname.slice(1):h==="youtube.com"||h==="m.youtube.com"?(u.pathname==="/watch"?u.searchParams.get("v"):u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1]):null;return /^[A-Za-z0-9_-]{11}$/.test(id||"")?id:null}catch{return null}}
function youtubeStart(value){
  const {searchParams:params,hash}=new URL(value);
  // Clipes antigos usam #t.
  const time=params.get("t")??params.get("start")??new URLSearchParams(hash.slice(1)).get("t")??"";
  if(!time||time.length>18)return 0;
  const parts=/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(time);
  const seconds=/^\d+$/.test(time)?Number(time):parts?
    Number(parts[1]||0)*3600+Number(parts[2]||0)*60+Number(parts[3]||0):0;
  return Number.isSafeInteger(seconds)&&seconds>0&&seconds<=2147483647?seconds:0;
}
function watchVideo(p,id,href){const start=youtubeStart(href);$("watch-title").textContent=p.title||"Vídeo";player.replaceChildren();watchAlternative.replaceChildren(link("Abrir no YouTube","https://www.youtube.com/watch?v="+id+(start?"&t="+start+"s":"")));const frame=node("iframe");frame.src="https://www.youtube-nocookie.com/embed/"+id+"?autoplay=1&rel=0"+(start?"&start="+start:"");frame.title=p.title||"Vídeo do YouTube";frame.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";frame.allowFullscreen=true;frame.referrerPolicy="strict-origin-when-cross-origin";player.append(frame);watch.showModal();watchTitle.scrollTop=0;syncTitleFocus()}
const watchTitle=$("watch-title");
function syncTitleFocus(){
  if(!watch.open)return;
  // A tinta de acentos pode ultrapassar a caixa sem o título estar limitado.
  const limit=parseFloat(getComputedStyle(watchTitle).maxHeight);
  watchTitle.tabIndex=watchTitle.clientHeight>=Math.floor(limit)&&watchTitle.scrollHeight>watchTitle.clientHeight?0:-1;
}
if(window.ResizeObserver)new ResizeObserver(syncTitleFocus).observe(watchTitle);
let feedDirty=false;
$("watch-close").onclick=()=>watch.close();watch.addEventListener("close",()=>{
  if(watch.open)return;
  player.replaceChildren();
  watchAlternative.replaceChildren();
  if(feedDirty){feedDirty=false;repaint()}
});
search.addEventListener("input",cards);
function searchKey(text){return text.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("pt-BR").trim()}
function anchorPosts(items){
  const ids=new Set();
  for(const p of items){
    const slug=searchKey(p.title).replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60)||"post";
    const id="resenha-"+(/^\d{4}-\d\d-\d\d$/.test(p.date)?p.date+"-":"")+slug;
    p.anchor=id;
    for(let n=2;ids.has(p.anchor);n++)p.anchor=id+"-"+n;
    ids.add(p.anchor);
  }
  return items;
}
function videos(){return (Array.isArray(config.videos)?config.videos:[]).filter(v=>v&&url(v.url)&&typeof v.title==="string")}
const formatNames={youtube:["short","shorts"],instagram:["reel","reels"],kick:["clip","clips","clipe","clipes"]};
function formatWords(value){
  const href=value&&url(value);
  if(!href)return [];
  const {hostname,pathname}=new URL(href);
  if(/(^|\.)youtube\.com$/.test(hostname)&&/^\/shorts\/[\w-]{11}\/?$/.test(pathname))return formatNames.youtube;
  if(/(^|\.)instagram\.com$/.test(hostname)&&/^\/reels?\/[\w-]+\/?$/.test(pathname))return formatNames.instagram;
  if(/(^|\.)kick\.com$/.test(hostname)&&/^\/[\w-]+\/clips\/[\w-]+\/?$/.test(pathname))return formatNames.kick;
  return [];
}
function isVideo(p){return Boolean(url(p.url))}
const actionRow=()=>node("div",null,"creator-card-actions");
function cards(){if(!feedReady)return;const root=$("creator-feed");root.replaceChildren();
const term=searchKey(search.value);
const query=term.replace(/\btik\s+tok\b/g,"tiktok").replace(/\byou\s+tube\b/g,"youtube");
const terms=query?query.split(/\s+/).map(w=>w.replace(/^[¿¡“«(]+|[.,!?;:…)”»]+$/gu,"")||w):[];
const words=terms.map(w=>w==="yt"?"youtube":w==="insta"?"instagram":/^@?souoth$/.test(w)?"kick":w);
const seen=new Set();
const matches=posts.concat(videos())
  .filter(p=>{const k=key(p);if(seen.has(k))return false;seen.add(k);return true})
  .filter(p=>{
    if(!words.length)return true;
    const haystack=searchKey([p.title,p.text,p.description,cats[p.category]||"Resenha"].filter(Boolean).join(" "));
    const formats=formatWords(p.url);
    return words.every((word,i)=>haystack.includes(terms[i])||formats.includes(word)||
      (Object.hasOwn(allowed,word)&&url(p.url,word))||
      (p.category==="games"&&/^jogos?$/.test(word))||
      (/^videos?$/.test(word)&&isVideo(p)));
  });
const combined=matches.filter(p=>filter==="todos"||filter==="salvos"&&saved.has(key(p))||filter==="videos"&&isVideo(p)||(p.category||"resenha")===filter)
  .sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
const status=$("creator-results");
const count=combined.length;
const scope=filter==="videos"?"Vídeos":filter==="salvos"?"Salvos":cats[filter];
const pending=configPending?"Carregando vídeos…":postsPending?"Carregando publicações…":"";
const summary=count?" "+count+" "+(count===1?"resultado":"resultados")+(pending?" · "+pending:!clipsKnown?" · Catálogo incompleto.":""):
  pending?" "+pending:
  !clipsKnown?" Não foi possível carregar o catálogo completo.":term?" Nenhum resultado para a busca.":" Nenhum conteúdo nesta lista.";
const label=((scope?scope+":":"")+summary).trim()+(tabOnly?" "+savedNotice:"");
if(status.textContent!==label)status.textContent=label;
function showAllButton(label="Ver todos os conteúdos"){
  const all=node("button",label,"btn ghost");
  all.type="button";
  all.onclick=()=>{select("todos");filterButton("todos").focus()};
  return all;
}
if(!count&&pending)return;
if(!combined.length&&filter==="videos"&&!term){
  const e=node("div",null,"card");
  const actions=actionRow(),profile=tiktokProfile();
  const channel=videoChannel("youtube");
  e.append(node("h3",!clipsKnown?"Nenhum vídeo disponível no momento.":channel?"Mais vídeos do TH":"Ainda não há vídeos aqui."));
  if(!clipsKnown&&(profile||channel))e.append(node("p","Parte do catálogo não carregou. Veja os canais oficiais.","muted"));
  addVideoChannels(actions,channel,profile);
  actions.append(showAllButton());
  e.append(actions);
  root.append(e);return
}
if(!combined.length){
  const e=node("div",null,"card");
  const empty=!clipsKnown?"Catálogo incompleto.":term?"Nada encontrado.":filter==="salvos"?"Sua lista está vazia.":"Novos momentos a caminho.";
  e.append(node("h3",empty),node("p",!clipsKnown?(postsReady?"Tente atualizar a página.":"Tente carregar as publicações novamente."):term?"Tente outro termo ou limpe a busca.":filter==="salvos"?"Salve seus conteúdos favoritos para ver depois.":"Os conteúdos aparecem aqui assim que forem publicados.","muted"));
  if(term){
    const clear=node("button","Limpar busca","btn ghost");
    clear.type="button";
    clear.onclick=()=>{search.value="";cards();search.focus()};
    const actions=actionRow();
    let requested=false;
    if(filter==="todos"||filter==="videos"){
      if(/\b(live(stream)?s?|ao\s+vivo|transmissao|transmissoes)\b/.test(term)){
        const agenda=node("a","Agenda e canais","btn ghost");
        agenda.href="#aovivo";
        actions.append(agenda);
        requested=true;
      }
      const explicit=words.some(w=>Object.hasOwn(allowed,w));
      for(const platform of ["kick","youtube","tiktok","instagram"]){
        const matchesNetwork=explicit ? words.includes(platform) : words.some(w=>formatNames[platform]?.includes(w));
        if(!matchesNetwork&&!(words.length===1&&/^@?ugabrielteodoro$/.test(words[0])&&platform!=="kick"))continue;
        requested=true;
        const href=platform==="tiktok"?tiktokProfile():videoChannel(platform);
        if(href)actions.append(link("Ver TH "+(platform==="kick"?"na ":"no ")+labels[platform],href,true));
      }
    }
    actions.append(clear);
    if(filter!=="todos"&&matches.length)actions.append(showAllButton("Buscar em todos os conteúdos"));
    if(filter==="videos"&&!requested)addVideoChannels(actions,videoChannel("youtube"),tiktokProfile());
    e.append(actions);
  }else if(clipsKnown&&filter==="salvos"){
    const actions=actionRow();
    actions.append(showAllButton());
    e.append(actions);
  }
  root.append(e);return
}
combined.forEach((p,index)=>{const e=node("article",null,"card creator-content-card"),href=url(p.url),id=href&&ytId(href),k=key(p);
e.dataset.contentKey=k;
if(id){const cover=node("button",null,"creator-video-cover video-thumb");cover.type="button";cover.setAttribute("aria-label","Assistir "+p.title);const provider=node("span","YouTube · player externo","video-provider");provider.setAttribute("aria-hidden","true");cover.append(node("span","▶","play-overlay"),provider);cover.onclick=()=>watchVideo(p,id,href);e.append(cover)}
else if(href)e.append(node("div","▶","creator-video-cover"));
const cardTitle=node("h3",p.title||"Publicação");cardTitle.id="creator-card-title-"+index;
e.append(node("p",cats[p.category]||"Resenha","creator-kicker"),cardTitle,node("p",excerpt(p.description||p.text),"muted"));
const actions=actionRow();
if(id){const play=node("button","Assistir","btn primary");play.type="button";play.onclick=()=>watchVideo(p,id,href);actions.append(play)}else if(href)actions.append(link("Assistir",href));else{const l=node("a","Ler na Resenha ↗","btn ghost");l.href=p.anchor?"#"+p.anchor:"#resenha";actions.append(l)}
actions.firstElementChild.setAttribute("aria-describedby",cardTitle.id);
const favorite=node("button",null,"btn ghost");
favorite.type="button";
favorite.dataset.saveContent="";
favorite.setAttribute("aria-label","Salvar: "+p.title);
syncFavorite(favorite,saved.has(k));
favorite.onclick=()=>{
  limit.remove();
  // Outra aba pode ter mudado o favorito.
  const remove=favorite.getAttribute("aria-pressed")==="true";
  if(savedStore)saved=readSaved();
  if(remove)saved.delete(k);
  else if(saved.has(k)||saved.size<500)saved.add(k);
  else {syncSaved();return e.append(limit)}
  const storage=savedStore;
  try{storage?.setItem(savedKey,JSON.stringify([...saved]))}catch{savedStore=undefined;}
  if(!savedStore&&!tabOnly){
    tabOnly=true;
    if(filter!=="salvos")status.textContent+=" "+savedNotice;
  }
  if(filter!=="salvos"){syncSaved();return;}
  const hadFocus=document.activeElement===favorite;
  const position=Array.from(favorites()).indexOf(favorite);
  cards();
  if(hadFocus){
    const remaining=favorites();
    const next=remaining[Math.min(position,remaining.length-1)]||filterButton("salvos");
    next?.focus();
  }
};actions.append(favorite);e.append(actions);root.append(e)})}
function syncFavorite(button,active){
  button.textContent=active?(savedStore?"★ Salvo":"★ Salvo nesta aba"):"☆ Salvar";
  button.setAttribute("aria-pressed",String(active));
}
const filterButton=id=>document.querySelector('[data-filter="'+id+'"]');
const lib=$("conteudo"),ui=$("clips-ui"),browse=node("button","Buscar e filtrar","btn ghost");
browse.type="button";
browse.hidden=true;
ui.before(browse);
function compact(on){
  lib.classList.toggle("direct",on);
  browse.hidden=!on;
  const feed=$("creator-feed");
  if(on)ui.before(feed);else if(feed.nextElementSibling===ui)ui.after(feed);
}
browse.onclick=()=>search.focus();
search.onfocus=()=>{if(!browse.hidden){compact(false);keepSelection(search,false)}};
// O WebKit pode focar a âncora inicial depois da primeira letra.
if(location.hash==="#conteudo"){
  let ate=0;
  search.oninput=()=>ate=performance.now()+1200;
  lib.onfocus=e=>{
    if(e.relatedTarget===search&&performance.now()<ate&&location.hash==="#conteudo")search.focus({preventScroll:true});
    ate=0;
  };
  for(const t of ["pointerdown","keydown","hashchange"])addEventListener(t,()=>ate=0);
}
function select(category){compact(false);filter=category;document.querySelectorAll("[data-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.filter===category)));cards()}
document.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>select(b.dataset.filter));document.querySelectorAll("[data-category-link]").forEach(link=>{
  link.onclick=event=>{
    if(event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    if(location.hash!==link.hash)history.pushState(null,"",link.hash);
    event.preventDefault();
    search.value="";
    select(link.dataset.categoryLink);
    if(link.dataset.categoryLink==="videos"&&link.closest(".hero-actions,.pontos"))compact(true);
    lib.scrollIntoView({behavior:"instant"});
    lib.querySelector("h2").focus({preventScroll:true});
  };
});
function isResenhaPostLink(){return location.hash.startsWith("#resenha-")}
function linkedResenhaPost(root){
  const target=isResenhaPostLink()&&$(location.hash.slice(1));
  return target&&root.contains(target)?target:null;
}
function resenhaBookmarkTarget(root){
  const linked=linkedResenhaPost(root);
  let notice=$("creator-missing-post");
  if(linked||!isResenhaPostLink()){
    notice?.remove();
    return linked;
  }
  if(!notice){
    notice=node("h3","Essa publicação não está mais neste endereço.");
    notice.id="creator-missing-post";
    notice.tabIndex=-1;
    root.prepend(notice);
  }
  return notice;
}
function focusResenhaTarget(target){
  target.scrollIntoView({behavior:"instant",block:"start"});
  target.focus({preventScroll:true});
}
function excerpt(value){const text=String(value||"").trim();return text.length<=240?text:text.slice(0,240).replace(/\s+\S*$/,"")+"…"}
function dateOf(value){
  const time=node("time",/^\d{4}-\d\d-\d\d$/.test(value)?new Date(value+"T12:00").toLocaleDateString("pt-BR",{dateStyle:"long"}):String(value||""));
  if(value)time.dateTime=value;
  return time;
}
function renderPosts(jump=true){
  const root=$("creator-posts");
  root.replaceChildren();
  if(!posts.length)root.append(node("p","Nenhuma publicação disponível no momento.","muted"));
  posts.forEach(p=>{
    const e=node("article",null,"post"),heading=node("h3",p.title);
    heading.id=p.anchor;heading.tabIndex=-1;
    e.append(dateOf(p.date),node("p",cats[p.category]||"Resenha","creator-kicker"),heading,node("p",p.text));
    const href=url(p.url);
    if(href)e.append(link("Assistir vídeo",href));
    root.append(e);
  });
  const target=resenhaBookmarkTarget(root);
  if(jump&&target&&canFinishPostJump())focusResenhaTarget(target);
}
// Rejeitar 31/04 antes do fuso, como em jarvis-chat.js.
function agendaTimestamp(raw){
  if(typeof raw!=="string"||raw.startsWith("0000-")||
    !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?(?:[Zz]|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(raw))return NaN;
  const day=raw.slice(0,10),civil=new Date(day+"T00:00:00Z");
  if(!Number.isFinite(+civil)||civil.toISOString().slice(0,10)!==day)return NaN;
  return Date.parse(raw.toUpperCase());
}
function schedule(){
  clearTimeout(timer);
  const next=config.nextLive;
  const raw=next?.date;
  const date=new Date(agendaTimestamp(raw));
  const status=$("live-status"), countdown=$("live-countdown"), cal=$("live-calendar"), feedback=$("calendar-feedback");
  cal.removeAttribute("aria-busy");
  feedback.hidden=true;
  if(!date||!Number.isFinite(+date)){
    status.textContent="Agenda a definir";
    status.dataset.livePhase="unknown";
    $("next-live").textContent="A definir";
    countdown.textContent="A agenda será atualizada quando houver uma transmissão confirmada.";
    cal.hidden=true;
    return;
  }
  const title=typeof next.title==="string"&&next.title.trim()?next.title.trim():"Próxima transmissão";
  const fmt=timeZone=>date.toLocaleString("pt-BR",{dateStyle:"medium",timeStyle:"short",timeZone});
  const br=fmt("America/Sao_Paulo"),local=fmt(),time=node("time",br+" (Brasília)");
  time.dateTime=date.toISOString();
  $("next-live").replaceChildren(time);
  if(local!==br)$("next-live").append(node("br"),node("small","Seu horário: "+local));
  $("live-title").textContent=title;
  function refresh(){
    clearTimeout(timer);
    const remaining=+date-Date.now();
    if(remaining<=0){
      const restoreFocus=document.activeElement===cal;
      // Se a pessoa já rolou para outra seção, não volte à agenda.
      const rect=restoreFocus&&cal.getBoundingClientRect();
      const preventScroll=restoreFocus&&(rect.bottom<=0||rect.top>=innerHeight);
      status.textContent="Horário previsto passou";
      status.dataset.livePhase="expired";
      countdown.textContent="Este site não confirma se a transmissão começou. Confira o canal oficial.";
      cal.hidden=true;
      feedback.hidden=true;
      if(restoreFocus){
        const channel=$("live-links").querySelector("a");
        if(channel)channel.focus({preventScroll});
        else{
          const heading=$("next-live");
          heading.tabIndex=-1;
          heading.addEventListener("blur",()=>heading.removeAttribute("tabindex"),{once:true});
          heading.focus({preventScroll});
        }
      }
      return;
    }
    if(status.dataset.livePhase!=="scheduled"){
      status.textContent="Próxima live agendada";
      status.dataset.livePhase="scheduled";
    }
    cal.hidden=false;
    const minute=60000,mins=Math.ceil(remaining/minute);
    const days=Math.floor(mins/1440),hours=Math.floor(mins%1440/60);
    countdown.textContent=remaining<minute?"Falta menos de 1 minuto.":
      (days?days+"d ":"")+(hours?hours+"h ":"")+mins%60+"min";
    // Sincronizar com o minuto da agenda.
    const delay=remaining<minute?remaining:remaining===minute?1:(remaining%minute||minute)+1;
    timer=setTimeout(refresh,delay);
  }
  let attempt=0, pending=false;
  async function exportCalendar(){
    if(pending)return;
    if(+date<=Date.now()){refresh();return;}
    pending=true;
    feedback.hidden=true;
    cal.setAttribute("aria-busy","true");
    try{
      const {downloadCalendar}=await within(import("./calendar-export.js?v=1"+(attempt?"&retry="+attempt:"")),8000);
      if(cal.onclick!==exportCalendar)return;
      if(+date<=Date.now()){refresh();return;}
      downloadCalendar(date,title);
    }catch{
      attempt++;
      if(cal.onclick===exportCalendar&&+date>Date.now()){
        feedback.textContent="Não deu para baixar o calendário. Tente novamente.";
        feedback.hidden=false;
      }
    }finally{
      pending=false;
      if(cal.onclick===exportCalendar)cal.removeAttribute("aria-busy");
    }
  }
  cal.onclick=exportCalendar;
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh();});
  addEventListener("pageshow",e=>{if(e.persisted)refresh()});
  refresh();
}
function channels(available){
  const broadcast=$("live-links");
  if(!available){
    const status=$("live-status");
    status.textContent="Agenda indisponível";
    status.dataset.livePhase="unavailable";
    $("next-live").textContent="Tente mais tarde";
    $("live-countdown").textContent="Não foi possível consultar a agenda agora.";
    return;
  }
  const liveLinks=[], previous=Array.from(broadcast.children);
  const liveOrder=["kick","youtube","tiktok","twitch"];
  Object.entries(config.channels||{}).forEach(([k,v])=>{
    const href=url(v,k);
    if(!href||!Object.hasOwn(labels,k))return;
    for(const id of ["creator-social","community-links"]){
      const root=$(id);
      const existing=Array.from(root.children).find(a=>a.dataset.creatorChannel===k);
      if(existing){existing.href=href;continue}
      const shortcut=link(labels[k],href);
      shortcut.dataset.creatorChannel=k;
      root.append(shortcut);
    }
    if(liveOrder.includes(k)){
      const name=k==="kick"?"Assistir na KICK":k==="tiktok"?"Lives no TikTok":"Abrir "+labels[k];
      const channel=previous.find(a=>a.dataset.liveChannel===k)||link(name,href,true);
      if(channel.getAttribute("href")!==href)channel.href=href;
      if(channel.textContent!==name+" ↗")channel.textContent=name+" ↗";
      channel.dataset.liveChannel=k;
      channel.tabIndex=0;
      liveLinks.push(channel);
    }
  });
  liveLinks.sort((a,b)=>liveOrder.indexOf(a.dataset.liveChannel)-liveOrder.indexOf(b.dataset.liveChannel));
    if(liveLinks.length&&liveLinks.length===previous.length&&liveLinks.every((a,i)=>a===previous[i])){
    schedule();
    return;
  }
  const focused=document.activeElement;
  const focusWasInside=broadcast.contains(focused);
  const nextFocus=focusWasInside&&(liveLinks.find(a=>a.dataset.liveChannel===focused.dataset.liveChannel)||liveLinks[0]||$("next-live"));
  broadcast.replaceChildren(...(liveLinks.length?liveLinks:[node("p","Nenhum canal de transmissão publicado.","muted")]));
  if(nextFocus){
    if(nextFocus===$("next-live"))nextFocus.tabIndex=-1;
    nextFocus.focus({preventScroll:true});
  }
  schedule();
}
async function share(status,trigger,signal){
  const href=location.origin+location.pathname;
  status.textContent="";
  if(navigator.share){
    try{await navigator.share({title:"TH | Universo GT",url:href});return}
    catch(e){if(e.name==="AbortError")return}
  }
  if(!signal.aborted&&trigger&&location.hash&&document.activeElement===trigger)keepSelection(trigger);
  try{
    await navigator.clipboard.writeText(href);
    status.textContent="Link do site copiado.";
  }catch{
    const label=node("label","Não deu para compartilhar. Copie o link:"),box=node("input",null,"search-field");
    box.readOnly=true;
    box.value=href;
    box.onfocus=()=>{box.select();if(!restoringShare)keepSelection(box)};
    box.onclick=()=>box.select();
    label.append(box);
    status.append(label);
  }
}
let sharing=false;
// No WebKit o salto pode terminar depois.
let restoringShare=false;
function keepSelection(box,recover=true){
  let recoveries=0;
  const until=performance.now()+1800;
  const guard=new AbortController();
  function ensureVisible(){
    if(guard.signal.aborted||document.activeElement!==box||!box.isConnected)return;
    const r=box.getBoundingClientRect();
    if(r.top<0||r.bottom>innerHeight)box.scrollIntoView({block:"center",behavior:"instant"});
  }
  const observer=window.IntersectionObserver?new IntersectionObserver(([entry])=>{
    if(!guard.signal.aborted&&entry.intersectionRatio<.98&&document.activeElement===box)
      box.scrollIntoView({block:"center",behavior:"instant"});
  },{threshold:.98}):null;
  // Uma cena acima pode crescer sem rolagem ou notificação de interseção.
  const resize=window.ResizeObserver?new ResizeObserver(ensureVisible):null;
  const stop=()=>{observer?.disconnect();resize?.disconnect();guard.abort()};
  const options={signal:guard.signal,passive:true};
  for(const event of ["wheel","touchstart","pointerdown","keydown","resize","hashchange"])
    addEventListener(event,stop,options);
  // O salto nativo pode ocorrer depois da medição do observador.
  if(location.hash)addEventListener("scroll",()=>{
    if(document.activeElement!==box||performance.now()>until)return;
    const r=box.getBoundingClientRect();
    if(r.top>=innerHeight||r.bottom<=0)box.scrollIntoView({block:"center",behavior:"instant"});
  },options);
  box.addEventListener("blur",e=>{
    if(!recover||e.relatedTarget||!location.hash||recoveries>=2||performance.now()>until)return stop();
    // Um quadro pesado pode atrasar o foco até depois da próxima tecla.
    queueMicrotask(()=>{
      if(!guard.signal.aborted&&document.hasFocus()&&document.activeElement===document.body&&box.isConnected){
        recoveries++;
        restoringShare=true;
        try{box.focus({preventScroll:true})}finally{restoringShare=false}
        if(document.activeElement===box)box.scrollIntoView({block:"center",behavior:"instant"});
      }
    });
  },options);
  observer?.observe(box);
  const hero=document.querySelector(".creator-hero");
  if(hero)resize?.observe(hero);
  resize?.observe(document.body);
  // A folha do quarto pode levar até oito segundos. Um gesto ainda cancela de imediato.
  setTimeout(stop,box.readOnly?10000:5000);
}
for(const id of ["creator-share","community-share"]){
  $(id).disabled=false;
  $(id).onfocus=()=>{if(!restoringShare&&location.hash&&$(id).matches(":focus-visible"))keepSelection($(id))};
  $(id).onclick=async event=>{
    if(sharing)return;
    sharing=true;
    const guard=new AbortController();
    const stop=()=>guard.abort();
    for(const type of ["wheel","touchstart","pointerdown","keydown","hashchange"])
      addEventListener(type,stop,{signal:guard.signal,passive:true});
    try{
      const status=$(id+"-status");
      await share(status,event.detail===0?event.currentTarget:null,guard.signal);
      if(!guard.signal.aborted && status.textContent && document.activeElement===$(id))
        status.scrollIntoView({block:"nearest",behavior:"instant"});
    }finally{stop();sharing=false;}
  };
}
function addVideoChannels(actions,channel,profile){
  if(channel)actions.append(link("Ver canal TH no YouTube",channel,true));
  if(profile)actions.append(link("Abrir perfil no TikTok",profile,true));
}
function videoChannel(platform){
  return url(configLoaded?config.channels?.[platform]:
    document.querySelector("#creator-social [data-creator-channel="+platform+"]")?.href,platform);
}
function tiktokProfile(){
  const href=videoChannel("tiktok");
  return href&&/^https:\/\/(?:www\.)?tiktok\.com\/@[\w.]+\/?$/.test(href)?href:null;
}
function noClipOptions(){
  if(!clipsKnown||videos().length||posts.some(isVideo))return null;
  return {profile:tiktokProfile()};
}
const guide=$("creator-guide"),guideStatus=$("creator-guide-status");
let guideFailures=0;
if(typeof HTMLDialogElement!=="undefined"&&HTMLDialogElement.prototype.showModal){
  guide.setAttribute("aria-haspopup","dialog");
  guide.onclick=async e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    guide.focus({preventScroll:true});
    if(guide.hasAttribute("aria-busy"))return;
    guide.setAttribute("aria-busy","true");
    guideStatus.textContent="Carregando roteiro…";
    let cancel;
    const abandoned=new Promise(resolve=>{cancel=()=>resolve(null)});
    const listeners=new AbortController(),options={signal:listeners.signal};
    const startURL=location.href;
    const active=()=>!document.hidden&&document.activeElement===guide&&location.href===startURL;
    guide.addEventListener("blur",cancel,options);
    guide.addEventListener("keydown",e=>{if(e.key==="Escape")cancel()},options);
    window.addEventListener("hashchange",()=>{if(!active())cancel()},options);
    document.addEventListener("visibilitychange",()=>{if(document.hidden)cancel()},options);
    try{
      const path="./creator-guide.js?v=6"+(guideFailures?"&retry="+guideFailures:"");
      const module=await within(Promise.race([import(path),abandoned]),6000);
      if(!module)return;
      if(active())module.open(guide,noClipOptions,category=>{search.value="";select(category)});
    }catch{
      guideFailures++;
      if(active()){
        const map=$("creator-map-title");
        location.hash=guide.hash;
        map.scrollIntoView({behavior:"instant",block:"start"});
        map.focus({preventScroll:true});
      }
    }finally{
      listeners.abort();
      guide.removeAttribute("aria-busy");
      guideStatus.textContent="";
    }
  };
}
async function fetchJSON(path){
  const controller=new AbortController();
  const deadline=setTimeout(()=>controller.abort(),10000);
  try{
    const response=await fetch(path,{cache:"no-cache",signal:controller.signal});
    if(!response.ok)throw Error();
    return await response.json();
  }finally{clearTimeout(deadline)}
}
const postRoot=$("creator-posts");
let postsReady=false,configKnown=false,configLoaded=false,postRetry;
// Não mova quem já saiu do atalho do artigo.
const pendingPostJump=new AbortController();
let leftPostHash;
function cancelPostJumpOnScroll(event){
  if(!isResenhaPostLink()||event.defaultPrevented||event.target?.closest?.("dialog"))return;
  if(event.type==="wheel"&&(event.ctrlKey||!event.deltaY))return;
  if(event.type==="keydown"&&(!["PageUp","PageDown","Home","End","ArrowUp","ArrowDown"," "].includes(event.key)||
    event.target?.closest?.("input,textarea,select,button,[contenteditable]")))return;
  leftPostHash=location.hash;
}
for(const type of ["wheel","touchmove","keydown"]){
  window.addEventListener(type,cancelPostJumpOnScroll,{passive:true,signal:pendingPostJump.signal});
}
function canFinishPostJump(){return leftPostHash!==location.hash&&document.activeElement===document.body;}

window.addEventListener("hashchange",()=>{
  if(!postsReady)return;
  const target=resenhaBookmarkTarget(postRoot);
  if(target?.id==="creator-missing-post"&&document.activeElement===document.body)focusResenhaTarget(target);
});
async function loadConfig(reset){
  const value=await fetchJSON("creator.json");
  if(!value||typeof value!=="object"||Array.isArray(value))throw Error();
  config=value;
  configLoaded=true;
  configKnown=Array.isArray(config.videos);
  reset?.();
  channels(true);
}
$("live-status").textContent="Consultando agenda…";
$("live-status").dataset.livePhase="loading";
$("next-live").textContent="Verificando horário";
$("live-countdown").textContent="";
async function enableConfigRetry(){
  let reconnect,back=false;
  addEventListener("online",()=>{back=true;reconnect?.()},{once:true});
  for(const retry of ["","&retry=1"]){
    try{
      const m=await within(import("./live-config-retry.js?v=8"+retry),4000);
      reconnect=m.setup(loadConfig,repaint);
      if(back)reconnect();
      return;
    }catch{}
  }
  const buttons=["live-links","creator-results"].map(id=>{
    const b=node("button","Recarregar para tentar novamente","btn ghost");
    b.type="button";
    b.onclick=()=>location.reload();
    $(id).after(b);
    return b;
  });
  reconnect=async()=>{
    try{await loadConfig()}catch{return}
    repaint();
    const i=buttons.indexOf(document.activeElement);
    buttons.forEach(b=>b.remove());
    if(i>=0)(i?search:$("live-links").querySelector("a")||$("creator-search")).focus();
  };
  if(back)reconnect();
}
loadConfig().catch(()=>{channels(false);enableConfigRetry()}).finally(()=>{configPending=false;repaint()});
function repaint(){
  if(watch.open){feedDirty=true;return}
  clipsKnown=configKnown&&postsReady;
  feedReady=true;
  const feed=$("creator-feed"),active=document.activeElement;
  const insideFeed=feed.contains(active);
  const card=insideFeed&&active.closest("[data-content-key]");
  const controls="a,button";
  const controlIndex=card?Array.from(card.querySelectorAll(controls)).indexOf(active):-1;
  const savedPosition=filter==="salvos"&&card?Array.from(feed.children).indexOf(card):-1;
  cards();
  if(insideFeed){
    const updated=controlIndex<0?null:Array.from(feed.children).find(e=>e.dataset.contentKey===card.dataset.contentKey);
    let control=updated?.querySelectorAll(controls)[controlIndex];
    // Fora dos cartões, preserve somente a mesma ação do estado vazio.
    if(!card)control=Array.from(feed.querySelectorAll(controls)).find(el=>
      !el.closest("[data-content-key]")&&el.tagName===active.tagName&&
      el.textContent===active.textContent&&el.href===active.href);
    if(!control&&savedPosition>=0){
      const remaining=favorites();
      control=remaining[Math.min(savedPosition,remaining.length-1)]||filterButton("salvos");
    }
    (control||search).focus({preventScroll:true});
  }
}
function loadCreatorPosts(){
  return fetchJSON("posts.json").then(value=>{
    if(!Array.isArray(value))throw Error();
    posts=anchorPosts(value.filter(v=>v&&typeof v.title==="string"));
    postsReady=true;
  });
}
function refreshCreatorPosts(){
  if(postsReady){renderPosts();return}
  postRoot.replaceChildren(node("p","Publicações temporariamente indisponíveis.","muted"));
  if(postRetry)return;
  postRetry=node("button","Tentar carregar a Resenha novamente","btn ghost");
  postRetry.type="button";
  postRoot.after(postRetry);
  const searchPostRetry=node("button","Tentar carregar publicações novamente","btn ghost");
  searchPostRetry.type="button";
  $("creator-results").after(searchPostRetry);
  const controls=[postRetry,searchPostRetry];
  if(isResenhaPostLink()&&canFinishPostJump()){
    postRetry.scrollIntoView({behavior:"instant",block:"center"});
    postRetry.focus({preventScroll:true});
    keepSelection(postRetry,false);
  }
  async function retryPosts(event){
    const automatic=event.type==="online";
    if(postRetry.getAttribute("aria-disabled")==="true")return;
    if(!automatic&&event.detail===0&&location.hash&&document.activeElement===event.currentTarget)keepSelection(event.currentTarget);
    controls.forEach(button=>button.setAttribute("aria-disabled","true"));
    postRoot.replaceChildren(node("p","Carregando publicações…","muted"));
    try{
      await loadCreatorPosts();
      const rect=postRetry.getBoundingClientRect();
      repaint();
      removeEventListener("online",retryPosts);
      renderPosts(!automatic);
      if(document.activeElement===postRetry){
        const bookmark=resenhaBookmarkTarget(postRoot);
        if(bookmark&&(!automatic||rect.bottom>0&&rect.top<innerHeight))focusResenhaTarget(bookmark);
        else{
          const target=bookmark||postRoot.querySelector("h3")||postRoot;
          target.tabIndex=-1;
          target.focus({preventScroll:true});
        }
      }
      if(document.activeElement===searchPostRetry)search.focus({preventScroll:true});
      controls.forEach(button=>button.remove());
    }catch{
      refreshCreatorPosts();
      controls.forEach(button=>button.removeAttribute("aria-disabled"));
    }
  }
  controls.forEach(button=>button.onclick=retryPosts);
  addEventListener("online",retryPosts,{once:true});
}
ui.hidden=false;
loadCreatorPosts().catch(()=>{}).finally(()=>{
  postsPending=false;
  pendingPostJump.abort();
  refreshCreatorPosts();
  repaint();
});
})();