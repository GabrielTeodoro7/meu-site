// Trajetória: uma rodovia do Cerrado antes de amanhecer. O carro laranja passa pelas placas da formação
// e segue até o sol nascer na frente dele. O clarão vira o estúdio branco do encerramento.
import {Malha,ap,mul,pose,uni} from "./malha.js?v=2";
import {fitas,textura} from "./mundo.js?v=2";
import {RAIO,RODAS} from "./carro.js?v=2";
import {arvore,poste,sorteio} from "./cidade.js?v=2";

const PI=Math.PI,lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const suave=(a,b,x)=>{const t=lim((x-a)/(b-a));return t*t*(3-2*t)};
// O chão da cidade continua para trás como estrada reta: a viagem inteira cabe nesse trecho.
const INICIO=-900,VIAGEM=400,FAIXA=1.75,VAO=25.2,TRECHO=VAO*2,FERRO=["7d848b",.4,.7],ZINCO=["9aa1a6",.45,.6];

/* Placas de rodovia, com o que está escrito na própria página. */
const VERDE="#0a5a38",CAL="#eef0ea";
function pintar(){
  const c=document.createElement("canvas");c.width=1024;c.height=1024;const x=c.getContext("2d"),areas=[];let topo=0;
  const canto=(X,Y,w,h,r)=>{x.beginPath();x.roundRect?x.roundRect(X,Y,w,h,r):x.rect(X,Y,w,h);x.fill()};
  const placa=(w,h,dentro)=>{x.fillStyle=CAL;canto(0,topo,w,h,30);x.fillStyle=VERDE;canto(8,topo+8,w-16,h-16,24);x.fillStyle=CAL;x.textBaseline="middle";dentro(topo);areas.push([topo,w,h]);topo+=h+4};
  const texto=(t,X,Y,tam,peso="bold",max=940)=>{x.font=`${peso} ${tam}px Arial,Helvetica,sans-serif`;x.fillText(t,X,Y,max)};
  const seta=(X,Y,s,ang)=>{x.save();x.translate(X,Y);x.rotate(ang);x.beginPath();for(const [a,b] of [[0,-1],[.62,-.28],[.62,.06],[.17,-.36],[.17,1],[-.17,1],[-.17,-.36],[-.62,.06],[-.62,-.28]])x.lineTo(a*s,b*s);x.fill();x.restore()};
  placa(820,150,y=>texto("CIDADE OCIDENTAL",46,y+78,72,"bold",728));
  placa(820,268,y=>{texto("ENGENHARIA",46,y+66,84);texto("DE SOFTWARE",46,y+150,84);texto("em andamento",46,y+218,46,"normal")});
  placa(820,196,y=>{texto("CIBERSEGURANÇA",46,y+74,80,"bold",728);texto("curso técnico em andamento",46,y+144,46,"normal",728)});
  placa(1024,226,y=>{["PedeON","Aprimore","LaunchControl","DEU BICHO!"].forEach((t,i)=>{const X=42+(i%2)*486,Y=y+66+(i>>1)*94;texto(t,X,Y,62,"bold",380);seta(X+430,Y,34,0)})});
  placa(820,150,y=>{texto("VAMOS CONVERSAR?",46,y+78,64,"bold",620);seta(738,y+78,40,PI/4)});
  return {c,areas};
}
// [placa, metros desde a partida, centro x, base, largura]
const PLACAS=[[0,30,7.6,2.3,5.2],[1,97,7.7,2.1,5.8],[2,164,7.7,2.2,6.0],[4,357,7.7,2.2,6.2]],PORTAL=268;
function face(g,area,x,y,z,w,luz=.30){
  const [t,W,H]=area,h=w*H/W,v0=t/1024,v1=(t+H)/1024,u=W/1024;
  g.face([[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y,z+h],[x-w/2,y,z+h]],["ffffff",.5,0,luz],0,2,[[0,v1],[u,v1],[u,v0],[0,v0]]);
  g.caixa([x,y+.06,z+h/2],[w-.3,.05,h-.2],undefined,ZINCO);return h;
}
function sinalizar(areas){
  const g=new Malha();
  for(const [i,s,x,z,w] of PLACAS){const y=INICIO+s,h=face(g,areas[i],x,y,z,w,i===4?.60:.30);for(const k of [-.32,.32])g.caixa([x+k*w,y+.14,(z+h)/2],[.13,.13,z+h],undefined,FERRO)}
  // Pórtico com os quatro projetos: o carro passa por baixo.
  const y=INICIO+PORTAL,h=face(g,areas[3],.55,y,5.55,8.6);
  for(const x of [-5.9,6.4])g.caixa([x,y+.35,3.9],[.34,.34,7.8],undefined,FERRO);
  for(const z of [5.9,7.3])g.caixa([.25,y+.35,z],[12.3,.16,.16],undefined,FERRO);
  for(let i=0;i<14;i++)g.caixa([-5.9+i*.88+.44,y+.35,6.6],[1.66,.07,.07],[0,(i%2?1:-1)*1.0,0],FERRO);
  return g;
}
// Um trecho de estrada, repetido adiante do carro: postes, defensa, balizas e o mato do Cerrado.
function trecho(semente,defensa){
  const g=new Malha(),r=sorteio(semente);
  for(const y of [VAO*.5,VAO*1.5])poste(g,-5.3,y);
  for(const x of [-3.28,3.28])g.face([[x-.06,0,.03],[x+.06,0,.03],[x+.06,TRECHO,.03],[x-.06,TRECHO,.03]],["d9d5c8",.8,0],0,0);
  if(defensa){for(const z of [.52,.70])g.caixa([4.75,TRECHO/2,z],[.05,TRECHO,.13],undefined,ZINCO);for(let y=1;y<TRECHO;y+=4.2)g.caixa([4.84,y,.40],[.10,.14,.80],undefined,FERRO)}
  else for(let y=2.1;y<TRECHO;y+=8.4){g.caixa([4.5,y,.45],[.10,.05,.90],undefined,["e4e2da",.7,0]);g.caixa([4.5,y-.03,.74],[.11,.02,.14],undefined,["b3200e",.5,0])}
  // Cerca de arame e capim alto.
  for(let y=0;y<TRECHO;y+=4.2)for(const x of [-11.5,12.5])g.caixa([x,y,.6],[.09,.09,1.2],undefined,["4a3524",.95,0]);
  for(const x of [-11.5,12.5])for(const z of [.45,.75,1.05])g.caixa([x,TRECHO/2,z],[.012,TRECHO,.012],undefined,FERRO);
  for(let i=0;i<46;i++){const s=r()<.5?-1:1,x=s*(5.6+r()*r()*22),y=r()*TRECHO,h=.35+r()*.7;for(let k=0;k<3;k++){const a=r()*PI,c=Math.cos(a)*.16,n=Math.sin(a)*.16;g.face([[x-c,y-n,0],[x+c,y+n,0],[x+(r()-.5)*.5,y+(r()-.5)*.4,h]],[["5a5a2a","6b5a2c","47501f"][k],.95,0],0,10)}}
  const lados=r()<.5?[1,-1,1]:[-1,1,-1];
  lados.forEach((s,i)=>arvore(g,r,s*(15+r()*16),4+i*TRECHO/3+r()*9,3.6+r()*2.2,r()<.30?"f0b414":"3d5a24"));
  return g;
}
// Chapadas no horizonte, em duas camadas, com o topo reto do Planalto.
function chapada(dist,alt,semente){
  const g=new Malha(),N=80,r=sorteio(semente),f=[r()*9,r()*9];
  for(let i=0;i<=N;i++){const x=mix(-1.5,1.5,i/N)*dist,u=i/N*9,h=alt*(.30+.55*suave(-.15,.25,Math.sin(u*1.3+f[0]))+.25*suave(0,.3,Math.sin(u*2.9+f[1])))*suave(0,.16,Math.abs(i/N-.5));
    for(const [q,z] of [[0,-2],[8,h],[60,h]])g.ponto([x,dist+q,z],[0,-1,.2],["231c1a",1,0])}
  for(let i=0;i<N;i++)for(let k=0;k<2;k++){const b=i*3+k;g.i.push(b,b+3,b+4,b,b+4,b+1)}
  return g;
}
// Poça de luz de cada poste, que se repete com eles, e corre pela lataria do carro.
function pocas(gl){
  const c=document.createElement("canvas");c.width=192;c.height=152;const x=c.getContext("2d"),k=192/32;x.fillStyle="#000";x.fillRect(0,0,192,152);x.globalCompositeOperation="lighter";
  for(const y of [-VAO*.5,VAO*.5,VAO*1.5]){const g=x.createRadialGradient(13*k,y*k,0,13*k,y*k,9.5*k);g.addColorStop(0,"rgba(255,0,0,.95)");g.addColorStop(.25,"rgba(255,0,0,.55)");g.addColorStop(.6,"rgba(255,0,0,.14)");g.addColorStop(1,"rgba(255,0,0,0)");x.fillStyle=g;x.fillRect(0,0,192,152)}
  const t=textura(gl,c,{mip:false,repetir:true});gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);return t;
}

// Madrugada, primeira claridade e sol na cara.
const TONS=[
  {sol:[.02,.014,.014],hor:[.060,.050,.092],zen:[.004,.008,.028],ceu:[.030,.038,.082],chao:[.014,.010,.012],nevoa:.0034,exp:1.36,noite:1},
  {sol:[.62,.24,.11],hor:[.50,.19,.15],zen:[.022,.046,.135],ceu:[.105,.110,.205],chao:[.055,.030,.026],nevoa:.0034,exp:1.16,noite:.82},
  {sol:[7.0,3.7,1.7],hor:[1.55,.74,.30],zen:[.16,.30,.60],ceu:[.40,.38,.46],chao:[.26,.14,.08],nevoa:.0030,exp:.98,noite:0}];
function claridade(d){const i=d<1?0:1,t=d-i,a=TONS[i],b=TONS[i+1];return Object.fromEntries(Object.keys(a).map(k=>[k,Array.isArray(a[k])?a[k].map((v,j)=>mix(v,b[k][j],t)):mix(a[k],b[k],t)]))}
// Câmera presa ao carro: [andamento, olho, alvo, abertura].
const LARGA=[
  [0,[-3.6,-13,4.4],[1.4,18,1.0],.64],[.10,[-2.3,-8.6,2.1],[1.9,14,1.7],.68],[.26,[-1.7,-7.4,1.5],[2.6,14,2.3],.70],[.44,[-4.4,-4.6,1.25],[1.9,9,1.4],.66],
  [.58,[-1.0,-8.4,1.0],[-.6,18,4.7],.76],[.70,[-1.2,-8.8,1.8],[.6,20,3.0],.72],[.86,[.6,-10.4,2.9],[1.5,24,2.6],.68],[1,[-.4,-19,6.2],[.2,50,-.6],.60]];
const ALTA=[
  [0,[-2.6,-15,5.0],[1.2,16,1.4],.86],[.10,[-1.2,-10.4,2.6],[1.5,14,.4],.92],[.26,[-.9,-9.4,2.0],[2.2,14,.5],.96],[.44,[-1.5,-9.2,1.9],[2.2,14,.4],.96],
  [.58,[-1.2,-10.6,1.3],[-1.1,18,2.6],1.0],[.70,[-1.2,-10.8,2.2],[-.4,20,.9],.96],[.86,[-.2,-11.6,3.0],[1.6,24,.8],.92],[1,[-1.0,-20,6.6],[-.8,50,-4.4],.86]];
function mirar(K,p){
  let i=0;while(i<K.length-2&&p>K[i+1][0])i++;
  const A=K[Math.max(0,i-1)],B=K[i],C=K[i+1],D=K[Math.min(K.length-1,i+2)],h=C[0]-B[0],t=lim((p-B[0])/h),q=t*t,r=q*t;
  const f=(a,b,c,d)=>{const m0=A===B?0:.5*((c-b)/h+(b-a)/(B[0]-A[0]))*h,m1=D===C?0:.5*((d-c)/(D[0]-C[0])+(c-b)/h)*h;return (2*r-3*q+1)*b+(r-2*q+t)*m0+(-2*r+3*q)*c+(r-q)*m1};
  return [1,2].map(k=>[0,1,2].map(j=>f(A[k][j],B[k][j],C[k][j],D[k][j]))).concat(f(A[3],B[3],C[3],D[3]));
}

export async function criarEstrada(gl,mundo,{carro,rd,fr,plM,placas:chapa},respiro=async()=>{}){
  const {c,areas}=pintar();await respiro();const atlas=textura(gl,c),mapa=pocas(gl),trechos=[];await respiro();
  for(const [s,d] of [[11,true],[29,false],[47,true],[83,false]]){trechos.push(trecho(s,d).gpu(gl));await respiro()}
  const placas=sinalizar(areas).gpu(gl),serras=[chapada(430,44,5),chapada(640,74,21)].map(g=>g.gpu(gl));await respiro();
  const chao=new Malha();chao.face([[-460,-90,0],[460,-90,0],[460,900,0],[-460,900,0]],["ffffff",.9,0],0,4);const chaoM=chao.gpu(gl);
  // Contato do carro com o asfalto.
  const pe=new Malha();pe.face(Array.from({length:20},(_,i)=>{const a=i/20*2*PI,q=Math.cos(a),n=Math.sin(a);return [Math.sign(q)*Math.abs(q)**.5*.92,2.2+Math.sign(n)*Math.abs(n)**.4*2.25,.02]}),["030304",1,0],0,0);const peM=pe.gpu(gl);
  const curva=(y,x,z)=>Array.from({length:9},(_,i)=>{const t=i/8;return [x,y+t*VAO,z-2*t*(1-t)]}),fios=[];
  for(let y=INICIO-VAO*2.5;y<INICIO+VIAGEM+320;y+=VAO)for(const s of [-.85,0,.85])fios.push({ps:curva(y,-5.3+s,8.84),larg:.024});
  const fio=fitas(gl,fios),vilas=[],r=sorteio(7);
  for(let i=0;i<90;i++){const x=(r()<.5?-1:1)*(40+r()*300),q=.25+r()*.5;vilas.push([x,410+r()*20,1+r()*r()*13,.9+r()*.9,q,q*(.55+r()*.3),q*.24])}
  gl.bindVertexArray(null);

  // O palco no DOM: título, dois marcos e a altura da viagem.
  const raiz=document.documentElement,secao=document.querySelector("#panel-conquistas"),marcos=[...secao.querySelectorAll(".marcos>div")],titulo=secao.querySelector(".track-title");
  const folha=document.createElement("style");folha.textContent=ESTILO;document.head.append(folha);
  const escrever=(el,v)=>{v=v.toFixed(3);if(el.dataset.v!==v){el.dataset.v=v;el.style.setProperty("--v",v)}};
  let ligada=false;
  return {
    // Só estica a seção enquanto ela está abaixo da tela, para nada pular na frente de quem lê.
    medir(H){
      const q=secao.getBoundingClientRect();
      if(!raiz.classList.contains("estrada")){if(q.height&&q.top>H*1.05)raiz.classList.add("estrada");return null}
      return q.top<H&&q.bottom>H*.5?lim(-q.top/Math.max(1,q.height-H),-1,1)||1e-6:null;
    },
    quadro({p,tela,ponteiro:[px,py]}){
      const alta=tela<=1,t=lim(p),s=t*VIAGEM,y=INICIO+s,B=pose([FAIXA+Math.sin(s*.021)*.12,y,0]),[o,a,fov]=mirar(alta?ALTA:LARGA,t);
      const dia=t<.52?suave(.18,.52,t)*.75:.75+suave(.52,.66,t)*.25+suave(.66,.94,t),cor=claridade(Math.min(2,dia)),clarao=suave(.90,.995,t),n=cor.noite,farol=lim(n*1.4);
      const cf=ap(B,[0,4.4,.62]),chega=lim(-p*2);
      escrever(titulo,1-suave(.80,.88,t));escrever(marcos[0],suave(.03,.09,t)*(1-suave(.40,.45,t)));escrever(marcos[1],suave(.49,.55,t)*(1-suave(.78,.84,t)));
      mundo.comecar({olho:[FAIXA+o[0]+px*.30,y+o[1],o[2]-py*.18+chega*5],alvo:[FAIXA+a[0],y+a[1],a[2]],fov,desvio:[alta?0:.16*(1-suave(.55,.62,t)*(1-suave(.64,.70,t)))*(1-suave(.84,.97,t)),0],
        sol:[.05,1,mix(-.045,.085,suave(.50,1,t))],solCor:cor.sol,hor:cor.hor,zen:cor.zen,ceuA:cor.ceu,chao:cor.chao,noite:n,nevoa:cor.nevoa,exp:cor.exp+clarao*2.2,frente:y+118,longe:1100,
        veu:[.975,.973,.969,clarao],placa:atlas,mapa,mapaArea:[-16,INICIO,1/32,1/VAO],farol:[...cf,1,...uni([0,1,-.040]),8.5*farol]});
      mundo.malha(chaoM,pose([0,y,0]));
      const k0=Math.floor(s/TRECHO)-1;for(let k=k0;k<k0+7;k++)mundo.malha(trechos[(k%4+4)%4],pose([0,INICIO+k*TRECHO,0]));
      mundo.malha(placas);serras.forEach((m,i)=>mundo.malha(m,pose([0,y-s*(i?.02:.06),0])));
      mundo.malha(peM,B);mundo.malha(carro,B);
      // A chapa do carro mora no atlas da cidade.
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,chapa);mundo.malha(plM,B);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas);
      const rot=-s/RAIO;for(const [x,z] of RODAS){const R=mul(B,pose([x,z,RAIO],[0,0,x>0?0:PI]));mundo.malha(fr,R);mundo.malha(rd,mul(R,pose([0,0,0],[x>0?rot:-rot,0,0])))}
      mundo.ceu();mundo.fios(fio);
      const br=[],at=q=>ap(B,q);
      // Postes, olhos de gato e balizas acendem conforme o farol chega neles.
      if(n>.02){
        const y0=INICIO+Math.floor((s-20)/VAO)*VAO;for(let k=0;k<12;k++)br.push([-3.02,y0+(k+.5)*VAO,7.5,3.4,1.0*n,.50*n,.17*n,1]);
        const c0=INICIO+Math.floor((s-8)/8.4)*8.4+2.1;for(let k=0;k<22;k++){const d=c0+k*8.4,q=farol*.85*Math.exp(-(d-y)*.012),baliza=Math.floor((d-INICIO)/TRECHO)&1;br.push([-3.5,d,.10,.30,q*.9,q*.75,q*.30,1],[3.5,d,.10,.30,q,q*.92,q*.70,1],[0,d,.08,.26,q,q*.62,q*.12,1]);if(baliza)br.push([4.5,d,.74,.42,q,q*.12,q*.05,1])}
        for(const [x,d,z,m,R,G,A] of vilas)br.push([x,y+d,z,m,R*n,G*n,A*n,0]);
        for(const x of [-.56,.56])br.push([...at([x,4.36,.60]),1.5,farol*1.1,farol*.95,farol*.72,0]);
      }
      const v=.42+.30*farol;for(const x of [-.5,.5])br.push([...at([x,-.05,.74]),1.45,v,v*.10,v*.04,0]);
      // O sol estoura na lente quando passa da linha do horizonte.
      const sol=suave(.72,.95,t);if(sol>0)br.push([FAIXA+a[0]*.2+26,y+520,mix(-4,44,suave(.62,1,t)),mix(60,170,sol),1.5*sol,.86*sol,.42*sol,0]);
      mundo.brilhos(br);
    }
  };
}
const ESTILO=`
.estrada .track{display:block;height:480svh;padding:0;background:none;--text:#fff6e8;--mark:#ffb27a;color:var(--text)}
.estrada .track::before{content:"";position:absolute;z-index:0;inset:0 0 auto;height:26svh;background:linear-gradient(var(--bg2),transparent);pointer-events:none}
.estrada .track{position:relative}
.estrada .palco{display:block;position:sticky;z-index:1;top:0;height:100svh;overflow:clip}
.estrada .track-title{position:absolute;z-index:2;left:var(--pad);top:calc(var(--bar) + 4svh);opacity:var(--v,1)}
.estrada .track h2{text-shadow:0 4px 40px #05070dcc}
.estrada .track-title a{text-shadow:0 1px 10px #05070d,0 0 3px #05070d}
.estrada .marcos>div{position:absolute;z-index:2;left:var(--pad);bottom:max(26px,7svh);width:min(38vw,540px);margin:0;opacity:var(--v,0);text-shadow:0 1px 12px #05070d,0 0 3px #05070d}
.estrada .marcos>div::before{content:"";position:absolute;z-index:-1;inset:-14svh -16vw -12svh calc(var(--pad)*-1);background:radial-gradient(ellipse 72% 70% at 26% 62%,#05070dd9,#05070d00);pointer-events:none}
.estrada .palco :is(.track-title,.marcos>div):focus-within{opacity:1}
@media(max-width:760px),(max-aspect-ratio:1/1){
  .estrada .marcos>div{right:var(--pad);width:auto;bottom:max(18px,3.4svh);font-size:.98rem;line-height:1.45}
  .estrada .marcos>div::before{inset:-9svh calc(var(--pad)*-1) -4svh;background:linear-gradient(transparent,#05070de6 34%)}
}
@media(max-height:520px) and (min-aspect-ratio:1/1){
  .estrada .track h2{font-size:2.6rem}
  .estrada .marcos>div{width:46vw;bottom:14px;font-size:.88rem;line-height:1.35}
}`;
