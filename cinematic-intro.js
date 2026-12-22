// Abertura do Creator: o corredor GT termina em duas portas, e o que aparece atrás
// delas é a própria página. Sem WebGL, as mesmas portas abrem em CSS.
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
const ui=document.createElement("template");
ui.innerHTML=`<div class="gt-intro-doors" aria-hidden="true"><i><svg viewBox="0 0 413 452"><path d="M413 0H103L0 103v90l206 223v-93L60 168v-41l65-66h228z"/></svg></i><i><svg viewBox="0 0 413 452"><path d="M413 155H106l58 60h74v237l60-62V215h59z"/></svg></i></div><div class="gt-intro-ui"><div class="gt-intro-top"><span>Universo GT</span><div class="gt-intro-actions"><button data-pause type="button">Pausar</button><button data-skip type="button">Pular abertura ↗</button></div></div><div class="gt-intro-copy"><p class="gt-intro-title">Bem-vindo ao Universo GT.</p><p class="gt-intro-sub">Gameplay. Resenha. Vida real.</p></div><div class="gt-intro-progress" aria-hidden="true"><span></span></div></div>`;
dlg.append(ui.content);
const skip=dlg.querySelector("[data-skip]"),pause=dlg.querySelector("[data-pause]"),copy=dlg.querySelector(".gt-intro-copy"),progress=dlg.querySelector(".gt-intro-progress span"),doors=dlg.querySelectorAll(".gt-intro-doors i");
const motion=document.getElementById("gt-motion-pref"),reduced=matchMedia("(prefers-reduced-motion: reduce)");
const duration=5000;
let active=false,raf=0,timeout=0,start=0,pausedAt=null,previousFocus=null,oldOverflow="",oldScroll=0;
const ease=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};

let film=null;
const limit=ms=>new Promise((_,reject)=>setTimeout(()=>reject(Error("Tempo da cena")),ms));
try{film=await Promise.race([createFilm(),limit(4000)])}catch{dlg.querySelector("canvas")?.remove()}
async function createFilm(){
  const canvas=document.createElement("canvas");
  canvas.setAttribute("aria-hidden","true");
  const {abrirWebGL}=await import("./assets/filme/placa.js?v=1");
  const gl=abrirWebGL(canvas,{alpha:true,antialias:false,depth:false});
  if(!gl)return null;
  const [scene,screens]=await Promise.all([
    import("./assets/filme/corredor.js?v=1"),
    fetch("assets/serra/telas.webp").then(r=>r.blob()).then(b=>createImageBitmap(b,{premultiplyAlpha:"none",colorSpaceConversion:"none"})),
    new FontFace("Anton","url(assets/serra/anton.woff2)").load().then(f=>document.fonts.add(f)),
  ]);
  const empty=new ImageData(1,1);
  const draw=await scene.criarCorredor(gl,{homem:empty,relevo:empty,telas:screens});
  dlg.prepend(canvas);
  let budget=1.1e6,last=0;
  return (t,now)=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;
    // Uma vez medido um quadro lento, a cena perde nitidez antes de perder ritmo.
    if(now-last>30&&now-last<200&&budget>2.6e5)budget*=.9;
    last=now;
    const k=Math.min(devicePixelRatio||1,2,Math.sqrt(budget/(w*h))),x=Math.max(2,Math.round(w*k)),y=Math.max(2,Math.round(h*k));
    if(canvas.width!==x||canvas.height!==y){canvas.width=x;canvas.height=y}
    const plan=scene.plano({T:t*.665,tela:w/h,tempo:now/1000});
    // No Creator, atrás das portas está a própria página: sem estúdio nem retrato, com luz de brasa.
    plan.giro[1]=plan.giro[5]=plan.homem[3]=plan.brilho=0;plan.luz=[1,.33,.07];
    draw(plan,now/1000,1);
  };
}

function render(now,still=false){
  if(!active||(pausedAt!==null&&!still))return;
  const t=Math.min(1,Math.max(0,now-start)/duration);
  dlg.dataset.act=t<.5?"corredor":"portas";
  // As portas ainda estão fechadas: a capa se posiciona atrás delas sem ninguém ver.
  if(t<.4&&scrollY)scrollTo({top:0,behavior:"instant"});
  progress.style.transform="scaleX("+t+")";
  copy.style.opacity=(ease(.02,.12,t)*(1-ease(.56,.74,t))).toFixed(3);
  if(film)film(t,now);
  else doors.forEach((door,i)=>{door.style.transform=`translateX(${(i?1:-1)*(ease(.44,.98,t)*101)}%)`;door.style.setProperty("--glow",(.35+.65*ease(0,.42,t)).toFixed(3))});
  if(still)return;
  if(t>=1)finish(true);else raf=requestAnimationFrame(render);
}
// Quem assiste até o fim chega à capa que as portas revelaram. Quem pula volta para onde estava.
function finish(completed=false){
  if(!active)return;
  active=false;resetPause();cancelAnimationFrame(raf);clearTimeout(timeout);
  if(dlg.open)dlg.close();
  document.body.style.overflow=oldOverflow;
  if(completed!==true)scrollTo({top:oldScroll,behavior:"instant"});
  try{sessionStorage.setItem("gt-intro-seen","1")}catch{}
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
  // Sem isto o foco só sai do diálogo fechado no quadro seguinte, e um novo pedido se perde.
  if(dlg.contains(document.activeElement))document.activeElement.blur();
}
function resetPause(){pausedAt=null;pause.textContent="Pausar";}
function schedule(now,paintFirstFrame=false){
  timeout=setTimeout(()=>finish(true),Math.max(0,duration+1000-(now-start)));
  if(paintFirstFrame)render(now);
  else raf=requestAnimationFrame(render);
}
function togglePause(){
  if(!active)return;
  const now=performance.now();
  if(pausedAt===null){
    pausedAt=now;
    cancelAnimationFrame(raf);
    clearTimeout(timeout);
    pause.textContent="Continuar";
    return;
  }
  start+=now-pausedAt;
  resetPause();
  schedule(now);
}
pause.addEventListener("click",togglePause);
document.addEventListener("visibilitychange",()=>{if(document.hidden&&active&&pausedAt===null)togglePause();});
function playIntro(){
  if(active&&!dlg.open)finish();
  if(active||reduced.matches||!motion.checked||!dlg.showModal)return;
  previousFocus=document.activeElement;oldOverflow=document.body.style.overflow;active=true;
  dlg.classList.toggle("has-film",Boolean(film));
  dlg.showModal();document.body.style.overflow="hidden";skip.focus();
  oldScroll=scrollY;
  start=performance.now();schedule(start,true);
}
skip.addEventListener("click",()=>finish());
dlg.addEventListener("cancel",e=>{e.preventDefault();finish();});
// Sem gesto anterior, o navegador fecha com Esc sem avisar por "cancel".
dlg.addEventListener("close",()=>finish());
addEventListener("resize",()=>{if(active&&pausedAt!==null)render(pausedAt,true)});
addEventListener("pagehide",()=>finish());
reduced.addEventListener?.("change",e=>{if(e.matches)finish()});
return playIntro;
}
