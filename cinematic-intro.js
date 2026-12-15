let preparation;
export function prepareIntro(){return preparation??=createIntro();}
async function createIntro(){
const styles=document.createElement("link");
styles.rel="stylesheet";styles.href="./cinematic-intro.css"+new URL(import.meta.url).search;
await new Promise((resolve,reject)=>{
  const fail=()=>{
    clearTimeout(deadline);
    styles.onload=styles.onerror=null;
    styles.remove();
    reject(Error("CSS da abertura"));
  };
  const deadline=setTimeout(fail,8000);
  styles.onload=()=>{
    clearTimeout(deadline);
    styles.onload=styles.onerror=null;
    resolve();
  };
  styles.onerror=fail;
  document.head.append(styles);
});
const dlg=document.getElementById("gt-intro");
const isCreator=document.body.dataset.experience==="creator";

// Uma tomada contínua, com um corte de texto a cada 1,75 s.
// Os marcadores também permitem rever e segurar qualquer trecho do voo.
const scenes = isCreator ? [
  ["origem", "Origem", "Bem-vindo ao", "Universo GT."],
  ["jogos", "Jogos", "Só mais uma", "partida."],
  ["fe", "Fé", "A fé", "me guia."],
  ["disciplina", "Disciplina", "No treino,", "mais um round."],
  ["resenha", "Resenha", "Entra", "na call."],
  ["identidade", "Identidade", "Eu sou o", "TH."]
] : [
  ["nome", "Gabriel Teodoro", "Gabriel", "Teodoro."],
  ["origem", "Origem", "Tudo começa", "com uma ideia."],
  ["software", "Engenharia", "Engenharia de", "software."],
  ["fullstack", "Full stack", "Da tela", "ao servidor."],
  ["seguranca", "Segurança", "Segurança", "desde a base."],
  ["gateon", "GATEON", "Minha marca", "GATEON."]
];
const interval=1750, duration=interval*scenes.length;
const motion=document.getElementById("gt-motion-pref");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const base="media/"+(isCreator?"vale":"cume");
const layout=document.createElement("template");
layout.innerHTML=`
  <video class="gt-flight" aria-hidden="true" tabindex="-1" muted playsinline disablepictureinpicture preload="none"></video>
  <div class="gt-arrival" aria-hidden="true"></div>
  <div class="gt-intro-ui">
    <div class="gt-intro-top">
      <b aria-hidden="true">TH<span>.</span></b>
      <button data-pause type="button">Pausar</button>
      <button data-skip type="button">Pular abertura ↗</button>
    </div>
    <div class="gt-reel-art" aria-hidden="true">
      <span class="gt-reel-frame"></span><span> / 06</span>
    </div>
    <div class="gt-intro-copy"></div>
    <div class="gt-intro-bottom">
      <div class="gt-reel-strip" role="group" aria-label="Cenas da abertura"></div>
      <div class="gt-intro-progress" aria-hidden="true"><span></span></div>
    </div>
  </div>`;
dlg.replaceChildren(layout.content);
const get=s=>dlg.querySelector(s);
const film=get("video"),pause=get("[data-pause]"),skip=get("[data-skip]");
const frame=get(".gt-reel-frame"),copy=get(".gt-intro-copy"),strip=get(".gt-reel-strip");
const progress=get(".gt-intro-progress span"),arrival=get(".gt-arrival");
film.muted=true;
const buttons=scenes.map(([key,label],i)=>{
  const b=document.createElement("button");
  b.type="button";
  b.setAttribute("aria-label","Cena "+(i+1)+": "+label);
  b.dataset.frameArt=key;
  b.addEventListener("click",()=>hold(i));
  strip.append(b);
  return b;
});
// Posições do caminho de luz a cada meio segundo. O enquadramento vertical
// acompanha a estrada sem pedir outro vídeo ou deformar a paisagem.
const crop=isCreator
  ?[16,25,66,82,68,63,67,70,38,34,57,54,63,65,30,22,39,69,55,48,46,46]
  :[66,72,77,78,80,80,71,49,39,36,25,28,46,53,54,55,54,52,55,62,64,64];
const vertical=matchMedia("(max-aspect-ratio: 1/1)");
let raf,deadline,started,elapsed=0,current=-1,playing=false,oldOverflow="";
function draw(ms){
  elapsed=ms;
  const i=Math.min(scenes.length-1,Math.floor(ms/interval));
  if(i!==current){
    current=i;
    const [key,,first,last]=scenes[i];
    dlg.dataset.scene=key;
    frame.textContent=String(i+1).padStart(2,"0");
    const title=document.createElement("p"),above=document.createElement("span");
    title.className="gt-intro-title";
    above.textContent=first+" ";
    title.append(above,last);
    copy.replaceChildren(title);
    buttons.forEach((b,n)=>{
      b.toggleAttribute("data-current",i===n);
      b.toggleAttribute("data-active",i===n);
      b.toggleAttribute("data-past",n<i);
      if(i===n)b.setAttribute("aria-current","step");
      else b.removeAttribute("aria-current");
    });
  }
  if(vertical.matches){
    // Interpolação cúbica contínua, sincronizada com o quadro decodificado.
    const pos=film.readyState>=2?Math.min(film.currentTime*2,crop.length-1):0;
    const k=Math.min(crop.length-2,Math.floor(pos)),t=pos-k;
    const a=crop[k-1]??crop[k],b=crop[k],c=crop[k+1],d=crop[k+2]??c;
    const x=b+t*.5*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)));
    const position=x.toFixed(2)+"% 50%";
    if(film.style.objectPosition!==position)film.style.objectPosition=position;
  }else if(film.style.objectPosition)film.style.removeProperty("object-position");
  progress.style.transform="scaleX("+ms/duration+")";
  buttons[i].style.setProperty("--played",String(ms/interval-i));
  const mix=Math.min(1,Math.max(0,(ms-interval*5+220)/1130));
  arrival.style.opacity=String(mix*mix*(3-2*mix));
  dlg.style.opacity=String(Math.min(1,(duration-ms)/420));
}
function freeze(){
  cancelAnimationFrame(raf);
  clearTimeout(deadline);
  playing=false;
  film.pause();
}
let localUrl,transfer;
function release(){
  if(transfer)transfer.abort();
  transfer=null;
  if(localUrl){
    film.removeAttribute("src");
    film.load();
    URL.revokeObjectURL(localUrl);
    localUrl=null;
  }
}
function finish(){
  freeze();
  release();
  if(dlg.open)dlg.close();
  document.body.style.overflow=oldOverflow;
  try{sessionStorage.setItem("gt-intro-seen","1")}catch{}
}
function tick(now){
  if(!playing)return;
  if(now-started>=duration){finish();return}
  draw(Math.max(elapsed,now-started));
  raf=requestAnimationFrame(tick);
}
// Alguns servidores locais respondem 200 a Range. Neles o Chromium
// volta ao início ao buscar qualquer quadro, mesmo com o vídeo em cache.
// Só nesse caso e sob escolha de cena, use uma cópia navegável em memória.
async function localSeek(){
  if(transfer||localUrl||!film.hasAttribute("src"))return;
  const controller=new AbortController();
  transfer=controller;
  try{
    const response=await fetch(film.src,{cache:"force-cache",signal:controller.signal});
    if(!response.ok)return;
    const file=await response.blob();
    if(controller.signal.aborted||!dlg.open)return;
    localUrl=URL.createObjectURL(file);
    film.src=localUrl;
    film.load();
    if(playing)film.play().catch(()=>{});
  }catch{
    // O vídeo original e os títulos continuam disponíveis.
  }finally{
    if(transfer===controller)transfer=null;
  }
}
function align(){
  if(!film.readyState)return;
  const time=elapsed/1000;
  if(Math.abs(film.currentTime-time)<.02)return;
  if(time>0&&(!film.seekable.length||film.seekable.end(film.seekable.length-1)<time)){
    if(!playing)localSeek();
    return;
  }
  if(!playing||time===0||Math.abs(film.currentTime-time)>.16)film.currentTime=time;
}
function hold(i){
  freeze();
  pause.textContent="Continuar";
  if(i!==undefined)draw(i*interval);
  dlg.dataset.held="";
  dlg.style.opacity="1";
  align();
}
function run(){
  playing=true;
  pause.textContent="Pausar";
  delete dlg.dataset.held;
  started=performance.now()-elapsed;
  if(film.hasAttribute("src")){
    align();
    film.play().catch(()=>{}); // O modo de economia pode manter apenas o pôster.
  }
  raf=requestAnimationFrame(tick);
  deadline=setTimeout(finish,duration-elapsed+1000);
}
film.addEventListener("loadedmetadata",align);
film.addEventListener("playing",()=>{if(playing)align()});
film.addEventListener("error",()=>{
  film.removeAttribute("src");
  film.load();
});
skip.addEventListener("click",finish);
pause.addEventListener("click",()=>playing?hold():run());
dlg.addEventListener("cancel",event=>{event.preventDefault();finish()});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&playing)hold()});
window.addEventListener("pagehide",()=>{if(dlg.open)finish()});
reduced.addEventListener("change",()=>{if(dlg.open&&reduced.matches)finish()});
return function playIntro(){
  if(dlg.open||!dlg.showModal||reduced.matches||!motion.checked)return;
  oldOverflow=document.body.style.overflow;
  film.poster=base+".webp";
  if(!navigator.connection?.saveData&&!film.hasAttribute("src")){
    const ext=film.canPlayType('video/webm; codecs="vp9"')?".webm":".mp4";
    film.src=base+ext;
  }
  current=-1;
  draw(0);
  dlg.showModal();
  document.body.style.overflow="hidden";
  run();
};
}
