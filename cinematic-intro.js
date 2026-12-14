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
if(isCreator){
  // Populate the optional reel only after its stylesheet is ready.
  const reelUI=document.createElement("template");
  reelUI.innerHTML=`<div class="gt-intro-ui"><div class="gt-intro-top"><span>Universo GT</span><div class="gt-intro-actions"><button data-pause type="button" hidden>Pausar</button><button data-skip type="button">Pular abertura ↗</button></div></div><div class="gt-reel-art" aria-hidden="true"><span class="gt-reel-frame">01</span></div><div class="gt-intro-copy"><p class="gt-intro-kicker">01 / ORIGEM</p><p class="gt-intro-title">Bem-vindo ao Universo GT.</p><p class="gt-intro-sub">Gameplay. Resenha. Vida real.</p></div><div class="gt-intro-bottom"><span id="gt-scene">01 / 06</span><div class="gt-intro-progress" aria-hidden="true"><span></span></div><div class="gt-reel-strip" role="group" aria-label="Cenas da abertura"></div></div></div>`;
  dlg.append(reelUI.content);
}
const canvas=dlg.querySelector("canvas"),skip=dlg.querySelector("[data-skip]"),copy=dlg.querySelector(".gt-intro-copy"),title=dlg.querySelector(".gt-intro-title"),kicker=dlg.querySelector(".gt-intro-kicker"),sub=dlg.querySelector(".gt-intro-sub"),progress=dlg.querySelector(".gt-intro-progress span"),counter=dlg.querySelector("#gt-scene");
const motion=document.getElementById("gt-motion-pref"),reduced=matchMedia("(prefers-reduced-motion: reduce)");
const duration=10500,pause=dlg.querySelector("[data-pause]");
let pausedAt=null;
let active=false,raf=0,timeout=0,start=0,scene=-1,previousFocus=null,W=0,H=0,ctx=null,oldOverflow="";
const reel=dlg.querySelector(".gt-reel-frame"),strip=dlg.querySelector(".gt-reel-strip");
const frames=strip?["Origem","Jogos","Fé Católica","Disciplina","Resenha","Identidade"].map((label,index)=>{
  const button=document.createElement("button"),number=index+1;
  button.type="button";
  button.textContent=number;
  button.setAttribute("aria-label",`Cena ${number}: ${label}`);
  strip.append(button);
  return button;
}):[];
const reelArt=reel?.parentElement;
let illustrations=[];
if(reelArt){
  // One local, decorative vector for the Creator cut. No asset requests between frames.
  const illustration = `<svg xmlns="http://www.w3.org/2000/svg" class="gt-frame-illustration"
    viewBox="0 0 400 320" aria-hidden="true" focusable="false">
    <g data-frame-art="origem">
      <path class="frame-shadow" d="M32 276h336l-25 17H57z"/>
      <path class="frame-plate" d="M58 127h284v126l-25 22H58z"/>
      <path class="frame-accent" d="M52 118 324 43l12 44L64 162z"/>
      <path class="frame-dark" d="m75 111 28-8 31 37-28 8zm72-20 28-8 31 37-28 8zm72-20 28-8 31 37-28 8zm72-20 28-8 12 42-12 4z"/>
      <path class="frame-line" d="M82 186h222M82 219h92m19 0h111M82 244h54"/>
      <circle class="frame-paper" cx="70" cy="143" r="7"/>
    </g>
    <g data-frame-art="jogos">
      <path class="frame-shadow" d="M33 258h334l-32 27H65z"/>
      <path class="frame-accent" d="M124 91h152c29 0 45 20 56 52l22 67c12 39-21 64-51 42l-46-35H143l-46 35c-30 22-63-3-51-42l22-67c11-32 27-52 56-52z"/>
      <path class="frame-plate" d="M128 114h144c19 0 33 14 41 34l24 71c4 13-6 25-18 18l-52-37H133l-52 37c-12 7-22-5-18-18l24-71c8-20 22-34 41-34z"/>
      <path class="frame-paper" d="M114 133h18v16h16v18h-16v16h-18v-16H98v-18h16z"/>
      <circle class="frame-paper" cx="277" cy="141" r="8"/><circle class="frame-accent" cx="294" cy="157" r="8"/>
      <circle class="frame-accent" cx="260" cy="157" r="8"/><circle class="frame-paper" cx="277" cy="174" r="8"/>
      <path class="frame-line" d="M170 148h18m24 0h18"/><circle class="frame-line" cx="166" cy="182" r="12"/><circle class="frame-line" cx="234" cy="182" r="12"/>
    </g>
    <g data-frame-art="fe">
      <path class="frame-shadow" d="M90 282h220l-16 16H106z"/>
      <path class="frame-accent" d="M114 274V124c0-48 45-84 86-105 41 21 86 57 86 105v150z"/>
      <path class="frame-dark" d="M126 262V125c0-42 39-75 74-93 35 18 74 51 74 93v137z"/>
      <path class="frame-glass" d="M131 132c8-40 37-67 65-85v80l-33 34zm138 0c-8-40-37-67-65-85v80l33 34zm-138 14 41 31-10 81h-31zm138 0-41 31 10 81h31zm-92 95 23-28 23 28v17h-46z"/>
      <path class="frame-paper" d="M194 88h12v45h34v12h-34v74h-12v-74h-34v-12h34z"/>
      <path class="frame-accent" d="M102 274h196v10H102z"/>
    </g>
    <g data-frame-art="disciplina">
      <path class="frame-shadow" d="M37 242h326l-20 22H57z"/>
      <path class="frame-plate" d="M105 91h190v130H105z"/>
      <path class="frame-paper" d="M74 146h252v27H74z"/>
      <path class="frame-accent" d="M55 123h27v73H55zm35-31h39v135H90zm255 31h-27v73h27zm-35-31h-39v135h39z"/>
      <path class="frame-line" d="M110 105v109m180-109v109M160 159h80"/>
      <path class="frame-caption" d="M137 270h126v8H137z"/>
    </g>
    <g data-frame-art="resenha">
      <path class="frame-shadow" d="M48 270h304l-28 19H76z"/>
      <path class="frame-accent" d="M173 62h157l25 23v85h-32l-33 30v-30H173z"/>
      <path class="frame-dark" d="M203 98h110v9H203zm0 29h78v9h-78z"/>
      <rect class="frame-plate" x="78" y="64" width="78" height="142" rx="38"/>
      <path class="frame-paper" d="M102 99h30v8h-30zm0 27h30v8h-30zm0 27h30v8h-30z"/>
      <path class="frame-line" d="M57 150v21a60 60 0 0 0 120 0v-21m-60 81v34m-41 0h82"/>
    </g>
    <g data-frame-art="identidade">
      <path class="frame-shadow" d="M45 254h310l-24 28H69z"/>
      <path class="frame-accent" d="M41 76h318v158l-24 22H41z"/>
      <path class="frame-dark" d="M53 88h294v138l-18 18H53z"/>
      <path class="frame-paper" d="M157 119h-36l-22 22v49l22 22h48l19-20v-37h-43v22h19v9l-6 6h-28l-8-8v-34l8-8h33l16 9v-20zm34 0h81v23h-28v70h-24v-70h-29z"/>
      <circle class="frame-accent" cx="289" cy="199" r="13"/>
      <path class="frame-line" d="M74 106v119m252-119v119"/>
    </g>
  </svg>`;
  const vector=new DOMParser().parseFromString(illustration,"image/svg+xml").documentElement;
  reelArt.prepend(vector);
  illustrations=vector.querySelectorAll("[data-frame-art]");
}
const scenes=isCreator?[
["01 / ORIGEM","Bem-vindo ao Universo GT.","Gameplay. Resenha. Vida real.","#becb9d","core"],
["02 / PLAY","É sobre viver momentos.","Games, amigos e desafios.","#becb9d","controller"],
["03 / PROPÓSITO","Fé Católica.","Minha caminhada católica.","#e3cc92","cross"],
["04 / DISCIPLINA","Evolua todos os dias.","Academia · Muay Thai · Jiu-jitsu","#ffab69","bar"],
["05 / RESENHA","O melhor é estar junto.","Histórias, experiências e criatividade.","#c5a6ff","grid"],
["06 / IDENTIDADE","Gabriel Teodoro.","PLAY. LIVE. EVOLVE.","#becb9d","core"]]:[
["01 / ORIGEM","GT. Inicializando.","Tecnologia. Identidade. Propósito.","#78caff","core"],
["02 / ENGENHARIA","Ideias ganham código.","Java · Software · Desenvolvimento","#5be0da","cube"],
["03 / CYBERSECURITY","Construir. Proteger.","Segurança e conhecimento em evolução.","#9eb8ff","shield"],
["04 / DISCIPLINA","Força além do código.","Academia · Muay Thai · Jiu-jitsu","#ffab69","bar"],
["05 / CRIATIVIDADE","Nunca pare de criar.","Games · Projetos · Inovação","#c5a6ff","grid"],
["06 / IDENTIDADE","Gabriel Teodoro.","BUILD. TRAIN. EVOLVE.","#90ccff","core"]];
function shape(kind){const vertices=[],edges=[];function box(x,y,z,dx,dy,dz){const n=vertices.length;for(let i=0;i<8;i++)vertices.push([x+(i&1?1:-1)*dx,y+(i&2?1:-1)*dy,z+(i&4?1:-1)*dz]);for(let i=0;i<8;i++)for(let bit of [1,2,4])if(!(i&bit))edges.push([n+i,n+(i|bit)]);}
function ring(axis,r){const n=vertices.length;for(let i=0;i<64;i++){let t=i*Math.PI/32;vertices.push(axis===0?[r*Math.cos(t),r*Math.sin(t),0]:axis===1?[r*Math.cos(t),0,r*Math.sin(t)]:[0,r*Math.cos(t),r*Math.sin(t)]);edges.push([n+i,n+(i+1)%64]);}}
if(kind==="core"){ring(0,1);ring(1,.92);ring(2,.79);box(0,0,0,.3,.3,.3);}else if(kind==="cube"){box(0,0,0,.85,.85,.85);box(0,0,0,.4,.4,.4);for(let i=0;i<8;i++)edges.push([i,i+8]);}
else if(kind==="shield"){const poly=[[-.8,-.65], [0,-.92],[.8,-.65],[.68,.35],[0,.98],[-.68,.35]];for(let z of [-.18,.18])for(let p of poly)vertices.push([p[0],p[1],z]);for(let i=0;i<6;i++){edges.push([i,(i+1)%6],[i+6,(i+1)%6+6],[i,i+6]);}box(0,0,0,.25,.25,.25);}
else if(kind==="cross"){box(0,0,0,.12,.95,.12);box(0,-.28,0,.62,.12,.12);}
else if(kind==="controller"){box(0,0,0,.95,.43,.16);box(-.64,.36,0,.27,.4,.16);box(.64,.36,0,.27,.4,.16);box(-.42,-.02,-.2,.19,.055,.035);box(-.42,-.02,-.2,.055,.19,.035);for(let p of [[.42,-.18],[.58,-.02],[.42,.14],[.26,-.02]])box(p[0],p[1],-.2,.045,.045,.035);}
else if(kind==="bar"){box(0,0,0,1,.07,.07);for(let x of [-.9,-.68,.68,.9])box(x,0,0,.09,.38,.38);}
else{for(let i=0;i<4;i++)box((i%2-.5)*.95,(Math.floor(i/2)-.5)*.95,0,.36,.36,.3);}
return {vertices,edges};}
let models;
function resize(){if(!canvas)return;const r=dlg.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,innerWidth<760?1.35:1.75);W=r.width;H=r.height;canvas.width=Math.max(1,Math.round(W*d));canvas.height=Math.max(1,Math.round(H*d));ctx?.setTransform(d,0,0,d,0,0);}
function render(now,still=false){if(!active||(pausedAt!==null&&!still))return;const elapsed=Math.max(0,now-start),t=Math.min(1,elapsed/duration),i=Math.min(5,Math.floor(elapsed/(duration/6))),local=t*6-i,sc=scenes[i];if(i!==scene){scene=i;kicker.textContent=sc[0];title.textContent=sc[1];sub.textContent=sc[2];const n=String(i+1).padStart(2,"0");counter.textContent=n+" / 06";
if(reel){
  reel.textContent=n;
  dlg.style.setProperty("--gt-reel-accent",sc[3]);
  frames.forEach((frame,index)=>{
    frame.toggleAttribute("data-current",index===i);
    if(index===i)frame.setAttribute("aria-current","step");
    else frame.removeAttribute("aria-current");
  });
  illustrations.forEach((art,index)=>art.toggleAttribute("data-active",index===i));
}
copy.classList.remove("gt-change");void copy.offsetWidth;copy.classList.add("gt-change");}
progress.style.transform="scaleX("+t+")";
if(isCreator){if(!still){if(t>=1)finish();else raf=requestAnimationFrame(render);}return;}
const cx=W*(W<760?.5:.65),cy=H*(W<760?.36:.42),s=Math.min(W,H)*.25,col=sc[3];
ctx.clearRect(0,0,W,H);const bg=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(W,H)*.7);bg.addColorStop(0,"#182d49");bg.addColorStop(.55,"#0a1220");bg.addColorStop(1,"#04060d");ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
const count=W<760?65:140;for(let n=0;n<count;n++){const z=((n*17.31+t*2.3)%1)+.08,angle=n*2.39996,x=cx+Math.cos(angle)*s/z*.82,y=cy+Math.sin(angle)*s/z*.82;ctx.fillStyle=col;ctx.globalAlpha=.12+(1-z)*.28;ctx.fillRect(x,y,1.2/z,1.2/z);}ctx.globalAlpha=1;
const model=models[i],a=t*8,b=.26+Math.sin(t*4)*.3,zoom=.86+.3*Math.sin(Math.PI*local),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
const pts=model.vertices.map(([x,y,z])=>{let X=x*ca-z*sa,Z=x*sa+z*ca,Y=y*cb-Z*sb,Z2=y*sb+Z*cb,f=3.7/(3.7+Z2);return[cx+X*s*f*zoom,cy+Y*s*f*zoom];});
ctx.strokeStyle=col;ctx.shadowColor=col;ctx.shadowBlur=W<760?5:14;ctx.lineWidth=W<760?1.3:1.8;ctx.globalAlpha=Math.min(1,local*6+.35);ctx.beginPath();for(let [u,v] of model.edges){ctx.moveTo(...pts[u]);ctx.lineTo(...pts[v]);}ctx.stroke();ctx.shadowBlur=0;ctx.globalAlpha=1;
ctx.strokeStyle=col+"44";ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(cx,cy,s*1.5,s*.46,-.3,0,Math.PI*2);ctx.stroke();if(i===5){ctx.fillStyle="#f4f9ff";ctx.textAlign="center";ctx.font="800 "+Math.round(s*.46)+"px system-ui";ctx.fillText("GT.",cx,cy+s*.15);}
if(t>=1){finish();return;}raf=requestAnimationFrame(render);}
function finish(){if(!active)return;active=false;resetPause();cancelAnimationFrame(raf);clearTimeout(timeout);if(dlg.open)dlg.close();document.body.style.overflow=oldOverflow;try{sessionStorage.setItem("gt-intro-seen","1")}catch{}if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});}
function resetPause(){pausedAt=null;if(pause)pause.textContent="Pausar";}
function schedule(now,paintFirstFrame=false){
  timeout=setTimeout(finish,Math.max(0,duration+1000-(now-start)));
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
frames.forEach((button,index)=>button.addEventListener("click",()=>{
  if(!active||!pause)return;
  if(pausedAt===null)togglePause();
  start=pausedAt-index*(duration/6);
  render(pausedAt,true);
}));
if(pause){
  pause.hidden=false;
  pause.addEventListener("click",togglePause);
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden&&active&&pausedAt===null)togglePause();
  });
}
function playIntro(){if(active||reduced.matches||!motion.checked)return;if(!dlg.showModal)return;if(!isCreator){ctx=canvas?.getContext("2d");if(!ctx)return;models??=scenes.map(s=>shape(s[4]));}previousFocus=document.activeElement;oldOverflow=document.body.style.overflow;active=true;scene=-1;dlg.showModal();document.body.style.overflow="hidden";skip.focus();resize();start=performance.now();schedule(start,isCreator);}
skip.addEventListener("click",finish);dlg.addEventListener("cancel",e=>{e.preventDefault();finish();});addEventListener("resize",()=>{if(active)resize()});addEventListener("pagehide",finish);reduced.addEventListener?.("change",e=>{if(e.matches)finish()});
return playIntro;
}
