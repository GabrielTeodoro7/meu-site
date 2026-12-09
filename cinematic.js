(()=>{"use strict";
const dlg=document.getElementById("gt-intro"),canvas=dlg.querySelector("canvas"),skip=dlg.querySelector("[data-skip]"),copy=dlg.querySelector(".gt-intro-copy"),title=dlg.querySelector(".gt-intro-title"),kicker=dlg.querySelector(".gt-intro-kicker"),sub=dlg.querySelector(".gt-intro-sub"),progress=dlg.querySelector(".gt-intro-progress span"),counter=dlg.querySelector("#gt-scene");
const pref=document.getElementById("gt-prefs"),accent=document.getElementById("gt-accent"),motion=document.getElementById("gt-motion-pref"),autoplay=document.getElementById("gt-auto-intro"),reduced=matchMedia("(prefers-reduced-motion: reduce)");
const read=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
accent.value=read("gt-accent","blue");if(!["blue","cyan","violet","amber"].includes(accent.value))accent.value="blue";
motion.checked=read("gt-motion-pref","on")!=="off";autoplay.checked=read("gt-auto-intro","off")!=="off";
function prefs(){document.documentElement.dataset.accent=accent.value;document.documentElement.dataset.gtMotion=motion.checked?"on":"off";save("gt-accent",accent.value);save("gt-motion-pref",motion.checked?"on":"off");save("gt-auto-intro",autoplay.checked?"on":"off");const toggle=document.getElementById("motion-toggle");if(toggle&&toggle.getAttribute("aria-pressed")===String(motion.checked))toggle.click();}
[accent,motion,autoplay].forEach(e=>e.addEventListener("change",prefs));document.getElementById("gt-customize").onclick=async()=>{await import("./prefs-motion.js").catch(()=>{});pref.showModal()};prefs();
let active=false,raf=0,timeout=0,start=0,scene=-1,previousFocus=null,W=0,H=0,ctx=null,oldOverflow="";
const isCreator=document.body.dataset.experience==="creator";
const scenes=isCreator?[
["01 / ORIGEM","Bem-vindo ao Universo GT.","Gameplay. Resenha. Vida real.","#aaf55a","core"],
["02 / PLAY","É sobre viver momentos.","Games, amigos e desafios.","#aaf55a","controller"],
["03 / PROPÓSITO","Fé que se vive.","Minha caminhada católica.","#e3cc92","cross"],
["04 / DISCIPLINA","Evolua todos os dias.","Academia · Muay Thai · Jiu-jitsu","#ffab69","bar"],
["05 / RESENHA","O melhor é estar junto.","Histórias, experiências e criatividade.","#c5a6ff","grid"],
["06 / IDENTIDADE","Gabriel Teodoro.","PLAY. LIVE. EVOLVE.","#aaf55a","core"]]:[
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
function resize(){const r=dlg.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,innerWidth<760?1.35:1.75);W=r.width;H=r.height;canvas.width=Math.max(1,Math.round(W*d));canvas.height=Math.max(1,Math.round(H*d));ctx?.setTransform(d,0,0,d,0,0);}
function render(now){if(!active)return;const duration=10500,t=Math.max(0,Math.min(1,(now-start)/duration)),i=Math.min(5,Math.floor(t*6)),local=t*6-i,sc=scenes[i];if(i!==scene){scene=i;kicker.textContent=sc[0];title.textContent=sc[1];sub.textContent=sc[2];counter.textContent=String(i+1).padStart(2,"0")+" / 06";copy.classList.remove("gt-change");void copy.offsetWidth;copy.classList.add("gt-change");}
progress.style.transform="scaleX("+t+")";const cx=W*(W<760?.5:.65),cy=H*(W<760?.36:.42),s=Math.min(W,H)*.25,col=sc[3];
ctx.clearRect(0,0,W,H);const bg=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(W,H)*.7);bg.addColorStop(0,"#182d49");bg.addColorStop(.55,"#0a1220");bg.addColorStop(1,"#04060d");ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
const count=W<760?65:140;for(let n=0;n<count;n++){const z=((n*17.31+t*2.3)%1)+.08,angle=n*2.39996,x=cx+Math.cos(angle)*s/z*.82,y=cy+Math.sin(angle)*s/z*.82;ctx.fillStyle=col;ctx.globalAlpha=.12+(1-z)*.28;ctx.fillRect(x,y,1.2/z,1.2/z);}ctx.globalAlpha=1;
const model=models[i],a=t*8,b=.26+Math.sin(t*4)*.3,zoom=.86+.3*Math.sin(Math.PI*local),ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
const pts=model.vertices.map(([x,y,z])=>{let X=x*ca-z*sa,Z=x*sa+z*ca,Y=y*cb-Z*sb,Z2=y*sb+Z*cb,f=3.7/(3.7+Z2);return[cx+X*s*f*zoom,cy+Y*s*f*zoom];});
ctx.strokeStyle=col;ctx.shadowColor=col;ctx.shadowBlur=W<760?5:14;ctx.lineWidth=W<760?1.3:1.8;ctx.globalAlpha=Math.min(1,local*6+.35);ctx.beginPath();for(let [u,v] of model.edges){ctx.moveTo(...pts[u]);ctx.lineTo(...pts[v]);}ctx.stroke();ctx.shadowBlur=0;ctx.globalAlpha=1;
ctx.strokeStyle=col+"44";ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(cx,cy,s*1.5,s*.46,-.3,0,Math.PI*2);ctx.stroke();if(i===5){ctx.fillStyle="#f4f9ff";ctx.textAlign="center";ctx.font="800 "+Math.round(s*.46)+"px system-ui";ctx.fillText("GT.",cx,cy+s*.15);}
if(t>=1){finish();return;}raf=requestAnimationFrame(render);}
function finish(){if(!active)return;active=false;cancelAnimationFrame(raf);clearTimeout(timeout);if(dlg.open)dlg.close();document.body.style.overflow=oldOverflow;try{sessionStorage.setItem("gt-intro-seen","1")}catch{}if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});}
function play(){if(active||reduced.matches||!motion.checked)return;if(!dlg.showModal)return;ctx=canvas.getContext("2d");if(!ctx)return;models??=scenes.map(s=>shape(s[4]));previousFocus=document.activeElement;oldOverflow=document.body.style.overflow;active=true;scene=-1;dlg.showModal();document.body.style.overflow="hidden";skip.focus();resize();start=performance.now();timeout=setTimeout(finish,11500);raf=requestAnimationFrame(render);}
skip.addEventListener("click",finish);dlg.addEventListener("cancel",e=>{e.preventDefault();finish();});addEventListener("resize",()=>{if(active)resize()});addEventListener("pagehide",finish);reduced.addEventListener?.("change",e=>{if(e.matches)finish()});
document.getElementById("gt-replay").addEventListener("click",()=>{if(reduced.matches||!motion.checked){document.getElementById("gt-intro-status").textContent="A animação está desativada pelas preferências de movimento.";return;}play();});
let seen=false;try{seen=sessionStorage.getItem("gt-intro-seen")==="1"}catch{}if(isCreator&&!seen&&autoplay.checked&&motion.checked&&!reduced.matches&&!location.hash){requestAnimationFrame(play);}
})();