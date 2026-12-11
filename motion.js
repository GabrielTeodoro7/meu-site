(()=>{"use strict";
const root=document.querySelector(".motion-story"),canvas=root?.querySelector("canvas");if(!canvas)return;
const ctx=canvas.getContext("2d"),steps=[...root.querySelectorAll(".motion-step")],stage=root.querySelector(".motion-stage"),toggle=root.querySelector("#motion-toggle"),label=root.querySelector("#motion-label"),meter=root.querySelector(".motion-meter"),head=document.querySelector(".topbar");if(!ctx)return;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");let off=reduced.matches||document.documentElement.dataset.gtMotion==="off",queued=false,visible=true,scene=-1,W=0,H=0;
const names=["01 / SOFTWARE","02 / CYBERSECURITY","03 / DISCIPLINA","04 / CRIAÇÃO"];
function syncHeader(){root.style.setProperty("--motion-header",Math.ceil(head.getBoundingClientRect().height)+"px");}
function size(){if(!root.open)return;const r=stage.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.6);W=r.width;H=r.height;canvas.width=Math.max(1,Math.round(W*d));canvas.height=Math.max(1,Math.round(H*d));ctx.setTransform(d,0,0,d,0,0);syncHeader();request();}
function line(x,y,X,Y,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();}
function draw(p,chapter){if(!W||!H)return;ctx.clearRect(0,0,W,H);const cx=W/2,cy=H/2,s=Math.min(W,H)*.31;
const palettes=["#73c4ff","#5be0da","#ffab69","#b8a2ff"],col=palettes[chapter],angle=p*Math.PI*3;
const bg=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(W,H)*.65);bg.addColorStop(0,"#1b3557");bg.addColorStop(1,"#060a12");ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
for(let i=0;i<40;i++){const x=((i*73.41+W*.2+p*65)%W+W)%W,y=((i*113.73+H*.1-p*35)%H+H)%H;ctx.fillStyle=i%5===0?col:"#c1ddff";ctx.globalAlpha=.12+(i%4)*.09;ctx.fillRect(x,y,i%5===0?2:1,i%5===0?2:1);}ctx.globalAlpha=1;
for(let j=-5;j<=5;j++){line(cx+j*s*.34,cy+s*.85,cx+j*s*.7,H,"#83bdff18");}for(let j=0;j<5;j++){let y=cy+s*.85+j*j*s*.035;line(0,y,W,y,"#83bdff18");}
function project(v){let [x,y,z]=v;let c=Math.cos(angle),a=Math.sin(angle),X=x*c-z*a,Z=x*a+z*c;let b=.28+Math.sin(p*3)*.18,Y=y*Math.cos(b)-Z*Math.sin(b),Z2=y*Math.sin(b)+Z*Math.cos(b);let f=3.7/(3.7+Z2);return[cx+X*s*f,cy+Y*s*f,Z2];}
let verts=[],edges=[];function box(x,y,z,dx,dy,dz){const start=verts.length;for(let i=0;i<8;i++)verts.push([x+(i&1?1:-1)*dx,y+(i&2?1:-1)*dy,z+(i&4?1:-1)*dz]);for(let i=0;i<8;i++)for(let bit of [1,2,4])if(!(i&bit))edges.push([start+i,start+(i|bit)]);}
if(chapter===0){box(0,0,0,.78,.78,.78);box(0,0,0,.4,.4,.4);}
else if(chapter===1){for(let j=0;j<3;j++){let n=verts.length;for(let i=0;i<32;i++){let t=i*Math.PI/16;verts.push(j===0?[Math.cos(t),Math.sin(t),0]:j===1?[Math.cos(t),0,Math.sin(t)]:[0,Math.cos(t),Math.sin(t)]);edges.push([n+i,n+(i+1)%32]);}}box(0,0,0,.27,.27,.27);}
else if(chapter===2){box(0,0,0,.83,.075,.075);for(let x of [-.8,-.58,.58,.8])box(x,0,0,.09,.4,.4);}
else{for(let i=0;i<4;i++)box((i%2-.5)*.9,(Math.floor(i/2)-.5)*.9,0,.36,.36,.23);}
let pts=verts.map(project);ctx.shadowColor=col;ctx.shadowBlur=12;for(let [a,b] of edges){let A=pts[a],B=pts[b];line(A[0],A[1],B[0],B[1],col,1.35);}ctx.shadowBlur=0;
ctx.strokeStyle=col+"55";ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(cx,cy,s*1.25,s*.36,angle*.18,0,Math.PI*2);ctx.stroke();ctx.font="10px ui-monospace, monospace";ctx.fillStyle=col;ctx.textAlign="center";ctx.fillText(["BUILD / DEPLOY","DEFEND / LEARN","TRAIN / EVOLVE","DESIGN / CREATE"][chapter],cx,Math.min(H-42,cy+s*1.34));ctx.textAlign="left";
}
function render(){queued=false;if(!root.open||!visible)return;const target=matchMedia("(max-width:760px)").matches?innerHeight*.56:stage.getBoundingClientRect().top+stage.getBoundingClientRect().height*.55;let best=0,min=Infinity;steps.forEach((el,i)=>{const r=el.getBoundingClientRect(),d=Math.abs(r.top+r.height/2-target);if(d<min){min=d;best=i;}});if(off||reduced.matches)best=0;let rr=root.getBoundingClientRect();let p=(off||reduced.matches)?0:Math.max(0,Math.min(1,(innerHeight*.45-rr.top)/Math.max(1,rr.height-innerHeight*.45)));if(best!==scene){scene=best;label.textContent=names[best];steps.forEach((s,i)=>s.classList.toggle("is-current",i===best));}meter.style.setProperty("--motion-p",p);draw(p,best);}
function request(){if(root.open&&!queued){queued=true;requestAnimationFrame(render);}}
function apply(){root.classList.toggle("motion-off",off);root.classList.toggle("motion-ready",!off);toggle.textContent=off?"Ativar movimento":"Reduzir movimento";toggle.setAttribute("aria-pressed",String(off));request();}
toggle.addEventListener("click",()=>{off=!off;apply();});reduced.addEventListener?.("change",e=>{off=e.matches||document.documentElement.dataset.gtMotion==="off";apply();});
root.addEventListener("toggle",()=>{if(root.open)size();});
addEventListener("scroll",request,{passive:true});addEventListener("resize",size,{passive:true});if("ResizeObserver"in window)new ResizeObserver(size).observe(stage);if("ResizeObserver"in window)new ResizeObserver(syncHeader).observe(head);
if("IntersectionObserver"in window)new IntersectionObserver(e=>{visible=e[0].isIntersecting;if(visible)request();},{rootMargin:"100px"}).observe(root);
if(root.open)size();apply();
})();