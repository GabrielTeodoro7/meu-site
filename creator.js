(()=>{"use strict";
const $=id=>document.getElementById(id),node=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const menu=$("creator-menu"),nav=$("creator-nav");
menu.onclick=()=>menu.setAttribute("aria-expanded",String(nav.classList.toggle("open")));
nav.addEventListener("click",e=>{if(e.target.closest("a")){nav.classList.remove("open");menu.setAttribute("aria-expanded","false")}});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){nav.classList.remove("open");menu.setAttribute("aria-expanded","false")}});
const stage=$("creator-stage"),reduced=matchMedia("(prefers-reduced-motion: reduce)");
function move(e){if(reduced.matches||document.documentElement.dataset.gtMotion==="off")return;const rect=stage.getBoundingClientRect();stage.style.setProperty("--rx",((e.clientX-rect.left)/rect.width-.5)*38+"deg");stage.style.setProperty("--ry",((e.clientY-rect.top)/rect.height-.5)*-30+"deg")}
stage.addEventListener("pointermove",move);stage.addEventListener("pointerleave",()=>{stage.style.setProperty("--rx","0deg");stage.style.setProperty("--ry","0deg")});
const allowed={kick:["kick.com"],youtube:["youtube.com","youtu.be"],instagram:["instagram.com"],tiktok:["tiktok.com"],twitch:["twitch.tv"]};
function url(value,platform){try{const u=new URL(value);if(u.protocol!=="https:"||u.username||u.password||u.port)return null;const hosts=platform?allowed[platform]:Object.values(allowed).flat();return hosts?.some(h=>u.hostname===h||u.hostname.endsWith("."+h))?u.href:null}catch{return null}}
function link(name,href,primary=false){const a=node("a",name+" ↗","btn "+(primary?"primary":"ghost"));a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a}
const labels={kick:"Kick",youtube:"YouTube",instagram:"Instagram",tiktok:"TikTok",twitch:"Twitch"},cats={games:"Games",fe:"Fé",lifestyle:"Lifestyle",resenha:"Resenha"};
let config={},posts=[],autoVideos=[],filter="todos",timer;
let saved=new Set();try{const value=JSON.parse(localStorage.getItem("gt-saved-v1")||"[]");if(Array.isArray(value))saved=new Set(value.filter(v=>typeof v==="string").slice(0,500));}catch{}
const search=$("creator-search"),watch=$("creator-watch"),player=$("watch-player");
function key(p){return p.url&&url(p.url)?url(p.url):String(p.date||"")+"|"+String(p.title||"")}
function ytId(value){try{const u=new URL(value),h=u.hostname.replace(/^www\./,"");let id=h==="youtu.be"?u.pathname.slice(1):h==="youtube.com"||h==="m.youtube.com"?(u.pathname==="/watch"?u.searchParams.get("v"):u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1]):null;return /^[A-Za-z0-9_-]{11}$/.test(id||"")?id:null}catch{return null}}
function watchVideo(p,id){$("watch-title").textContent=p.title||"Vídeo";player.replaceChildren();const frame=node("iframe");frame.src="https://www.youtube-nocookie.com/embed/"+id+"?autoplay=1&rel=0";frame.title=p.title||"Vídeo do YouTube";frame.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";frame.allowFullscreen=true;frame.referrerPolicy="strict-origin-when-cross-origin";player.append(frame);watch.showModal()}
$("watch-close").onclick=()=>watch.close();watch.addEventListener("close",()=>player.replaceChildren());
search.addEventListener("input",cards);
function searchKey(text){return text.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("pt-BR").trim()}
function cards(){const root=$("creator-feed");root.replaceChildren();
const videos=[...(Array.isArray(config.videos)?config.videos:[]),...autoVideos].filter(v=>v&&url(v.url)&&typeof v.title==="string");
const term=searchKey(search.value);
const seen=new Set();const combined=[...posts.map(p=>({...p,kind:"post"})),...videos.map(v=>({...v,kind:"video"}))].filter(p=>{const k=key(p);if(seen.has(k))return false;seen.add(k);return true}).filter(p=>(filter==="todos"||filter==="salvos"&&saved.has(key(p))||(p.category||"resenha")===filter)&&(!term||searchKey([p.title,p.text,p.description,cats[p.category]].filter(Boolean).join(" ")).includes(term))).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
$("creator-results").textContent=combined.length+" "+(combined.length===1?"conteúdo":"conteúdos");
if(!combined.length){const e=node("div",null,"card");e.append(node("h3",filter==="salvos"?"Sua lista está vazia.":term?"Nada encontrado.":"Novos momentos a caminho."),node("p",filter==="salvos"?"Salve seus conteúdos favoritos para assistir depois.":term?"Tente buscar por outro termo.":"Os conteúdos aparecem aqui assim que forem publicados.","muted"));root.append(e);return}
combined.forEach(p=>{const e=node("article",null,"card creator-content-card"),href=url(p.url),id=href&&ytId(href),k=key(p);
if(id){const cover=node("button",null,"creator-video-cover video-thumb");cover.type="button";cover.setAttribute("aria-label","Assistir "+p.title);const provider=node("span","YouTube · player externo","video-provider");provider.setAttribute("aria-hidden","true");cover.append(node("span","▶","play-overlay"),provider);cover.onclick=()=>watchVideo(p,id);e.append(cover)}
else if(href)e.append(node("div","▶","creator-video-cover"));
e.append(node("p",cats[p.category]||"Resenha","creator-kicker"),node("h3",p.title||"Publicação"),node("p",String(p.description||p.text||"").slice(0,240),"muted"));
const actions=node("div",null,"creator-card-actions");
if(id){const play=node("button","Assistir","btn primary");play.type="button";play.onclick=()=>watchVideo(p,id);actions.append(play)}else if(href)actions.append(link("Assistir",href));else{const l=node("a","Ler na Resenha ↗","btn ghost");l.href="#resenha";actions.append(l)}
const favorite=node("button",null,"btn ghost");
favorite.type="button";
favorite.dataset.saveContent="";
favorite.setAttribute("aria-label","Salvar: "+p.title);
function syncFavorite(){const active=saved.has(k);favorite.textContent=active?"★ Salvo":"☆ Salvar";favorite.setAttribute("aria-pressed",String(active));}
syncFavorite();
favorite.onclick=()=>{
  if(saved.has(k))saved.delete(k);
  else if(saved.size<500)saved.add(k);
  else return;
  try{localStorage.setItem("gt-saved-v1",JSON.stringify([...saved]))}catch{}
  if(filter!=="salvos"){syncFavorite();return;}
  const hadFocus=document.activeElement===favorite;
  const position=Array.from(root.querySelectorAll("[data-save-content]")).indexOf(favorite);
  cards();
  if(hadFocus){
    const remaining=root.querySelectorAll("[data-save-content]");
    const next=remaining[Math.min(position,remaining.length-1)]||document.querySelector('[data-filter="salvos"]');
    next?.focus();
  }
};actions.append(favorite);e.append(actions);root.append(e)})}
function select(category){filter=category;document.querySelectorAll("[data-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.filter===category)));cards()}
document.querySelectorAll("[data-filter]").forEach(b=>b.onclick=()=>select(b.dataset.filter));document.querySelectorAll("[data-category-link]").forEach(b=>b.onclick=()=>select(b.dataset.categoryLink));
function renderPosts(){const root=$("creator-posts");root.replaceChildren();if(!posts.length)root.append(node("p","Nenhuma publicação disponível no momento.","muted"));posts.forEach(p=>{const e=node("article",null,"post");e.append(node("time",String(p.date||"")),node("p",cats[p.category]||"Resenha","creator-kicker"),node("h3",p.title),node("p",p.text));const href=url(p.url);if(href)e.append(link("Assistir vídeo",href));root.append(e)})}
function schedule(){
  clearTimeout(timer);
  const next=config.nextLive;
  const raw=next?.date;
  if(typeof raw!=="string"||!/(?:Z|[+-]\d{2}:\d{2})$/i.test(raw))return;
  const date=new Date(raw);
  if(!Number.isFinite(+date))return;
  const status=$("live-status"), countdown=$("live-countdown"), cal=$("live-calendar");
  const title=typeof next.title==="string"&&next.title.trim()?next.title.trim():"Próxima transmissão";
  const time=node("time",date.toLocaleString("pt-BR",{dateStyle:"medium",timeStyle:"short"}));
  time.dateTime=date.toISOString();
  $("next-live").replaceChildren(time);
  $("live-title").textContent=title;
  function refresh(){
    clearTimeout(timer);
    const remaining=+date-Date.now();
    if(remaining<=0){
      status.textContent="Horário previsto passou";
      status.dataset.livePhase="expired";
      countdown.textContent="Este site não confirma se a transmissão começou. Confira o canal oficial.";
      cal.hidden=true;
      return;
    }
    status.textContent="Próxima live agendada";
    status.dataset.livePhase="scheduled";
    cal.hidden=false;
    const mins=Math.ceil(remaining/60000);
    countdown.textContent=remaining<60000?"Falta menos de 1 minuto.":Math.floor(mins/1440)+"d "+Math.floor(mins%1440/60)+"h "+mins%60+"min • horário local";
    timer=setTimeout(refresh,Math.min(remaining,30000));
  }
  cal.onclick=()=>{
    if(+date<=Date.now()){refresh();return;}
    const fmt=d=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"");
    const text=title.replace(/[\r\n,;\\]/g," ");
    const ics=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Universo GT//Agenda//PT","BEGIN:VEVENT","UID:"+date.getTime()+"@universogt","DTSTAMP:"+fmt(new Date()),"DTSTART:"+fmt(date),"SUMMARY:"+text,"END:VEVENT","END:VCALENDAR",""].join("\r\n");
    const object=URL.createObjectURL(new Blob([ics],{type:"text/calendar"}));
    const link=node("a");
    link.href=object;
    link.download="universo-gt-live.ics";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(object),1000);
  };
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh();});
  refresh();
}
function channels(){
  const broadcast=$("live-links");
  Object.entries(config.channels||{}).forEach(([k,v])=>{
    const href=url(v,k);
    if(!href||!labels[k])return;
    $("creator-social").append(link(labels[k],href));
    $("community-links").append(link(labels[k],href));
    if(["tiktok","kick","twitch","youtube"].includes(k))
      broadcast.append(link(k==="tiktok"?"Lives no TikTok":"Abrir "+labels[k],href,true));
  });
  if(!broadcast.childElementCount)
    broadcast.append(node("p","Nenhum canal de transmissão publicado.","muted"));
  schedule();
}
async function share(){const href=location.origin+location.pathname;try{if(navigator.share){await navigator.share({title:"Universo GT",url:href});return}await navigator.clipboard.writeText(href);$("gt-intro-status").textContent="Link copiado!"}catch(e){if(e.name!=="AbortError")$("gt-intro-status").textContent="Compartilhe o endereço: "+href}}
$("creator-share").onclick=share;$("community-share").onclick=share;
function sectionLinks(){
  document.querySelectorAll(".creator-map a[href^='#']").forEach(route=>{
    const section=document.getElementById(route.hash.slice(1));
    const heading=section&&section.querySelector("h2");
    if(!heading)return;
    const name=route.querySelector("strong")?.textContent||heading.textContent;
    const tools=node("div",null,"creator-section-link");
    const copy=node("button","Copiar link da seção","btn ghost");
    copy.type="button";
    copy.setAttribute("aria-label","Copiar link da seção: "+name);
    const status=node("span",null,"muted");
    status.setAttribute("role","status");
    const field=node("input");
    field.type="url";
    field.readOnly=true;
    field.hidden=true;
    field.setAttribute("aria-label","Endereço da seção: "+name);
    copy.onclick=async()=>{
      const address=new URL(location.pathname,location.origin);
      address.hash=route.hash;
      try{
        await navigator.clipboard.writeText(address.href);
        field.hidden=true;
        status.textContent="Link copiado.";
      }catch{
        status.textContent="Copie o endereço selecionado.";
        field.value=address.href;
        field.hidden=false;
        field.focus();
        field.select();
      }
    };
    tools.append(copy,status,field);
    heading.after(tools);
  });
}
sectionLinks();
$("creator-shuffle").onclick=()=>{const options=["aovivo","conteudo","fe","lifestyle","resenha"].filter(x=>"#"+x!==location.hash);location.hash=options[Math.floor(Math.random()*options.length)]};
Promise.allSettled([fetch("creator.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error();return r.json()}),fetch("posts.json",{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error();return r.json()})]).then(([c,p])=>{if(c.status==="fulfilled"&&c.value&&typeof c.value==="object")config=c.value;if(p.status==="fulfilled"&&Array.isArray(p.value))posts=p.value.filter(v=>v&&typeof v.title==="string");channels();cards();renderPosts();if(p.status==="rejected")$("creator-posts").textContent="Publicações temporariamente indisponíveis."});
})();