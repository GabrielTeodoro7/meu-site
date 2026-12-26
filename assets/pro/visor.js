const viewer=document.getElementById("art-view");
const full=viewer.querySelector("a"), label=viewer.querySelector("strong");

export function reveal(link){
  if(link.querySelector("img"))return;
  const frame=link.querySelector(".film-crop");
  const poster=document.createElement("template");
  poster.innerHTML=frame.querySelector("noscript").textContent;
  const image=poster.content.querySelector("img");
  image.loading="eager";
  image.src=link.href;
  frame.append(image);
}

export function open(link){
  reveal(link);
  const photo=link.querySelector("img");
  if(photo.complete&&!photo.naturalWidth){
    location.assign(link.href);
    return;
  }
  if(viewer.open)return;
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
}
viewer.addEventListener("click",e=>{if(e.target===viewer)viewer.close()});
viewer.addEventListener("close",()=>full.replaceChildren());
