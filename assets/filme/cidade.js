// Cena do PedeON: a rua por onde o pedido passa. Sai do celular, corre pelos fios,
// acende os postes, chega à lanchonete e vai de carro até a casa de quem pediu.
import {LOGO} from "./corredor.js?v=2";
import {ID,Malha,ap,contorno,glifo,largura,mul,pose,sub,uni} from "./malha.js?v=2";
import {fitas,textura} from "./mundo.js?v=2";
import {ANTON} from "./glifos.js?v=1";
import {RAIO,RODAS,corpo,freioDaRoda,roda} from "./carro.js?v=2";

const PI=Math.PI,lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const suave=(a,b,x)=>{const t=lim((x-a)/(b-a));return t*t*(3-2*t)};
const sorteio=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const CONCRETO=["8d8880",.92,0],CLARO=["cfc8ba",.9,0],ESCURO=["1b1d21",.8,0],FERRO=["3a3e44",.6,.6],MADEIRA=["6b4327",.85,0],BRANCO=["e9e4d8",.85,0];
const PAREDES=["d98b3a","c9563a","e6cf9b","6f9fa0","d9b9a0","b7c4a4","e8e0cf","a9683f","7d93b5","d6a13c"];
// Placas: [texto, fundo, letra, coluna, linha, colunas, apoio]
const PLACAS={smash:["SMASH DA CASA","#a8210d","#fff1cf",0,0,2],ct:["CT MUAY THAI","#0f1318","#ffb440",0,1,2],barba:["BARBEARIA","#123a63","#f4efe2",0,2,1],mercado:["MERCADINHO","#e0a51e","#7a130a",1,2,1],
  dindin:["TEM DINDIN","#ece6d6","#1d4f9c",0,3,1],celular:["CONSERTO DE CELULAR","#f0e9da","#b3200e",1,3,1],pede:["PedeON","#fff4e4","#c5330f",0,4,1],placa:["GATEON","#e8e8e4","#17181b",1,4,1],gt:["UNIVERSO GT","#15345c","#ff9a3d",0,5,2]};
function atlas(){
  const c=document.createElement("canvas");c.width=c.height=1024;const x=c.getContext("2d");x.textAlign="center";x.textBaseline="middle";
  for(const [t,fundo,cor,col,lin,larg] of Object.values(PLACAS)){
    const X=col*512,Y=lin*128,W=larg*512;x.fillStyle=fundo;x.fillRect(X,Y,W,128);x.fillStyle=cor;
    x.font=(t==="PedeON"?"800 96px Arial":"92px Anton");const m=x.measureText(t).width,k=Math.min(1,(W-56)/m);x.save();x.translate(X+W/2,Y+68);x.scale(k,1);x.fillText(t,0,0);x.restore();
  }
  return c;
}
function placa(g,nome,[px,py,pz],w,h,forca=.55){
  const [,,,col,lin,larg]=PLACAS[nome],u0=col*.5+.004,u1=u0+larg*.5-.008,v0=lin*.125+.004,v1=v0+.117;
  g.caixa([px,py+.05,pz],[w+.1,.08,h+.1],undefined,ESCURO);
  g.face([[px-w/2,py,pz-h/2],[px+w/2,py,pz-h/2],[px+w/2,py,pz+h/2],[px-w/2,py,pz+h/2]],["ffffff",.6,0,forca],0,2,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]]);
}
function janela(g,r,x,z,w,h,y=0,grade=true){
  const moldura=r()<.5?BRANCO:["4b3322",.8,0];
  g.caixa([x,y-.03,z],[w+.18,.10,h+.18],undefined,moldura);
  g.tipo=1;g.caixa([x,y-.055,z],[w,.08,h],undefined,["8aa0b5",.12,0,r()]);g.tipo=0;
  g.caixa([x,y-.10,z],[.045,.04,h],undefined,moldura);g.caixa([x,y-.16,z-h/2-.12],[w+.34,.28,.08],undefined,CONCRETO);
  if(grade&&r()<.6)for(let k=1;k<5;k++)g.caixa([x-w/2+w*k/5,y-.15,z],[.022,.022,h],undefined,FERRO);
}
// Casa de frente para -y, com a origem no meio da calçada dela.
function casa(g,r,{w=7,f=8,n=1,cor,tijolo=r()<.28,teto=r()<.5?"laje":r()<.6?"telha":"zinco",perto=true,flancos=[-1,1],garagem=r()<.4,porta=true}){
  const P=2.85,H=n*P,m=[cor??PAREDES[r()*PAREDES.length|0],.92,0],tij=["b0532f",.95,0];
  for(let k=0;k<n;k++){const t=tijolo&&(k===n-1||r()<.4);g.tipo=t?5:0;g.caixa([0,f/2,k*P+P/2],[w,f,P],undefined,t?tij:m)}
  g.tipo=0;
  for(let k=1;k<=n;k++)g.caixa([0,f/2,k*P],[w+.22,f+.22,.16],undefined,CONCRETO);
  g.caixa([0,-.02,.18],[w+.03,.06,.36],undefined,["6d6a66",.95,0]);
  const vagas=Math.max(1,Math.floor(w/2.7));
  for(let k=0;k<n;k++)for(let i=0;i<vagas;i++){
    const x=(i-(vagas-1)/2)*(w/vagas),z=k*P+1.55;
    if(k===0&&i===0&&porta){g.caixa([x,-.04,1.08],[1.0,.1,2.16],undefined,r()<.5?MADEIRA:["2f4b5e",.6,.3]);g.caixa([x,-.35,2.42],[1.5,.8,.08],undefined,CONCRETO);g.caixa([x,-.25,.08],[1.5,.6,.16],undefined,CONCRETO);continue}
    if(k===0&&garagem&&i===vagas-1&&w>6){g.tipo=6;g.caixa([x,-.03,1.2],[2.4,.1,2.4],undefined,[r()<.5?"8b9298":"5d3a24",.5,.4,.11]);g.tipo=0;continue}
    janela(g,r,x,z,1.25+r()*.4,1.1,0,perto);
    if(k>0&&r()<.35){g.caixa([x,-.55,k*P+.08],[2.1,1.1,.12],undefined,CONCRETO);for(let q=0;q<7;q++)g.caixa([x-1+q/3,-1.06,k*P+.55],[.03,.03,.9],undefined,FERRO);g.caixa([x,-1.06,k*P+1.0],[2.1,.05,.05],undefined,FERRO)}
    else if(perto&&r()<.28){g.caixa([x+1.15,-.22,k*P+.95],[.75,.36,.5],undefined,["d8d6cf",.6,0]);g.caixa([x+1.15,-.41,k*P+.95],[.44,.02,.40],undefined,ESCURO)}
  }
  for(const s of flancos)g.em(pose([s*w/2,f/2,0],[0,0,s*PI/2]),()=>{for(let k=0;k<n;k++)for(let i=0;i<(f>7?2:1);i++)if(r()<.8)janela(g,r,(i-(f>7?.5:0))*3.1,k*P+1.6,1.05,1.0,0,false)});
  if(teto==="laje"){
    for(const [x,y,a,b] of [[0,.08,w,.14],[0,f-.08,w,.14],[-w/2+.08,f/2,.14,f],[w/2-.08,f/2,.14,f]])g.caixa([x,y,H+.35],[a,b,.55],undefined,m);
    if(r()<.8){const x=(r()-.5)*(w-3),y=f*.68;for(const [a,b] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]])g.caixa([x+a,y+b,H+.55],[.16,.16,1.0],undefined,CONCRETO);g.caixa([x,y,H+1.08],[1.5,1.5,.1],undefined,CONCRETO);
      // Caixa d'água azul.
      g.tubo([[x,y,H+1.13],[x,y,H+1.95]],[.60,.74],["1c62b8",.45,0],0,18);g.tubo([[x,y,H+1.95],[x,y,H+2.02],[x,y,H+2.14]],[.79,.79,.30],["2f7bd0",.45,0],0,18)}
    if(perto&&r()<.55){const y=f*.32;for(const s of [-1,1])g.caixa([s*(w/2-.5),y,H+1.0],[.06,.06,1.8],undefined,FERRO);
      for(let i=0;i<7;i++){const x=-w/2+1+i*(w-2)/6.5,c=["d9422b","f0e7d2","2a5fa8","e9b130","f4f1ea","23262b","5d8f6a"][i],a=.55+r()*.35;g.face([[x,y,H+1.75-a],[x+.55,y+.05,H+1.75-a],[x+.55,y,H+1.75],[x,y,H+1.75]],[c,.95,0],0,0)}}
    if(perto)for(const [a,b] of [[-1,0],[1,0],[-1,1],[1,1]])for(let q=0;q<3;q++)g.caixa([a*(w/2-.15)+(q-1)*.07,b*(f-.3)+.15,H+.95],[.022,.022,.75+r()*.3],undefined,["6b3a22",.9,.2]);
    if(r()<.4){const x=w*.28;g.tubo([[x,.7,H+.6],[x,.7,H+1.35]],[.03,.03],FERRO,0,6);g.tubo([[x,.62,H+1.45],[x,.50,H+1.52],[x,.44,H+1.55]],[.10,.38,.44],["d9d9d6",.5,.2],0,16)}
  }else if(teto==="telha"){
    const a=.40,q=f/2+.55,l=q/Math.cos(a);g.tipo=6;
    for(const s of [-1,1])g.caixa([0,f/2+s*q/2,H+.10+Math.tan(a)*q/2],[w+.8,l,.12],[-s*a,0,0],["b4512c",.9,0,.085]);
    g.tipo=0;for(const s of [-1,1])g.face([[s*w/2,0,H],[s*w/2,f,H],[s*w/2,f/2,H+Math.tan(a)*f/2]],m,0,0);
  }else{g.tipo=6;g.caixa([0,f/2,H+.55],[w+.7,f+.9,.07],[.10,0,0],["9aa0a4",.45,.5,.13]);g.tipo=0;g.caixa([0,f-.1,H+.5],[w,.15,1.0],undefined,m)}
  return H;
}
function bola(g,r,[x,y,z],R,cor,achata=.85,crespo=1){
  const a=10,b=7,ini=g.p.length/3,f=r()*9;
  for(let i=0;i<=b;i++)for(let j=0;j<=a;j++){const t=i/b*PI,u=j/a*2*PI,n=[Math.sin(t)*Math.cos(u),Math.sin(t)*Math.sin(u),Math.cos(t)],q=R*(1+crespo*(.16*Math.sin(u*3+f+t*4)+.10*Math.sin(u*5-f*2+t*7)));
    g.ponto([x+n[0]*q,y+n[1]*q,z+n[2]*q*achata],n,[cor,.95,0],0,10)}
  for(let i=0;i<b;i++)for(let j=0;j<a;j++){const k=ini+i*(a+1)+j;g.i.push(k,k+a+1,k+a+2,k,k+a+2,k+1)}
}
function folhas(g,r,c,R,tons,n,tam){
  for(let k=0;k<n;k++){const t=Math.acos(1-1.9*r()),u=r()*2*PI,q=[Math.sin(t)*Math.cos(u),Math.sin(t)*Math.sin(u),Math.cos(t)],o=c.map((v,j)=>v+q[j]*R*(.86+r()*.34)),e=uni([r()-.5,r()-.5,r()-.5]),f=uni([q[1]*e[2]-q[2]*e[1],q[2]*e[0]-q[0]*e[2],q[0]*e[1]-q[1]*e[0]]),l=tam*(1+r()*1.2),b=g.p.length/3;
    for(const [A,B] of [[-1,-.55],[1,-.55],[1,.55],[-1,.55]])g.ponto(o.map((v,j)=>v+(e[j]*A+f[j]*B)*l),q,[tons[r()*3|0],.9,0],0,10);g.i.push(b,b+1,b+2,b,b+2,b+3)}
}
function arvore(g,r,x,y,h,cor){
  g.tubo([[x,y,0],[x+.12,y+.05,h*.35],[x-.05,y,h*.62]],[.20,.15,.10],["4a3524",.95,0],0,8);
  for(const s of [-1,1])g.tubo([[x,y,h*.45],[x+s*h*.16,y+s*.3,h*.70]],[.10,.05],["4a3524",.95,0],0,6);
  // Miolo escuro e, por fora, folhas soltas viradas para todo lado.
  const n=7,tons=cor==="f0b414"?["f0b414","ffcb36","d9930c"]:["3d5a24","4d6e2c","2c451c"];
  for(let i=0;i<n;i++){const a=i/n*2*PI+r(),d=i?h*(.15+r()*.10):0,c=[x+Math.cos(a)*d,y+Math.sin(a)*d,h*(.70+r()*.22)],R=h*(.15+r()*.05);bola(g,r,c,R*.80,cor==="f0b414"?"8a5a10":"1f3315");
    folhas(g,r,c,R,tons,84,.09)}
}
function poste(g,x,y){
  g.tubo([[x,y,0],[x,y,9.2]],[.17,.10],["9b968c",.9,0],0,10);g.caixa([x,y,8.55],[2.0,.10,.12],undefined,MADEIRA);
  for(const s of [-.85,0,.85])g.tubo([[x+s,y,8.62],[x+s,y,8.84]],[.05,.03],["5a4436",.4,0],0,8);
  g.tubo([[x,y,7.0],[x+1.1,y,7.55],[x+2.0,y,7.62]],[.05,.045,.04],FERRO,0,8);g.caixa([x+2.25,y,7.60],[.62,.24,.11],undefined,["70757a",.5,.4]);
  g.tipo=7;g.caixa([x+2.28,y,7.535],[.46,.18,.03],undefined,["ffb25a",.9,1,1]);g.tipo=0;
}
// Letreiro de telhado: letras com espessura numa estrutura de metal. Origem no centro da base.
function letreiro(t,alt,pes=3){
  const g=new Malha(),l=largura(ANTON,t,.02)*alt;let x=-l/2;
  for(const ch of t){const q=glifo(ANTON,ch);g.chapa(q,{k:alt,x,esp:alt*.13,ch:alt*.012,frente:["ffe9c8",.5,0],lado:["8a2a08",.6,0],fundo:true,tipo:11});x+=(q.av+.02)*alt}
  g.caixa([0,.35,-.12],[l,.14,.14],undefined,FERRO);g.caixa([0,.35,alt*.62],[l,.08,.08],undefined,FERRO);
  const n=Math.round(l/2.4);for(let i=0;i<=n;i++){const X=-l/2+l*i/n;g.caixa([X,.35,alt*.31-pes/2],[.09,.09,alt*.62+pes],undefined,FERRO);
    if(i<n)g.caixa([X+l/n/2,.38,alt*.25],[Math.hypot(l/n,alt*.7),.05,.05],[0,(i%2?1:-1)*Math.atan2(alt*.7,l/n),0],FERRO)}
  return g;
}
function aparelho(alt=5){
  const g=new Malha(),w=alt*.462,b=.12*alt/5,volta=[];
  const W=w/2+b,R=.30*alt/5+b*.6;for(const [cx,cz,a0] of [[W-R,alt+b-R+b,PI/2],[W-R,R,0],[-W+R,R,-PI/2],[-W+R,alt+b-R+b,PI]])for(let i=0;i<=7;i++){const a=a0-i/7*PI/2;volta.push([cx+Math.cos(a)*R,cz+Math.sin(a)*R])}
  const c={cs:[volta],tri:[]};for(let i=1;i<volta.length-1;i++)c.tri.push(0,i,i+1);
  g.chapa(c,{esp:.26*alt/5,ch:.05*alt/5,frente:["08090b",.12,.2],lado:["23262b",.22,.9],fundo:true});
  const y=-.13*alt/5-.004;g.face([[-w/2,y,b],[w/2,y,b],[w/2,y,b+alt],[-w/2,y,b+alt]],["ffffff",.1,0],0,3,[[0,1],[1,1],[1,0],[0,0]]);
  return g;
}
function lanchonete(g,r){
  const w=11.4,f=7.4,H=3.5,m=["e8d9b8",.9,0],v=["a8210d",.7,0];
  g.caixa([0,f-.1,H/2],[w,.2,H],undefined,m);for(const s of [-1,1])g.caixa([s*(w/2-.1),f/2,H/2],[.2,f,H],undefined,m);
  g.caixa([0,f/2,H],[w+.3,f+.3,.22],undefined,CONCRETO);g.caixa([0,f/2,.06],[w,f,.12],undefined,["b9a58a",.5,0]);g.caixa([w/2-1.4,.1,H/2],[2.8,.2,H],undefined,m);
  janela(g,()=>.05,w/2-1.4,1.7,1.5,1.2,0,false);
  // Lá dentro: luz quente, cardápio, chapa e balcão.
  g.tipo=7;g.caixa([-1.3,f-.25,1.9],[8.2,.06,3.0],undefined,["ffb765",.9,1,.34]);g.caixa([-1.3,f-.32,2.45],[5.4,.05,.95],undefined,["fff0d2",.9,1,.55]);for(const x of [-4,-1.4,1.2])g.caixa([x,2.2,3.3],[1.5,.14,.06],undefined,["fff0d0",.9,1,1]);g.tipo=0;
  for(let i=0;i<4;i++)g.caixa([-3.4+i*1.35,f-.37,2.45],[.9,.03,.5],undefined,["8c1b0a",.8,0]);
  g.caixa([-1.3,1.5,.55],[7.6,.8,1.1],undefined,v);g.caixa([-1.3,1.45,1.13],[7.9,1.0,.08],undefined,["d8d4cb",.3,.2]);g.caixa([.7,1.5,1.45],[1.6,.55,.55],undefined,["c9d3d8",.15,.5]);
  for(let i=0;i<4;i++){const x=-4.3+i*1.55;g.tubo([[x,.55,.12],[x,.55,.74]],[.05,.05],FERRO,0,8);g.tubo([[x,.55,.74],[x,.55,.84]],[.23,.23],v,0,14)}
  // Quem cozinha: só a silhueta contra a luz.
  for(const [x,y] of [[-2.9,3.3],[.2,4.1]]){g.tubo([[x,y,.9],[x,y,1.45],[x,y,1.62]],[.21,.25,.10],["1f1a18",.9,0],0,12);bola(g,()=>.3,[x,y,1.82],.135,"1f1a18",1.15,0);g.tubo([[x,y,1.90],[x,y,2.03]],[.13,.15],["e9e2d2",.9,0],0,12)}
  // Toldo listrado e placa.
  for(let i=0;i<14;i++)g.caixa([-w/2+.42+i*.815,-.62,2.86],[.815,1.55,.05],[.36,0,0],i%2?BRANCO:v);
  for(let i=0;i<14;i++)g.caixa([-w/2+.42+i*.815,-1.34,2.50],[.815,.03,.20],undefined,i%2?BRANCO:v);
  placa(g,"smash",[-1.2,-.18,3.62+.30],6.6,.82,.8);
  for(const x of [-5,4.6]){g.caixa([x,-2.3,.42],[.9,.9,.05],undefined,["e0a51e",.6,0]);g.tubo([[x,-2.3,0],[x,-2.3,.42]],[.05,.05],FERRO,0,6);for(const s of [-1,1])g.caixa([x+s*.75,-2.3,.24],[.36,.36,.42],undefined,["c5330f",.6,0])}
}
function carroParado(g,r,x,y,ang,cor){
  g.em(pose([x,y,0],[0,0,ang]),()=>{const c=corpoBase;const b=g.p.length/3;for(let i=0;i<c.p.length/3;i++){const k=i*3,t=c.c[i*8+7]>>3,orig=c.c.slice(i*8,i*8+8),pint=t===8;
      g.ponto(c.p.slice(k,k+3),c.n.slice(k,k+3),[pint?cor:[0,1,2].map(q=>orig[q].toString(16).padStart(2,"0")).join(""),orig[4]/255,orig[5]/255,t===7?0:orig[6]/255],0,t===7?0:t)}
    for(const i of c.i)g.i.push(b+i);
    for(const [X,Y] of RODAS){g.tubo([[X-.11,Y,RAIO],[X+.11,Y,RAIO]],[RAIO,RAIO],["101113",.92,0],0,20);g.tubo([[X+Math.sign(X)*.112,Y,RAIO],[X+Math.sign(X)*.118,Y,RAIO]],[.21,.20],["9aa0a6",.35,.9],0,16)}});
}
let corpoBase;

const POSTES=[-2,12,26,40,58,72,86,100,114].map(y=>[-4.6,y]);
const FONE1=[13,-9.6],FONE2=[16.2,52.6],FONE3=[10.4,79.5];
const curva=(a,b,q=.55,n=14)=>Array.from({length:n+1},(_,i)=>{const t=i/n;return [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)-q*4*t*(1-t)]});
const comp=ps=>ps.reduce((s,p,i)=>i?s+Math.hypot(...sub(p,ps[i-1])):0,0);

// Luz dos postes e sombra de contato no chão, pintadas de cima.
const AREA=[-34,-26,68,164];
function mapaDeLuz(blocos){
  const c=document.createElement("canvas"),k=4;c.width=AREA[2]*k;c.height=AREA[3]*k;const x=c.getContext("2d");x.fillStyle="#000";x.fillRect(0,0,c.width,c.height);
  const P=(X,Y)=>[(X-AREA[0])*k,(Y-AREA[1])*k];x.globalCompositeOperation="lighter";
  // Verde: escurece o chão junto das paredes.
  x.shadowBlur=6;x.shadowColor="#0f0";x.fillStyle="#0f0";for(const [X,Y,a,b] of blocos){const [u,v]=P(X-a/2,Y-b/2);x.fillRect(u,v,a*k,b*k)}x.shadowBlur=0;
  const luz=(X,Y,R,f)=>{const [u,v]=P(X,Y),g=x.createRadialGradient(u,v,0,u,v,R*k);g.addColorStop(0,`rgba(255,0,0,${f})`);g.addColorStop(.22,`rgba(255,0,0,${f*.62})`);g.addColorStop(.55,`rgba(255,0,0,${f*.17})`);g.addColorStop(1,"rgba(255,0,0,0)");x.fillStyle=g;x.fillRect(u-R*k,v-R*k,2*R*k,2*R*k)};
  for(const [X,Y] of POSTES)luz(X+2.3,Y,11,.80);
  luz(10.6,55.2,8.5,.95);luz(13,56,6,.5);luz(-1.2,125.2,5,.7);luz(6.6,88,9,.75);luz(27,66,9,.6);
  return c;
}
export async function criarCidade(gl,mundo,telas,respiro=async()=>{}){
  const g=new Malha(),r=sorteio(26),blocos=[];corpoBase=corpo();
  const por=(x,y,ang,o)=>{const w=o.w??7,f=o.f??8;let H;g.em(pose([x,y,0],[0,0,ang]),()=>{H=casa(g,r,o)});
    const c=Math.abs(Math.cos(ang))>.5,s=c?Math.sign(Math.cos(ang)):Math.sign(Math.sin(ang));blocos.push(c?[x,y+s*f/2,w,f]:[x-s*f/2,y,f,w]);return H};
  // Chão, meio-fio caiado e calçadas.
  g.tipo=4;for(let i=-6;i<6;i++)for(let j=-6;j<22;j++){const a=i*16,b=j*16;g.face([[a,b,0],[a+16,b,0],[a+16,b+16,0],[a,b+16,0]],["808080",.9,0],0,4)}g.tipo=0;
  for(const s of [-1,1])for(const [a,b] of [[-1.3,47.4],[54.6,117.4]]){g.caixa([s*4.55,(a+b)/2,.07],[1.7,b-a,.16],undefined,["9a948a",.95,0]);g.caixa([s*3.66,(a+b)/2,.085],[.14,b-a,.19],undefined,CLARO)}
  for(const [y,s] of [[-1.05,1],[47.0,-1],[55.2,1]])g.caixa([14,y,.07],[20.4,1.5,.16],undefined,["9a948a",.95,0]);
  // Primeira fila: a casa de quem pede.
  por(9.4,.6,0,{w:7.8,f:8,n:2,cor:"d98b3a",tijolo:false,teto:"laje",garagem:false});await respiro();por(17.6,.6,0,{w:8,f:8,n:2,cor:"6f9fa0",tijolo:false,teto:"laje",garagem:true});await respiro();por(26.4,1,0,{w:8,f:8,n:1,teto:"telha",tijolo:false});
  await respiro();
  // Lado direito da rua até o cruzamento.
  for(const [y,w,o] of [[13.2,7,{n:1,teto:"telha",cor:"e6cf9b",tijolo:false}],[20.6,7,{n:2,teto:"laje"}],[28.0,7,{n:1,teto:"zinco",cor:"b7c4a4",tijolo:false}]]){por(5.5,y,-PI/2,{w,f:8,...o});await respiro()}
  // Lado esquerdo: mercadinho, CT, barbearia e casas.
  por(-5.5,3.4,PI/2,{w:8,f:9,n:2,cor:"d9b9a0",teto:"laje",tijolo:false});
  g.em(pose([-5.5,3.4,0],[0,0,PI/2]),()=>{placa(g,"mercado",[1.2,-.16,2.95],4.4,.62);g.caixa([1.2,-.75,2.5],[5,1.5,.06],[.24,0,0],["e0a51e",.7,0])});
  por(-5.5,12,PI/2,{w:7,n:1,teto:"telha",cor:"7d93b5",tijolo:false});await respiro();por(-5.5,19.6,PI/2,{w:7,n:2,teto:"laje",tijolo:true});await respiro();por(-5.5,27,PI/2,{w:6.8,n:1,teto:"zinco",cor:"e8e0cf",tijolo:false});
  g.em(pose([-5.5,27,0],[0,0,PI/2]),()=>placa(g,"dindin",[2.0,-.08,1.35],1.5,.42,.2));
  await respiro();
  por(-5.5,37.4,PI/2,{w:11,f:11,n:2,cor:"23282f",teto:"laje",tijolo:false,garagem:false});
  g.em(pose([-5.5,37.4,0],[0,0,PI/2]),()=>{placa(g,"ct",[0,-.18,3.15],7.6,1.0,.8);for(const x of [-2.4,2.4]){g.tubo([[x,-.9,2.55],[x,-.9,2.15]],[.02,.02],FERRO,0,5);g.tubo([[x,-.9,2.15],[x,-.9,1.0]],[.19,.19],["8c1b0a",.5,0],0,14)}});
  // Mural com o logo na empena do CT, de frente para quem vem pela rua.
  g.em(pose([-10.9,31.88,.75]),()=>{for(const d of [LOGO.G,LOGO.T])g.chapa(contorno(d,452),{k:4.1,x:-1.87,esp:.10,ch:.02,frente:["ffa23e",.7,0],tipo:11})});
  por(-5.5,60.4,PI/2,{w:8.4,n:2,cor:"6f9fa0",teto:"laje",tijolo:false});g.em(pose([-5.5,60.4,0],[0,0,PI/2]),()=>{placa(g,"barba",[1.4,-.16,2.95],4.2,.62);g.tubo([[-2.8,-.32,1.3],[-2.8,-.32,2.3]],[.12,.12],["e8e2d4",.3,0],0,12)});
  por(-5.5,68.6,PI/2,{w:7,n:1,teto:"telha",cor:"d6a13c",tijolo:false});await respiro();por(-5.5,76.4,PI/2,{w:7.4,n:3,teto:"laje",tijolo:true});await respiro();por(-5.5,84.4,PI/2,{w:7,n:1,teto:"zinco"});
  g.em(pose([-5.5,84.4,0],[0,0,PI/2]),()=>placa(g,"celular",[1.6,-.08,2.25],2.9,.42,.4));
  await respiro();
  por(-5.5,92,PI/2,{w:7,n:2,teto:"laje",cor:"d9b9a0",tijolo:false});await respiro();por(-5.5,112,PI/2,{w:8,n:2,teto:"laje",cor:"b7c4a4",tijolo:false});
  // Igrejinha recuada, com a cruz no alto.
  g.em(pose([-12,102,0],[0,0,PI/2]),()=>{const b=["f0ebdf",.9,0],q=["2d5c9e",.8,0];g.caixa([0,5,2.4],[6,10,4.8],undefined,b);g.tipo=6;for(const s of [-1,1])g.caixa([s*1.7,5,5.55],[4.0,10.6,.12],[0,s*.42,0],["b4512c",.9,0,.085]);g.tipo=0;
    g.face([[-3,0,4.8],[3,0,4.8],[0,0,6.4]],b,0,0);g.caixa([0,.6,4.6],[2.3,2.2,9.2],undefined,b);g.tubo([[0,.6,9.2],[0,.6,11.4]],[1.55,.03],q,0,4);
    g.caixa([0,.6,12.0],[.13,.13,1.5],undefined,["f4d79a",.4,.6]);g.caixa([0,.6,12.25],[.78,.13,.13],undefined,["f4d79a",.4,.6]);
    g.caixa([0,-.55,1.35],[1.4,.12,2.7],undefined,MADEIRA);g.tipo=1;g.caixa([0,-.52,6.9],[.8,.1,1.5],undefined,["8aa0b5",.1,0,.05]);g.tipo=0});
  blocos.push([-17,102,10,6]);
  // Pracinha em frente à lanchonete.
  g.caixa([13.2,39.4,.06],[15.6,13,.14],undefined,["a3907a",.95,0]);for(const [x,y] of [[7.2,35.4],[19.4,35.4],[19.6,43.2]]){g.caixa([x,y,.33],[1.7,.42,.08],undefined,MADEIRA);for(const s of [-1,1])g.caixa([x+s*.7,y,.18],[.08,.4,.32],undefined,CONCRETO)}
  // Lanchonete na esquina.
  g.em(pose([11.4,56.2,0]),()=>lanchonete(g,r));blocos.push([11.4,60.9,11.4,5]);await respiro();por(23.2,56.4,0,{w:8,f:8,n:2,teto:"laje",cor:"7d93b5",tijolo:false});
  await respiro();
  // Campinho de terra com traves, e a fila de casas atrás dele.
  for(const y of [66.9,86.1]){const T=["ded8cb",.8,0];for(const s of [-1,1])g.tubo([[17+s*1.9,y,0],[17+s*1.9,y,2.1]],[.05,.05],T,0,8);g.tubo([[15.1,y,2.1],[18.9,y,2.1]],[.05,.05],T,0,8)}
  bola(g,()=>0,[14.6,74.2,.13],.13,"f1ede2",1,0);g.tubo([[27.6,65.5,0],[27.6,65.5,8]],[.12,.09],["9b968c",.9,0],0,8);g.tipo=7;g.caixa([27.2,65.7,8],[.9,.5,.25],[0,0,.6],["ffe2b4",.9,1,1]);g.tipo=0;
  for(const [x,w,o] of [[9.4,7.6,{n:2,cor:"c9563a",teto:"laje",tijolo:false}],[17.4,8,{n:2,tijolo:true,teto:"laje"}],[25.8,8,{n:1,cor:"e6cf9b",teto:"telha",tijolo:false}]]){por(x,91.4,0,{w,f:8,...o});await respiro()}
  // Bandeira alvinegra na laje.
  g.tubo([[6.4,92.4,5.7],[6.4,92.4,9.6]],[.045,.03],FERRO,0,6);for(let i=0;i<7;i++)for(let k=0;k<6;k++){const a=x=>Math.sin(x*1.5)*.16,z=9.5-i*.19;g.face([[6.45+k*.36,92.4+a(k),z-.19],[6.81+k*.36,92.4+a(k+1),z-.19],[6.81+k*.36,92.4+a(k+1),z],[6.45+k*.36,92.4+a(k),z]],[i%2?"f1efe8":"0b0b0c",.9,0],0,0)}
  for(const [y,o] of [[103.5,{w:7,n:1,teto:"telha",cor:"d98b3a",tijolo:false}],[111.6,{w:7.4,n:2,teto:"laje",cor:"e8e0cf",tijolo:false}]]){por(5.5,y,-PI/2,o);await respiro()}
  await respiro();
  // Casa de quem recebe: janela sem vidro, com o quarto de estudo aceso.
  g.em(pose([-.6,126.2,0]),()=>{const m=["d9a45c",.9,0],w=9,f=7,H=3;
    const L0=(x,y,z,a)=>{const c=Math.cos(a),n=Math.sin(a);g.face([[x,y,z],[x+c*.16-n*.035,y+n*.16+c*.035,z+.10],[x+c*.30,y+n*.30,z+.05],[x+c*.16+n*.035,y+n*.16-c*.035,z+.10]],[["4d6e2c","3d5a24","5f8436"][(a*5|0)%3],.8,0],0,10)};
    for(const [x,z,a,b] of [[-3.35,1.5,2.3,3],[2.9,1.5,3.2,3],[-1.0+.5,.45,2.4+1.2,.9],[-1.0+.5,2.72,3.6,.56]])g.caixa([x,.1,z],[a,.2,b],undefined,m);
    g.caixa([-w/2+.1,f/2,1.5],[.2,f,3],undefined,m);g.caixa([w/2-.1,f/2,1.5],[.2,f,3],undefined,m);g.caixa([0,f-.1,1.5],[w,.2,3],undefined,m);
    g.tipo=6;for(const s of [-1,1])g.caixa([0,f/2+s*2.05,H+.92],[w+.9,4.5,.12],[-s*.40,0,0],["b4512c",.9,0,.085]);g.tipo=0;for(const s of [-1,1])g.face([[s*w/2,0,H],[s*w/2,f,H],[s*w/2,f/2,H+1.5]],m,0,0);
    g.caixa([3.0,-.04,1.08],[1.05,.1,2.16],undefined,["2f5d50",.6,0]);g.caixa([3.0,-.4,2.4],[1.6,.9,.08],undefined,CONCRETO);
    for(const [x,z,a,b] of [[-2.28,1.66,.09,1.6],[1.28,1.66,.09,1.6],[-.5,.87,3.65,.09],[-.5,2.46,3.65,.09]])g.caixa([x,-.02,z],[a,.16,b],undefined,BRANCO);
    g.caixa([-.5,-.24,.70],[3.3,.30,.24],undefined,MADEIRA);for(let i=0;i<13;i++){const x=-2.0+i*.25,z=.86+r()*.08;const c=[x,-.24+(r()-.5)*.12,z],R=.12+r()*.05;bola(g,r,c,R*.8,"22381a",.9);folhas(g,r,c,R,["4d6e2c","5f8436","3d5a24"],34,.022);if(i%2)for(let k=0;k<3;k++)g.caixa([x+(r()-.5)*.2,-.38-r()*.05,z+.03+r()*.10],[.05,.03,.05],[r(),r(),r()],[["f0a81f","d8481a","f3e6cf"][k],.8,0])}
    for(const [x,h] of [[2.12,.62],[3.86,.80]]){g.tubo([[x,-.50,0],[x,-.50,.34],[x,-.50,.38]],[.17,.23,.24],["8a3d1c",.85,0],0,18);for(let k=0;k<22;k++){const a=k*2.4,d=.10+(k%5)*.05,z=.42+h*(k/22);L0(x+Math.cos(a)*d,-.50+Math.sin(a)*d,z,a)}}
    g.tipo=7;g.caixa([2.18,-.12,2.02],[.13,.12,.20],undefined,["ffd9a0",.9,1,.9]);g.tipo=0;g.caixa([2.18,-.12,2.15],[.18,.20,.05],undefined,ESCURO);
    // O quarto de estudo: a parede clara segura a luz e tudo aparece contra ela.
    const luz=(c,f)=>[c,.9,1,f],L=(f,...a)=>{g.tipo=7;f(...a);g.tipo=0},cx=(...a)=>L((p,t,m,q)=>g.caixa(p,t,q,m),...a);
    cx([0,3.2,1.6],[8.6,.06,2.9],luz("ffc27a",.36));cx([0,3.15,1.02],[8.6,.05,.10],luz("8a4a22",.10));
    // Prateleira com livros e um troféu de papel, desenhos presos na parede e bandeirinhas.
    cx([-1.42,3.02,1.86],[1.30,.26,.045],luz("7a4524",.16));
    for(let i=0,x=-2.02;i<11;i++){const w=.055+(i*7%5)*.011,h=.27+(i*5%4)*.028,t=i===7?.24:0;cx([x+w/2+(t?.05:0),3.0,1.885+h/2],[w,.18,h],luz(["b5371c","20457f","d99a26","2f6b58","e9ddc2","8a3b1a","1d2d52","c9563a","d99a26","20457f","2f6b58"][i],.20),[0,t,0]);x+=w+(t?.13:.006)}
    for(const [x,z,q,f] of [[.30,1.98,-.05,0],[.74,2.10,.06,1],[.72,1.66,-.03,2]]){const M=pose([x,3.14,z],[0,q,0]);g.em(M,()=>{cx([0,0,0],[.34,.02,.26],luz("fff3da",.52));
      if(f===0){cx([0,-.02,-.05],[.14,.01,.10],luz("e07a26",.34));L(()=>g.face([[-.09,-.025,0],[.09,-.025,0],[0,-.025,.08]],luz("a83216",.30),0))}
      else if(f===1){L(()=>g.tubo([[-.02,-.012,.01],[-.02,-.026,.01]],[.062,.062],luz("f0a81f",.46),0,18));for(let i=0;i<8;i++)cx([-.02+Math.cos(i*PI/4)*.090,-.02,.01+Math.sin(i*PI/4)*.090],[.035,.01,.010],luz("f0a81f",.46),[0,-i*PI/4,0])}
      else{cx([0,-.02,-.02],[.20,.01,.05],luz("d8481a",.34));cx([-.01,-.02,.02],[.11,.01,.04],luz("20457f",.26));for(const w of [-.06,.06])L(()=>g.tubo([[w,-.012,-.05],[w,-.030,-.05]],[.024,.024],luz("17181b",.05),0,12))}});}
    for(let i=0;i<9;i++){const x=-2.25+i*.44,z=2.52-.16*(1-((i-4)/4)**2);L(()=>g.face([[x-.10,2.6,z],[x,2.6,z-.19],[x+.10,2.6,z]],luz(["d8481a","f0e2c4","20457f","e9a51f"][i%4],.30),0))}
    // Cortina azul com dobras, recolhida dos dois lados.
    for(const q of [-1,1])for(let i=0;i<9;i++){const x=-.5+q*(1.90-i*.062),y=.34+(i%2)*.05,X=x-q*.062,Y=.34+((i+1)%2)*.05,d=q*.010*i,D=q*.010*(i+1),v=[[x,y,.80],[X,Y,.80],[X+D,Y,2.50],[x+d,y,2.50]];
      L(()=>g.face(q<0?v:v.reverse(),luz(i%2?"24508f":"1a3b6c",i%2?.17:.10),0))}
    // Mesa: livros, globo no suporte, letras de montar, caderno, lápis, o carrinho e a luminária.
    g.caixa([-.5,1.5,.88],[3.5,.9,.06],undefined,MADEIRA);cx([-.5,1.055,.885],[3.5,.02,.05],luz("7a4524",.14));cx([-.5,1.5,.912],[3.46,.86,.004],luz("b06a34",.17));
    for(const [i,w,h,c] of [[0,.44,.060,"20457f"],[1,.40,.050,"e9ddc2"],[2,.42,.065,"b5371c"]])cx([-1.78,1.42,.945+[0,.055,.115][i]],[w,.28,h],luz(c,.20),[0,0,[.06,-.10,.04][i]]);
    g.em(pose([-1.76,1.42,1.092]),()=>{L(()=>{g.em(pose([0,0,.21],[PI/2,0,.4]),()=>{const n=14,p=[];for(let i=0;i<=n;i++){const t=i/n*PI;p.push([Math.sin(t)*.125,Math.cos(t)*.125])}g.torno(p,luz("3f7fb0",.30),0,26,7)});
      const arco=[];for(let i=0;i<=16;i++){const t=-.35+i/16*(PI+.7);arco.push([Math.sin(t)*.150,0,.21+Math.cos(t)*.150])}g.tubo(arco,arco.map(()=>.008),luz("d9a23c",.34),0,6)});
      g.tubo([[0,0,.0],[0,0,.02],[0,0,.062]],[.085,.075,.012],["2a1a10",.5,.2],0,18)});
    for(const [ch,x,c,q] of [["A",-1.44,"d8481a",.10],["E",-1.25,"20457f",-.08],["I",-1.09,"e9a51f",.12],["O",-.99,"2f6b58",-.05],["U",-.80,"d8481a",.09]])g.em(pose([x,1.38,.915],[0,0,q]),()=>L(()=>g.chapa(glifo(ANTON,ch),{k:.24,esp:.07,ch:.007,frente:luz(c,.30),lado:luz(c,.13)})));
    g.em(pose([-.34,1.36,.918],[0,0,.10]),()=>{cx([0,0,.008],[.46,.32,.016],luz("fff6e4",.50));cx([-.235,0,.016],[.02,.30,.030],luz("4a4d55",.10));for(let i=0;i<5;i++)cx([.02,-.11+i*.055,.0175],[.34,.004,.002],luz("7f9cc4",.30));L(()=>g.tubo([[.05,-.12,.030],[.21,.08,.030]],[.010,.010],luz("e9a51f",.42),0,8))});
    L(()=>g.tubo([[.18,1.62,.915],[.18,1.62,1.045]],[.052,.058],luz("2f6b58",.22),0,18));for(const [a,b,c] of [[-.02,.012,"e9a51f"],[.02,-.01,"d8481a"],[.004,.02,"24508f"],[-.012,-.02,"e9ddc2"]])L(()=>g.tubo([[.18+a*.6,1.62+b*.6,.93],[.18+a*2.2,1.62+b*2,1.17]],[.008,.008],luz(c,.34),0,6));
    g.em(pose([.44,1.30,.918],[0,0,2.0],.075),()=>carroParado(g,r,0,-2.2,0,"ee6a1c"));
    g.tubo([[.92,1.62,.915],[.92,1.62,.940]],[.125,.115],ESCURO,0,24);g.tubo([[.92,1.62,.94],[.99,1.62,1.34],[.66,1.58,1.66]],[.013,.013,.013],["d9a23c",.3,.6],0,8);
    L(()=>g.tubo([[.70,1.585,1.69],[.655,1.575,1.64],[.555,1.545,1.52]],[.030,.050,.150],luz("d8481a",.26),0,26));L(()=>g.tubo([[.590,1.552,1.560],[.540,1.538,1.500]],[.060,.060],luz("fff4d8",1),0,18))});
  blocos.push([-.6,129.7,9,7]);await respiro();por(8.6,126.4,0,{w:8,n:2,teto:"laje",tijolo:true});await respiro();por(17,126.4,0,{w:7,n:1,teto:"telha"});await respiro();por(-9.6,126.4,0,{w:7.6,n:2,teto:"laje",cor:"6f9fa0",tijolo:false});await respiro();por(-18.4,126.4,0,{w:8,n:1,teto:"telha"});
  await respiro();
  // Quarteirões de trás.
  for(let y=-4;y<150;y+=9.6)for(const x of [-21,-30.5,-40,-49.5,31.5,41,50.5,60]){
    if(Math.abs(y-51)<5||(x<-14&&x>-26&&y>94&&y<112)||(x===-21&&y>30&&y<44)||r()<.10)continue;
    por(x+r()*1.4,y+r()*1.2,r()<.5?0:r()<.5?PI/2:-PI/2,{w:6.6+r()*1.6,f:7+r(),n:1+(r()*2.4|0),perto:false,flancos:[r()<.5?-1:1]});await respiro();
  }
  for(let y=11;y<118;y+=9.8)if(!(y>26&&y<92)){por(20+r()*2,y,r()<.5?0:-PI/2,{w:7,n:1+(r()*2|0),perto:false,flancos:[-1]});await respiro()}
  // Árvores: ipê amarelo na rua e mangueira nos quintais.
  for(const [x,y,h,c] of [[-4.7,-9.5,6.4,"f0b414"],[20.4,38.6,5.8,"f0b414"],[5.0,86.4,5.8,"f0b414"],[-4.7,96.6,5.6,"3d5a24"],[-7.4,107,6.2,"f0b414"],[25,-6,6,"3d5a24"],[29.4,80,7,"3d5a24"],[29,72,6,"335022"],[-14,17,6.6,"3d5a24"],[-15.5,50,6.6,"335022"],[-8,121,5.4,"f0b414"],[22,12,6,"335022"],[21,104,6.4,"3d5a24"],[3,-14.5,5.4,"3d5a24"]]){arvore(g,r,x,y,h,c);await respiro()}
  for(const [x,y] of POSTES){poste(g,x,y);await respiro()}
  for(const [x,y,a,c] of [[-2.7,6.6,0,"d8d5cc"],[2.75,31,PI,"1f4d86"],[-2.7,46,0,"7a1a12"],[-2.7,79.5,0,"3a3f45"],[2.75,100.5,PI,"d9a21c"]]){carroParado(g,r,x,y+(a?2.2:-2.2),a,c);await respiro()}
  // Lombada no meio do caminho.
  for(let i=0;i<9;i++)g.caixa([-3.1+i*.78,70.5,.05],[.78,.75,.10],undefined,i%2?["1a1a1c",.9,0]:["d9a21c",.8,0]);
  await respiro();
  // Morro ao fundo, cheio de casas acesas.
  const luzes=[];{const N=90,ini=g.p.length/3;for(let i=0;i<=N;i++){const a=-1.25+2.5*i/N,d=330,h=16+13*Math.sin(a*3.1+.6)+7*Math.sin(a*8.3)+3*Math.sin(a*21);for(const [k,z] of [[.62,-2],[.80,h*.55],[1,h],[1.15,-2]])g.ponto([Math.sin(a)*d*k,40+Math.cos(a)*d*k,z],uni([-Math.sin(a),-Math.cos(a),1.2]),["2a2622",1,0])}
    for(let i=0;i<N;i++)for(let k=0;k<3;k++){const b=ini+i*4+k;g.i.push(b,b+4,b+5,b,b+5,b+1)}
    for(let i=0;i<520;i++){const a=-1.1+2.2*r(),k=.66+.32*Math.sqrt(r()),h=16+13*Math.sin(a*3.1+.6)+7*Math.sin(a*8.3)+3*Math.sin(a*21),z=k<.8?mix(-2,h*.55,(k-.62)/.18):mix(h*.55,h,(k-.8)/.2);
      const q=.35+r()*.6;luzes.push([Math.sin(a)*330*k,40+Math.cos(a)*330*k,z+1.4,.75+r()*.8,q,q*(.50+r()*.25),q*.20,0])}}
  for(const [x,y] of POSTES)luzes.push([x+2.28,y,7.5,3.3,.95,.48,.16,1]);
  luzes.push([9.9,56.6,3.2,3.8,.62,.32,.11,1],[27.2,65.6,8,3.4,.8,.62,.42,1]);
  const M=g.gpu(gl),total=g.i.length/3;
  await respiro();
  const sombra=mundo.sombrear([[M]],{sol:SOL,centro:[8,46,2],meia:[70,46],fundo:150});
  await respiro();const placas=textura(gl,atlas());await respiro();const luz=textura(gl,mapaDeLuz(blocos),{mip:false});await respiro();
  const pal=[letreiro("PEDIU.",5.4),letreiro("CHEGOU.",4.6),letreiro("SAIU.",5.6)].map(m=>m.gpu(gl)),fone=aparelho(5).gpu(gl);await respiro();
  const carro=corpoBase.gpu(gl),rd=roda().gpu(gl);await respiro();const fr=freioDaRoda().gpu(gl);await respiro();
  const lum=new Malha();placa(lum,"pede",[0,-.075,1.51],.60,.20,.42);lum.em(pose([0,0,0],[0,0,PI]),()=>placa(lum,"pede",[0,-.075,1.51],.60,.20,.42));lum.em(pose([0,1.80,0]),()=>{});const lumM=lum.gpu(gl);
  const pl=new Malha();placa(pl,"placa",[0,-.055,.545],.40,.12,.25);pl.em(pose([0,-.01,.845]),()=>{for(const d of [LOGO.G,LOGO.T])pl.chapa(contorno(d,452),{k:.13,x:-.059,esp:.02,ch:.003,frente:["e9edf0",.2,1]})});const plM=pl.gpu(gl);
  // Fios com barriga e as descidas para as casas.
  const fios=[],alto=(x,y,s)=>[x+s,y,8.84];
  for(let i=0;i<POSTES.length-1;i++){const [a,b]=[POSTES[i],POSTES[i+1]];for(const s of [-.85,0,.85])fios.push({ps:curva(alto(...a,s),alto(...b,s),.55),larg:.022});
    for(let k=0;k<4;k++)fios.push({ps:curva([a[0]+.12,a[1],6.5-k*.24],[b[0]+.12,b[1],6.5-k*.22],.5+k*.16+r()*.3),larg:k%2?.045:.028})}
  for(const [x,y] of POSTES)for(const [tx,dy,z] of [[5.6,3.2,5.4+r()],[-5.6,4,3.4+r()*2],[5.6,-2.4,3.0+r()*2]])fios.push({ps:curva([x,y,6.4],[tx,y+dy,z],.35),larg:.02});
  const rota=[...curva([13,-9.4,5.5],[5.8,.7,6.3],-1.2,12),...curva([5.8,.7,6.3],[-3.75,12,8.84],.35,12).slice(1),...curva([-3.75,12,8.84],[-3.75,26,8.84],.55,12).slice(1),...curva([-3.75,26,8.84],[-3.75,40,8.84],.55,12).slice(1),...curva([-3.75,40,8.84],[6.1,56,4.2],.5,14).slice(1),...curva([6.1,56,4.2],[9.4,57.4,1.5],-.3,8).slice(1)];
  const fio=fitas(gl,fios),trilha=fitas(gl,[{ps:rota,larg:.42}]),LR=comp(rota);
  const naRota=s=>{let k=0;while(k<rota.length-2){const l=Math.hypot(...sub(rota[k+1],rota[k]));if(s<=l)break;s-=l;k++}const l=Math.hypot(...sub(rota[k+1],rota[k]))||1;return rota[k].map((v,i)=>mix(v,rota[k+1][i],lim(s/l)))};
  // O carro sai da frente da lanchonete, dobra a esquina e sobe a rua.
  const via=[[9.6,53.0],[6.4,52.9],[4.0,53.2],[2.5,54.6],[1.85,57],[1.75,61],[1.75,74],[1.75,88],[1.75,102],[1.75,112],[.9,117.4],[-.6,120.3]].map(([x,y])=>[x,y,0]);
  const LV=[0];for(let i=1;i<via.length;i++)LV.push(LV[i-1]+Math.hypot(...sub(via[i],via[i-1])));
  const catmull=(t)=>{const s=lim(t)*LV.at(-1);let i=0;while(i<via.length-2&&s>LV[i+1])i++;const u=(s-LV[i])/(LV[i+1]-LV[i]),a=via[Math.max(0,i-1)],b=via[i],c=via[i+1],d=via[Math.min(via.length-1,i+2)];
    return [0,1].map(k=>.5*((2*b[k])+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(3*b[k]-a[k]-3*c[k]+d[k])*u*u*u))};
  const posCarro=t=>{const a=catmull(t),b=catmull(Math.min(1,t+.004)),c=catmull(Math.max(0,t-.004)),d=[b[0]-c[0],b[1]-c[1]];return {p:a,ang:Math.atan2(-d[0],d[1]),dir:uni([...d,0])}};
  const andar=x=>x<.5?2*x*x*.9+x*.1:1-(2*(1-x)**2*.9+(1-x)*.1);
  const texTela=[];for(const i of telas){await respiro();texTela.push(textura(gl,i))}
  return {total,pecas:{carro,rd,fr,plM,placas},quadro(E){desenhar(E)}};

  function desenhar({p,ini=1,tela=1.6,ponteiro=[0,0],veu=0,desvio=0,cam}){
    const P0=lim((p-.535)/(.90-.535)),atras=posCarro(andar(lim(P0-.045)));const P={...roteiro(p,ini,tela,atras),...cam},noite=P.noite,cor=mistura(P.dia),pc=lim((p-.535)/(.90-.535)),tc=andar(pc),K=posCarro(tc);
    const s=lim((p-.105)/(.40-.105)),cab=suave(0,1,s)*.35*LR+s*.65*LR,B=pose([...K.p,0],[0,0,K.ang]),freia=suave(.86,.90,p);
    const farol=noite*suave(.50,.54,p),cf=ap(B,[0,4.4,.62]);
    const olho=[P.olho[0]+ponteiro[0]*.35,P.olho[1],P.olho[2]-ponteiro[1]*.22];
    mundo.comecar({olho,alvo:P.alvo,fov:P.fov,desvio:[desvio,0],sol:SOL,solCor:cor.sol,hor:cor.hor,zen:cor.zen,ceuA:cor.ceu,chao:cor.chao,noite,nevoa:cor.nevoa,exp:cor.exp,frente:P.frente,
      veu:p>.9?[...PAPEL,suave(.974,.999,p)]:[...LARANJA,veu],lado:[tela>1&&p<.9?1:0,.74],sombra,placa:placas,mapa:luz,mapaArea:[AREA[0],AREA[1],1/AREA[2],1/AREA[3]],farol:[...cf,1,...uni([K.dir[0],K.dir[1],-.055]),7.5*farol]});
    mundo.malha(M);
    const alta=tela>1;
    // Letreiros: em tela em pé encolhem e sobem, para caber por cima do celular.
    mundo.malha(pal[0],alta?pose([13.4,4.2,7.45]):pose([13,3,7.9],[0,0,0],.50));mundo.malha(pal[1],alta?pose([12.6,60,4.85]):pose([12.4,59,5.7],[0,0,0],.45));if(p>.49)mundo.malha(pal[2],alta?pose([15.4,95,7.35]):pose([11.6,95,7.7],[0,0,0],.62));
    mundo.malha(fone,pose([FONE1[0],FONE1[1],.05],[.03,0,alta?-.10:0]),[texTela[0]]);
    mundo.malha(fone,pose([alta?FONE2[0]:12.4,FONE2[1],.05],[.03,0,alta?-.22:0]),[texTela[1],texTela[2],suave(.455,.475,p)]);
    if(p>.49)mundo.malha(fone,pose([FONE3[0],FONE3[1],.05],[.03,0,alta?-.06:.10]),[texTela[3]]);
    mundo.malha(carro,B);mundo.malha(lumM,mul(B,pose([0,1.80,0])));mundo.malha(plM,B);
    const rot=-tc*LV.at(-1)/RAIO;for(const [x,y] of RODAS){const R=mul(B,pose([x,y,RAIO],[0,0,x>0?0:PI]));mundo.malha(fr,mul(R,pose([0,0,0],[0,0,0])));mundo.malha(rd,mul(R,pose([0,0,0],[x>0?rot:-rot,0,0])))}
    mundo.ceu();mundo.fios(fio);
    if(s>0&&p<.5)mundo.fios(trilha,1,[cab,.16,1.5*(1-suave(.42,.5,p)),0]);
    const at=(q)=>ap(B,q),br=[];
    if(s>0&&s<1){const c=naRota(cab);br.push([...c,2.4,1.5,.8,.34,0],[...c,.8,1.6,1.2,.8,0])}
    if(farol>0){for(const x of [-.56,.56])br.push([...at([x,4.36,.60]),1.5,farol*1.1,farol*.95,farol*.72,0]);const v=.55+.9*freia;for(const x of [-.5,.5])br.push([...at([x,-.05,.74]),1.5,farol*v,farol*.10*v,farol*.04*v,0]);br.push([...at([0,1.8,1.52]),1.1,farol*.42,farol*.30,farol*.20,0])}
    // De longe a janela inteira brilha. De perto fica só a luminária.
    const perto=suave(.90,.955,p),jan=1-perto;br.push([-1.1,126,1.7,2.6,.55*jan,.33*jan,.14*jan,0],[-.04,127.72,1.53,.9,.62*noite,.42*noite,.20*noite,0],[1.58,126.0,2.02,1.3,.50*noite,.30*noite,.13*noite,0]);
    mundo.brilhos([...luzes.map(l=>l[7]?l:[l[0],l[1],l[2],l[3],l[4]*noite,l[5]*noite,l[6]*noite,0]),...br]);
  }
}
const SOL=[-.62,.70,.27],LARANJA=[.722,.212,.047];
export const PAPEL=[.955,.925,.865];
// Roteiro de cor: poente, lusco-fusco e noite.
const TONS=[
  {sol:[6.4,2.35,.70],hor:[1.02,.33,.085],zen:[.075,.10,.24],ceu:[.25,.21,.33],chao:[.26,.11,.05],nevoa:.0046,exp:.94},
  {sol:[.75,.20,.07],hor:[.42,.13,.09],zen:[.022,.036,.105],ceu:[.105,.105,.20],chao:[.07,.032,.022],nevoa:.0050,exp:1.12},
  {sol:[.02,.01,.01],hor:[.060,.040,.066],zen:[.004,.008,.026],ceu:[.030,.038,.080],chao:[.014,.010,.012],nevoa:.0042,exp:1.32}];
function mistura(d){const i=d<1?0:1,t=d-i,a=TONS[i],b=TONS[i+1];return Object.fromEntries(Object.keys(a).map(k=>[k,Array.isArray(a[k])?a[k].map((v,j)=>mix(v,b[k][j],t)):mix(a[k],b[k],t)]))}
// Câmera: [p, olho, alvo, abertura]. Entre as paradas ela nunca freia de vez.
const LARGA=[
  [-1,[22,-58,30],[7,6,4],.62],[-.35,[17,-31,9.5],[11.5,2,4.4],.60],[0,[13.2,-22.6,4.0],[13.2,-4,4.9],.62],[.09,[13.0,-21.6,4.2],[13.0,-4,5.0],.62],
  [.17,[6.4,-14.5,9.6],[-1.5,12,8.0],.70],[.25,[.6,3.5,11.0],[-2.6,30,7.4],.74],[.33,[.8,22,9.6],[3.6,47,5.4],.72],
  [.42,[11.2,38.4,4.3],[12.2,56,4.7],.66],[.525,[10.8,39.2,4.0],[11.6,56,4.4],.66],
  [.60,[.5,-6.4,2.0],[0,6,1.0],.80,1],[.67,[-.9,-6.6,1.75],[.8,8,1.7],.82,1],[.755,[3.4,66.5,3.0],[10.6,92,5.8],.76],
  [.83,[.2,-7.2,1.9],[0,9,1.0],.80,1],[.92,[.4,111,2.3],[-.9,126,1.9],.70],[.968,[-.80,124.3,1.74],[-.92,128.4,1.62],.66],[1,[-.94,126.98,1.56],[-.93,127.60,.92],.60]];
const ALTA=[
  [-1,[20,-60,28],[9,4,4],.80],[-.35,[14,-32,8],[12.8,0,4.6],.80],[0,[13,-22.2,3.7],[13,-4,4.7],.80],[.09,[13,-21.6,3.8],[13,-4,4.8],.80],
  [.17,[7.5,-15,9.4],[1,10,7.6],.95],[.25,[1.0,2,11.0],[-2.2,28,7.0],1.0],[.33,[1.2,21,9.8],[4.6,47,5.0],.98],
  [.42,[12.2,39.6,3.8],[12.4,56,4.7],.82],[.525,[12.2,40.2,3.7],[12.4,56,4.6],.82],
  [.60,[.3,-7.6,2.2],[0,5,1.0],.98,1],[.67,[-.4,-7.8,2.0],[.3,8,1.6],1.0,1],[.755,[6.9,65.6,3.2],[10.9,86,5.4],.90],
  [.83,[.2,-8.4,2.1],[0,9,1.1],1.0,1],[.92,[.4,110,2.4],[-.9,126,1.9],.90],[.968,[-.80,123.6,1.74],[-.92,128.4,1.60],.84],[1,[-.94,126.98,1.56],[-.93,127.60,.92],.62]];
function roteiro(p,ini,tela,carro){
  const M=pose([...carro.p,0],[0,0,carro.ang]),K=(tela>1?LARGA:ALTA).map(k=>k[4]?[k[0],ap(M,k[1]),ap(M,k[2]),k[3]]:k),x=p>0?p:-1+ini;let i=0;while(i<K.length-2&&x>K[i+1][0])i++;
  // Hermite com velocidade contínua nas paradas.
  const v=(a,b,c,d,t,ta,tb,tc,td)=>{const h=tc-tb,m0=ta===tb?0:.5*((c-b)/(tc-tb)+(b-a)/(tb-ta))*h,m1=td===tc?0:.5*((d-c)/(td-tc)+(c-b)/(tc-tb))*h,q=t*t,r=q*t;return (2*r-3*q+1)*b+(r-2*q+t)*m0+(-2*r+3*q)*c+(r-q)*m1};
  const A=K[Math.max(0,i-1)],B=K[i],C=K[i+1],D=K[Math.min(K.length-1,i+2)],t=lim((x-B[0])/(C[0]-B[0])),f=(a,b,c,d)=>v(a,b,c,d,t,A[0],B[0],C[0],D[0]);
  const dia=p<.10?0:p<.40?suave(.10,.40,p):p<.52?1:1+suave(.50,.66,p);
  return {olho:[0,1,2].map(k=>f(A[1][k],B[1][k],C[1][k],D[1][k])),alvo:[0,1,2].map(k=>f(A[2][k],B[2][k],C[2][k],D[2][k])),fov:f(A[3],B[3],C[3],D[3]),
    dia,noite:suave(.12,.46,p),frente:p<.105?-30:mix(-14,62,suave(.105,.42,p))+suave(.52,.80,p)*90};
}
export {LARANJA,arvore,poste,sorteio};
