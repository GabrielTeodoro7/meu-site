// The moving set is an enhancement; native scrolling and the static page always work.
const stage=document.querySelector(".creator-stage");
const live=document.querySelector("#aovivo");
const clips=document.querySelector("#conteudo .section-head");
const root=document.documentElement;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const sheet=document.createElement("link");
sheet.rel="stylesheet";
sheet.href=new URL("./creator-cut.css",import.meta.url).href+"?v=2";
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
  // Sample both positions before any style writes; no layout reads in between writes.
  const cover=stage.getBoundingClientRect(),opening=clips.getBoundingClientRect(),onAir=live.getBoundingClientRect();
  const cut=clamp((height*.64-cover.top)/(height*.56));
  const reveal=clamp((height*.9-opening.top)/(height*.48));
  const arrival=clamp((height*.94-onAir.top)/(height*.59));
  live.style.setProperty("--arrival",arrival.toFixed(3));
  stage.style.setProperty("--cut",cut.toFixed(3));
  clips.style.setProperty("--reveal",reveal.toFixed(3));
  root.dataset.creatorCamera="";
}
function update(){
  if(!frame)frame=requestAnimationFrame(paint);
}
window.addEventListener("scroll",update,{passive:true});
window.addEventListener("resize",update);
reduced.addEventListener("change",update);
new MutationObserver(update).observe(root,{attributes:true,attributeFilter:["data-gt-motion"]});
update();
