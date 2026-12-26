// The moving set is an enhancement; native scrolling and the static page always work.
const hero=document.querySelector(".creator-hero");
const stage=document.querySelector(".creator-stage");
const live=document.querySelector("#aovivo");
const clips=document.querySelector("#conteudo .section-head");
const root=document.documentElement;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const sheet=document.createElement("link");
sheet.rel="stylesheet";
sheet.href=new URL("./creator-cut.css",import.meta.url).href+"?v=10";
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
if("IntersectionObserver"in window){
  let inView=false,delay,mounted=false;
  // The verified channel can play even when the separate schedule is unavailable.
  const allowed=()=>inView&&!mounted&&stream.querySelector('a[href="https://kick.com/souoth"]');
  function schedule(){
    clearTimeout(delay);
    if(!allowed())return;
    delay=setTimeout(async()=>{
      try{
        const module=await import("./kick-player.js");
        const box=deck.getBoundingClientRect();
        if(!allowed()||box.bottom<=0||box.top>=innerHeight)return;
        module.mount(live);
        mounted=true;
        visibility.disconnect();
        channels.disconnect();
        removeEventListener("scroll",schedule);
      }catch{}
    },460);
  }
  const visibility=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;schedule()},{threshold:.15});
  const channels=new MutationObserver(schedule);
  visibility.observe(deck);
  channels.observe(stream,{childList:true});
  addEventListener("scroll",schedule,{passive:true});
}

// No public status calls until an approved runtime has passed real live checks.
// This constant is configured in code, not in editable creator metadata.
const kickStatusEndpoint=null;
if(kickStatusEndpoint){
  import("./kick-status-display.mjs?v=1").then(({mountKickStatus})=>
    mountKickStatus(live.querySelector("#live-description"),kickStatusEndpoint)
  ).catch(()=>{});
}
