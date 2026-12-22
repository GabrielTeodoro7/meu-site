// Direção do Modo Pro: a rolagem conduz câmera, luz e objetos, nos dois sentidos.
// A página continua completa sem este arquivo.
import {abrirWebGL} from "./placa.js?v=1";
const raiz=document.documentElement,corpo=document.body,$=(s,e=document)=>e?.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const reduz=matchMedia("(prefers-reduced-motion: reduce)");
const pode=()=>!reduz.matches&&raiz.dataset.gtMotion!=="off"&&!navigator.connection?.saveData;
const lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const suave=(a,b,x)=>{const t=lim((x-a)/(b-a));return t*t*(3-2*t)};
// Quadros-chave [instante, ...valores], com saída e chegada macias.
function trilha(p,q){
  let i=0;while(i<q.length-2&&p>q[i+1][0])i++;
  const t=suave(q[i][0],q[i+1][0],p);
  return q[i].slice(1).map((v,k)=>mix(v,q[i+1][k+1],t));
}

const ascent=$(".ascent"),hero=$(".hero"),sobre=$("#panel-sobre"),projetos=$("#panel-projetos"),fim=$("#contato");
const cap=Object.fromEntries(["pede","aprimore","launch","heist"].map(n=>[n,$("."+n)]));
const pe={aparelhos:$$(".aparelho",cap.pede),nota:$(".ticket",cap.pede),selo:$(".stamp",cap.pede),resumo:$(".demo-caption",cap.pede)};
const ap={quadro:$(".study",cap.aprimore),linhas:$$(".frase span",cap.aprimore),agenda:$(".agenda",cap.aprimore),acesso:$(".acesso",cap.aprimore)};
const la={etapas:$$(".etapas li",cap.launch),porta:$(".porta",cap.launch),disco:$(".rotor",cap.launch),porcas:$(".bolts",cap.launch),cubo:$(".hub-back",cap.launch),pinca:$(".caliper",cap.launch)};
const he={porta:$(".porta",cap.heist),loja:$(".loja",cap.heist),planos:$$(".plano",cap.heist),equipe:$$(".crew input",cap.heist),saldo:$(".crew-result",cap.heist),mesa:$(".mesa",cap.heist),cena:$(".diorama",cap.heist),painel:$(".crew",cap.heist)};
const legenda=$(".hero-caption"),convite=$(".convite");
// Enquadramento conforme o texto de baixo. Em pé, a cena sobe. Deitada, a câmera se afasta até
// o rosto caber entre o topo da página e o texto. No celular deitado a cena só desce.
const enquadra=(el,livre)=>W<H?{recuo:lim((el.offsetHeight/H-livre)/.125,0,2.4)}:H<520?{recuo:-.5}:{longe:3.2*(lim(.66/(.94-(72+el.offsetHeight)/H),1,1.6)-1)};
const iris=document.createElement("div");iris.className="iris";$("main").before(iris);
const dobra=document.createElement("div");dobra.className="dobra";cap.aprimore.prepend(dobra);

let W=innerWidth,H=innerHeight,ponteiro=[0,0],olhar=[0,0];
const celular=()=>W<=760;
// Só escreve no DOM quando o valor muda.
const escrito=new Map();
function por(el,prop,v){
  let m=escrito.get(el);if(!m)escrito.set(el,m={});
  if(m[prop]===v)return;m[prop]=v;
  prop.startsWith("--")?el.style.setProperty(prop,v):el.style[prop]=v;
}
function limpar(){
  for(const [el,m] of escrito)for(const prop of Object.keys(m))prop.startsWith("--")?el.style.removeProperty(prop):el.style[prop]="";
  escrito.clear();corpo.classList.remove("abrindo");he.saldo.setAttribute("aria-live","polite");
  if(!ap.manual)chaves({});
  raiz.classList.remove("mundo");
  for(const e of la.etapas)e.classList.remove("agora");
}
// t: capítulo inteiro. p: a cena depois que o texto passa. e: entrada. s: quanto o próximo capítulo já cobriu.
// As leituras de todos os capítulos vêm antes das escritas, para não recalcular o layout no meio.
const legendas=[];
function medir(a,coberto=0){
  const r=a.getBoundingClientRect(),texto=$(".case-copy",a).offsetHeight,ini=Math.max(0,texto-H*(celular()?.34:.62));
  const total=r.height-H*(1+coberto);
  const chega=a===cap.aprimore&&celular()?suave(H*.13,H*.06,r.top+texto):suave(H*.52,H*.18,r.top+texto);
  legendas.push([$(".crew",a)??$("figcaption",a),chega*(mundo.ligado&&coberto?1-suave(.90,.95,lim((-r.top-ini)/Math.max(1,total-ini))):1)],[$(".porta",a),suave(H*.35,H*.16,r.top+texto)]);
  return {a,r,texto,lido:suave(H*.52,H*.18,r.top+texto),chega:lim((H-r.top)/(H+ini)),t:lim((H-r.top)/Math.max(1,r.height)),vivo:r.height>0&&r.top<H&&r.bottom>0,p:lim((-r.top-ini)/Math.max(1,total-ini)),curso:Math.max(1,total-ini),e:lim((H-r.top)/H),s:coberto?lim((-r.top-r.height+2*H)/H):0};
}

// Cidade e caderno: entram quando a página está perto deles e só trocam de cena fora da vista.
const mundo={pedido:false,ligado:false,trocando:false,entra:1,cidade:null,caderno:null};

/* PedeON: o pedido sai de uma tela, atravessa a imagem e chega à outra. */
function cenaPede({p,t,r,texto}){
  if(mundo.ligado){
    // Em 3D, a cidade mostra o caminho. No DOM ficam só as legendas de cada parada.
    const foco=[[-1,.10],[.40,.525],[.70,.785]].map(([a,b])=>suave(a,a+.035,p)*(1-suave(b,b+.035,p))*(p>0?1:0));
    pe.aparelhos.forEach((el,i)=>por(el,"--foco",foco[i].toFixed(3)));por(pe.resumo,"opacity",(1-Math.max(...foco)).toFixed(3));
    return;
  }
  const c=celular(),dep=c?Math.max(0,r.top+texto+H*.02-H*.16):0;
  const [centro,vao,k,dx]=trilha(p,[[0,0,1,1,c?0:.235],[.10,0,1,1,0],[.26,0,1,1,0],[.40,1,1,1,0],[.56,1,1,1,0],[.70,2,1,1,0],[.80,2,1,1,0],[.96,1,c?.29:.25,c?.62:.8,0]]);
  const leque=c?suave(.80,.96,p):0;
  pe.aparelhos.forEach((el,i)=>{
    const d=i-centro;
    por(el,"transform",`translate3d(${((d*vao+dx)*W).toFixed(1)}px,${dep.toFixed(1)}px,${(-Math.abs(d)*150*vao).toFixed(1)}px) rotateY(${(-d*30*vao-dx*46+(t-.4)*26*(1-Math.min(1,p*3))).toFixed(2)}deg) rotate(${(d*7*leque).toFixed(2)}deg) scale(${k.toFixed(4)})`);
    por(el,"--letra",suave(.72,.95,vao).toFixed(3));
    por(el,"--foco",(vao<.6?c?0:1:lim(1-Math.abs(d)*2.4)*(1-dx*4.2)).toFixed(3));
  });
  por(pe.aparelhos[1],"--feito",suave(.47,.52,p).toFixed(3));
  const [x,y,rz,ry,q,a]=trilha(p,c?
    [[.04,0,.02,0,82,.4,0],[.13,.0,.0,-5,0,.96,1],[.26,.05,.05,-7,-10,1,1],[.40,-.04,.05,6,14,1,1],[.48,.2,-.17,5,0,.72,1],[.56,.2,-.17,5,0,.72,1],[.66,0,.04,-8,-18,1,1],[.76,0,.05,0,-64,.5,1],[.80,0,.06,0,-88,.2,0]]:
    [[.05,0,.02,0,82,.4,0],[.13,.04,.0,-4,0,.96,1],[.26,.19,.0,-7,-14,1.1,1],[.40,.17,-.02,5,16,1.1,1],[.48,.15,-.16,4,0,.92,1],[.56,.15,-.16,4,0,.92,1],[.66,.0,.02,-9,-18,1.1,1],[.76,0,.05,0,-64,.5,1],[.80,0,.06,0,-88,.2,0]]);
  por(pe.nota,"transform",`translate3d(${(x*W).toFixed(1)}px,${(y*H+dep).toFixed(1)}px,60px) rotate(${rz.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${q.toFixed(4)})`);
  por(pe.nota,"opacity",a.toFixed(3));
  const status=p<.47?"Novo pedido":p<.62?"Em preparo":"Pronto";
  if(pe.selo.dataset.status!==status)pe.selo.dataset.status=status;
}

/* Aprimore: a rolagem aciona as mesmas chaves que o leitor pode usar. */
function chaves(estado){
  for(const el of $$("[role=switch]",ap.acesso)){
    const liga=!!estado[el.value];
    if(el.checked!==liga)el.checked=liga;
    if(ap.quadro.classList.contains(el.value)!==liga)ap.quadro.classList.toggle(el.value,liga);
  }
}
function cenaAprimore({p,t,e,s,vivo,r,texto}){
  const c=celular(),dep=c?Math.max(0,r.top+texto-H*.06):0,sai=mundo.ligado?(1-suave(.86,.94,p)).toFixed(3):"";
  por(ap.agenda,"opacity",sai);por(ap.acesso,"opacity",sai);
  por(dobra,"transform",`perspective(1300px) rotateX(${mix(-178,0,suave(.10,.78,e)).toFixed(2)}deg)`);
  por(dobra,"filter",`brightness(${mix(.80,1,suave(.42,.8,e)).toFixed(3)})`);
  ap.linhas.forEach((el,i)=>por(el,"transform",`translate3d(${c?0:((1-suave(.01+i*.035,.17+i*.035,p))*W*.95).toFixed(1)}px,${dep.toFixed(1)}px,0)`));
  por(ap.agenda,"transform",`translate3d(0,calc(${c?"0%":"-68%"} + ${dep.toFixed(1)}px),0) rotateY(${mix(-46,16,t).toFixed(2)}deg) rotateX(${mix(24,-6,t).toFixed(2)}deg) rotate(${mix(-9,4,t).toFixed(2)}deg)`);
  por(ap.acesso,"translate",`0 ${(c?dep:(1-suave(.10,.24,p))*H*.5).toFixed(1)}px`);
  if(!vivo)ap.manual=false;
  if(!ap.manual)chaves({preview:p>.30&&p<.84,grande:p>.48&&p<.66,dislexia:p>.66&&p<.84});
  // Facho dos faróis: o corte diagonal descobre o capítulo seguinte.
  const esq=100-suave(0,.72,s)*132,dir=100-suave(.2,1,s)*132;
  por(ap.quadro,"clipPath",s>0?`polygon(0 0,100% 0,100% ${Math.max(0,dir).toFixed(2)}%,0 ${Math.max(0,esq).toFixed(2)}%)`:"");
  por(ap.quadro,"visibility",s>=1?"hidden":"");
}

function cenaLaunch({p,t,r,texto}){
  const etapa=p<.02?0:p<.20?0:p<.42?1:p<.58?2:p<.80?3:4;
  la.etapas.forEach((el,i)=>el.classList.toggle("agora",i===etapa));
  const c=celular(),mostra=suave(H*(c?.31:.34),H*(c?.16:.10),r.top+texto);
  por(la.etapas[0].parentElement,"opacity",mostra.toFixed(3));
  por(la.porta,"transform",`translateY(${(-101*(1-suave(.93,1,p))).toFixed(2)}%)`);
  const abre=suave(.20,.36,p)-suave(.76,.88,p),giro=t*7+suave(0,.2,p)*6;
  const eixo=`rotateY(${(-19-abre*16).toFixed(2)}deg)`;
  por(la.disco,"transform",`${eixo} rotate(${(giro*57.3).toFixed(1)}deg)`);
  por(la.porcas,"transform",`${eixo} translateZ(${(abre*130).toFixed(1)}px) rotate(${(giro*57.3).toFixed(1)}deg)`);
  por(la.cubo,"transform",`${eixo} translateZ(${(-abre*170).toFixed(1)}px)`);
  por(la.pinca,"transform",`translateX(${(abre*112).toFixed(1)}%) rotate(${(abre*9).toFixed(2)}deg)`);
}
// DEU BICHO!: a arte do jogo separada em planos. A câmera entra na cena e cada plano anda na própria profundidade.
// A equipe cresce com a rolagem até alguém escolher um número.
// Cantos da tela do monitor na foto da mesa, em pixels do arquivo.
const MONITOR=[[37.4,150.4],[1064,274.4],[1038,862.2],[35.2,920.6]],FOTO=[1086,1448];
// Matriz que leva quatro cantos a outros quatro.
function perspectiva(de,para){
  const base=([a,b,c,d])=>{
    const m=[a[0],b[0],c[0],a[1],b[1],c[1],1,1,1],i=adj(m),v=[0,1,2].map(k=>i[k*3]*d[0]+i[k*3+1]*d[1]+i[k*3+2]);
    return m.map((x,k)=>x*v[k%3]);
  };
  const m=vezes(base(para),adj(base(de))).map((x,_,t)=>x/t[8]);
  return `matrix3d(${[m[0],m[3],0,m[6],m[1],m[4],0,m[7],0,0,1,0,m[2],m[5],0,m[8]].map(x=>+x.toFixed(9)).join()})`;
}
const adj=m=>[m[4]*m[8]-m[5]*m[7],m[2]*m[7]-m[1]*m[8],m[1]*m[5]-m[2]*m[4],m[5]*m[6]-m[3]*m[8],m[0]*m[8]-m[2]*m[6],m[2]*m[3]-m[0]*m[5],m[3]*m[7]-m[4]*m[6],m[1]*m[6]-m[0]*m[7],m[0]*m[4]-m[1]*m[3]];
const vezes=(a,b)=>Array.from({length:9},(_,k)=>[0,1,2].reduce((s,i)=>s+a[(k/3|0)*3+i]*b[i*3+k%3],0));
// A câmera recua e o jogo aparece onde ele nasce: na tela do monitor, em cima da mesa.
function cenaMesa(q){
  por(he.mesa,"visibility",q>0?"visible":"");
  por(he.mesa,"opacity",suave(0,.16,q).toFixed(3));por(he.painel,"visibility",q>.02?"hidden":"");
  if(q<=0)return;
  const foto=$("img",he.mesa);if(!foto)return;
  const c=celular(),k=c?W*1.05/FOTO[0]:Math.min(H*1.14/FOTO[1],W*.62/FOTO[0]),x=c?-W*.025:W*.60-FOTO[0]*k/2,y=(c?H*.45:H*.475)-FOTO[1]*k*.5;
  const fim=MONITOR.map(([a,b])=>[a*k+x,b*k+y]),w=Math.max(W,H*16/9)*1.02,h=w*9/16,ini=[[W/2-w/2,H/2-h/2],[W/2+w/2,H/2-h/2],[W/2+w/2,H/2+h/2],[W/2-w/2,H/2+h/2]];
  // Recuo com velocidade constante para o olho: o tamanho cai na mesma proporção a cada passo.
  const r=(fim[1][0]-fim[0][0])/w,t=(r**suave(.04,.94,q)-1)/(r-1);
  por(foto,"transform",perspectiva(MONITOR,ini.map((p,i)=>[mix(p[0],fim[i][0],t),mix(p[1],fim[i][1],t)])));
  por(he.mesa,"--legenda",suave(.72,.94,q).toFixed(3));
}
function cenaHeist({p:todo}){
  const p=lim(todo/.70);cenaMesa(lim((todo-.70)/.30));
  por(he.porta,"transform",`translateY(${(-102*(celular()?suave(.10,.34,p):suave(.02,.30,p))).toFixed(2)}%)`);
  const avanco=mix(-.5,1.25,suave(.02,1,p)),lado=mix(.32,-.32,suave(.1,1,p))+olhar[0]*.16,alto=olhar[1]*.07;
  for(const el of he.planos){
    const d=+el.dataset.longe,k=d/(d-avanco),f=(k/d)*W*.16;
    por(el,"transform",`translate3d(${(lado*f).toFixed(2)}px,${(-alto*f).toFixed(2)}px,0) scale(${k.toFixed(4)})`);
  }
  por(he.loja,"--titulo",(1-suave(.40,.52,p)).toFixed(3));
  if(!he.manual){
    const n=p<.46?0:p<.60?1:p<.74?2:3;
    if(!he.equipe[n].checked)he.equipe[n].checked=true;
  }
}
const autoEquipe=liga=>{he.manual=!liga;he.saldo.setAttribute("aria-live",liga?"off":"polite")};

/* Filme em WebGL. Se faltar suporte, contexto ou módulo, fica a composição em CSS. */
let filme=null,freio=null,pedindoFreio=false,T=0,corte=null;
async function ligar(){
  const tela=document.createElement("canvas");tela.className="filme-tela";tela.setAttribute("aria-hidden","true");
  const gl=abrirWebGL(tela,{alpha:false,antialias:true,depth:true});
  if(!gl)throw Error("sem WebGL");
  const retrato=$(".pro-signature img");await retrato.decode();
  const bmp=url=>fetch(url).then(r=>{if(!r.ok)throw Error(url);return r.blob()}).then(b=>createImageBitmap(b,{premultiplyAlpha:"none",colorSpaceConversion:"none"}));
  const [m,homem,relevo,telas]=await Promise.all([import("./corredor.js?v=1"),createImageBitmap(retrato,{premultiplyAlpha:"none",colorSpaceConversion:"none"}).catch(()=>retrato),bmp("assets/serra/gabriel-relevo.webp"),bmp("assets/serra/telas.webp"),document.fonts.load("100px Anton","GABRIELTEODORO")]);
  const desenhar=await m.criarCorredor(gl,{homem,relevo,telas});
  tela.addEventListener("webglcontextlost",ev=>{ev.preventDefault();desligar()});
  $("main").before(tela);tela.after(iris);
  return {gl,tela,desenhar,plano:m.plano,qualidade:Math.min(1.5e6,Math.max(5e5,W*H*(devicePixelRatio>1.5?1.1:1))),media:16,nitido:false};
}
function desligar(){filme?.tela.remove();filme=freio=mundo.cidade=mundo.caderno=null;mundo.ligado=false;escrito.clear();raiz.classList.remove("filme","freio","filme-espera","mundo");pedir()}
const respiro=()=>new Promise(r=>setTimeout(r));
// Se o capítulo já está à vista, a composição do DOM sai antes e a cena entra por baixo do véu.
async function trocarMundo(visto){
  mundo.trocando=true;const quadros=[cap.pede,cap.aprimore].map(a=>$(".illustration",a));
  if(visto)await Promise.all(quadros.map(q=>q.animate([{opacity:1},{opacity:0}],{duration:320,easing:"ease-in"}).finished.catch(()=>{})));
  mundo.trocando=false;if(!mundo.caderno)return;
  mundo.ligado=true;mundo.entra=visto?0:1;liso.V=1;
  for(const el of [...pe.aparelhos,pe.nota,ap.agenda,...ap.linhas]){escrito.delete(el);el.removeAttribute("style")}
  raiz.classList.add("mundo");filme.nitido=false;pedir();
}
async function chamarMundo(){
  if(mundo.pedido||!filme)return;mundo.pedido=true;
  try{
    const {gl}=filme,[m,c,n]=await Promise.all(["mundo","cidade","caderno"].map(f=>import(`./${f}.js?v=1`)));
    // As telas dos celulares são as mesmas imagens que o capítulo já carrega.
    for(const n of $$("noscript.perto",cap.pede)){const t=document.createElement("template");t.innerHTML=n.textContent;n.replaceWith(t.content)}
    const telas=$$(".tela img",cap.pede);await Promise.all(telas.map(i=>i.decode()));
    const base=await m.criarMundo(gl);
    mundo.cidade=await c.criarCidade(gl,base,telas,respiro);await respiro();
    mundo.caderno=await n.criarCaderno(gl,base);
    if(filme)filme.nitido=false;pedir();
  }catch(e){mundo.cidade=mundo.caderno=null;if(filme)console.warn("Cena 3D indisponível:",e.message)}
}
// No celular a roda aparece acima do título, sobe com a página e volta depois do texto.
function altoRoda({r,texto}){
  if(!celular())return 0;
  const cima=r.top-H*.085,baixo=H*.37+Math.max(0,r.top+texto-H*.10);
  return 1-2*(cima>-H*.13?cima:baixo)/H;
}
function chamarFreio(){
  if(pedindoFreio||!filme)return;pedindoFreio=true;
  import("./freio.js?v=1").then(m=>m.criarFreio(filme.gl)).then(m=>{freio=m;raiz.classList.add("freio");filme.nitido=false;pedir()}).catch(()=>{});
}
function ajustar(cheio,pesada){
  const {tela}=filme,w=tela.clientWidth,h=tela.clientHeight,d=Math.min(devicePixelRatio||1,2);
  const k=Math.min(d,Math.sqrt((cheio?(pesada?Math.min(3.2e6,filme.qualidade*2.4):3.6e6):filme.qualidade)/(w*h))),x=Math.max(2,Math.round(w*k)),y=Math.max(2,Math.round(h*k));
  if(tela.width!==x||tela.height!==y){tela.width=x;tela.height=y}
  return w/h;
}
const liso={S:0,Q:0,L:0,G:0,A:0,f:0,P:0,I:0,V:1,N:0,U:0,c:0,l:0,m:0};
const seguir=(n,v,dt,k=9)=>{const a=liso[n];liso[n]=Math.abs(v-a)<.0004?v:mix(a,v,1-Math.exp(-dt*k/1000));return liso[n]!==v};

let pedido=0,antes=0;
const pedir=()=>{if(!pedido)pedido=requestAnimationFrame(quadro)};
function quadro(agora){
  pedido=0;
  const dt=Math.min(80,agora-antes);antes=agora;
  if(!pode()){limpar();if(filme)filme.tela.style.visibility="hidden";raiz.classList.remove("filme","freio");return}
  const topo=projetos.getBoundingClientRect().top,ha=ascent.getBoundingClientRect(),hf=fim.getBoundingClientRect(),hs=sobre.getBoundingClientRect();
  const S=lim(-ha.top/Math.max(1,ha.height-H)),Q=lim((H-hs.top)/Math.max(1,hs.height));
  let continua=false;
  const m=Object.fromEntries(Object.entries(cap).map(([n,a])=>[n,medir(a,{pede:1.06,aprimore:1.04}[n])]));
  for(const [el,v] of legendas.splice(0))if(el)por(el,"--legenda",v.toFixed(2));
  if(mundo.caderno&&!mundo.ligado&&!mundo.trocando&&(topo>H*.35||(m.pede.vivo?m.pede.p<=.02:!m.aprimore.vivo||m.aprimore.p<=.02)))trocarMundo(topo<H*.9);
  if(m.pede.vivo)cenaPede(m.pede);
  if(m.aprimore.r.height&&m.aprimore.r.top<H*1.2&&m.aprimore.r.bottom>0)cenaAprimore(m.aprimore);
  if(m.launch.vivo)cenaLaunch(m.launch);
  if(m.heist.vivo)cenaHeist(m.heist);else if(he.manual)autoEquipe(true);
  // O laranja do PedeON nasce na borda de baixo e cobre o estúdio.
  const abre=lim((H*.98-topo)/(H*.86)),abrindo=abre>0&&topo>-H*.02;
  corpo.classList.toggle("abrindo",abrindo);
  let cena=null;
  const lado=[(ponteiro[0]-olhar[0])*.08,(ponteiro[1]-olhar[1])*.08];
  if(Math.hypot(...lado)>.0008){olhar=[olhar[0]+lado[0],olhar[1]+lado[1]];continua=true}
  if(filme){
    if(topo>0&&abre<1){
      cena="capa";
      if(T<1){T=Math.min(1,T+dt/4700*(scrollY>H*.04?3.2:1));continua=true}
      continua=seguir("S",S,dt)|seguir("Q",Q,dt)|continua;
    }else{
      if(T<1&&S>.98)T=1;
      if(mundo.ligado&&m.pede.r.height&&topo<=H*.02&&m.pede.r.bottom>0&&m.pede.p<1){
        cena="cidade";if(mundo.entra<1){mundo.entra=Math.min(1,mundo.entra+dt/700);continua=true}
        continua=seguir("P",m.pede.p,dt,6.5)|seguir("I",m.pede.chega,dt,6)|seguir("V",1-m.pede.lido,dt,8)|continua;
      }else if(mundo.ligado&&m.aprimore.r.height&&m.aprimore.r.top<H*1.1&&m.aprimore.s<1&&m.aprimore.r.bottom>0&&(m.aprimore.s===0||freio)){
        const q=ap.quadro.classList,liga=n=>q.contains(n)?1:0;
        cena="caderno";if(mundo.entra<1){mundo.entra=Math.min(1,mundo.entra+dt/700);continua=true}
        continua=seguir("N",m.aprimore.p,dt,7)|seguir("U",m.aprimore.t,dt,7)|seguir("A",m.aprimore.s,dt,8)|seguir("c",liga("preview"),dt,7)|seguir("l",liga("dislexia"),dt,3.2)|seguir("m",liga("grande"),dt,6)|continua;
      }else if(hf.height&&hf.top<H&&m.heist.r.bottom<0){
        cena="fim";const f=lim(-hf.top/Math.max(1,hf.height-H));continua=seguir("f",f,dt,7)|continua;
      }else if(freio&&(m.aprimore.s>0||m.launch.vivo&&m.aprimore.r.height===0||m.launch.vivo&&m.launch.r.top<=0)){
        cena="launch";continua=seguir("L",m.launch.p,dt,8)|seguir("G",m.launch.t,dt,8)|seguir("A",m.aprimore.r.height?m.aprimore.s:1,dt,8)|continua;
        if(m.launch.p>=1)cena=null;
      }
      if(m.aprimore.r.top<H*1.6||m.launch.r.top<H*2)chamarFreio();
    }
    if(S>.12||topo<H*2)chamarMundo();
    filme.tela.style.visibility=cena?"visible":"hidden";
    // No fim, a cena sobe junto com o convite para dar lugar ao rodapé.
    por(filme.tela,"translate",cena==="fim"?`0 ${Math.min(0,hf.bottom-H).toFixed(1)}px`:"");
    if(cena!==corte){corte=cena;filme.nitido=false;if(cena)raiz.classList.add("filme")}
    if(cena){
      const mover=continua||rolou;
      if(mover||!filme.nitido){
        const tela=ajustar(!mover,cena==="cidade"||cena==="caderno");filme.nitido=!mover;
        const tempo=agora/1000;
        if(cena==="capa"||cena==="fim"){
          const f=liso.f,P=cena==="capa"?filme.plano({T,S:liso.S,Q:liso.Q,tela,ponteiro:olhar,tempo,...enquadra(legenda,.165)}):
            filme.plano({T:mix(.30,1,lim(f/.62)),S:1-suave(.5,1,f),tela,ponteiro:olhar,tempo,lado:0,...enquadra(convite,.13)});
          filme.desenhar(P,tempo);
          // O texto só perde o apoio escuro quando a camiseta já está atrás dele.
          por(cena==="capa"?hero:fim,"--apoio",(1-suave(.80,.97,P.exposicao)).toFixed(3));
        }else if(cena==="cidade"){
          const largo=tela>1,topoTexto=lim((H-m.pede.r.top)/H);
          mundo.cidade.quadro({p:liso.P,ini:liso.I,tela,ponteiro:olhar,veu:Math.max(1-mundo.entra,liso.V*mix(1,largo?.84:.80,topoTexto)),desvio:largo?.40*liso.V:0});
        }else if(cena==="caderno"){
          const p=liso.N,s=liso.A,esq=1-suave(0,.72,s)*1.32,dir=1-suave(.2,1,s)*1.32,lido=m.aprimore.lido;
          if(s>0)freio({tela,ponteiro:olhar,solta:0,giro:liso.G*9,farol:s,entra:mix(.25,1,suave(.1,.9,s)),lado:celular()?0:.36,alto:altoRoda(m.launch),longe:celular()?2.6:1.42*Math.max(1,1.4/tela)});
          mundo.caderno({t:liso.U,u:suave(0,.26,p),c:liso.c,l:liso.l,m:liso.m,escala:+$("[type=range]",ap.acesso).value/100,fim:suave(.85,1,p),tela,ponteiro:olhar,veu:Math.max(1-mundo.entra,(1-lido)*mix(mix(1,.12,suave(0,.32,m.aprimore.e)),tela>1?.93:.88,suave(.30,.85,m.aprimore.e))),corte:s>0?[dir-esq,-1,esq-1,1]:null,limpar:!(s>0)});
        }else if(cena==="launch"){
          const p=liso.L,c=celular(),d=suave(.20,.36,p)-suave(.76,.88,p);
          freio({tela,ponteiro:olhar,solta:suave(.015,.19,p),abre:d,troca:suave(.58,.74,p),calor:suave(0,.12,p)*(1-suave(.17,.36,p)),giro:liso.G*9+suave(0,.2,p)*22+suave(.88,1,p)*9,
            farol:liso.A,entra:mix(.25,1,suave(.1,.9,liso.A)),lado:c?-.42*d:mix(.36,.27,d),alto:altoRoda(m.launch),longe:(c?mix(1.95,2.7,d):mix(1.02*Math.max(1,1.4/tela),Math.max(1.16,1.86/tela),d))*mix(c?1.33:1.39,1,suave(.04,.20,p))});
        }
        // Qualidade se ajusta ao aparelho. Parado, sai um quadro em resolução cheia.
        if(mover&&dt<79){filme.media=mix(filme.media,dt,.12);
          if(filme.media>25&&filme.qualidade>2.4e5){filme.qualidade*=.74;filme.media=17}
          else if(filme.media<12.5&&filme.qualidade<2.6e6){filme.qualidade*=1.22;filme.media=16}}
      }
    }
  }
  if(abrindo){
    const raio=H*.12+suave(0,1,abre)*Math.hypot(W/2,H*1.12);
    por(iris,"visibility","visible");por(iris,"clipPath",`circle(${raio.toFixed(1)}px at 50% 112%)`);
  }else por(iris,"visibility","");
  rolou=false;
  if(continua)pedir();
}
let rolou=true;
const acordar=()=>{rolou=true;pedir()};
addEventListener("scroll",acordar,{passive:true});
addEventListener("resize",()=>{W=innerWidth;H=innerHeight;if(filme)filme.nitido=false;acordar()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden){if(filme)filme.nitido=false;acordar()}});
if(matchMedia("(pointer:fine)").matches)addEventListener("pointermove",ev=>{ponteiro=[ev.clientX/W*2-1,ev.clientY/H*2-1];pedir()},{passive:true});

// "Enviar à cozinha" leva quem clicou junto com o pedido. Qualquer gesto devolve o controle.
let voo=0;
function voar(ate,tempo){
  const de=scrollY,ini=performance.now(),id=++voo;
  const passo=agora=>{if(id!==voo)return;const t=lim((agora-ini)/tempo);scrollTo({top:de+(ate-de)*(t<.5?4*t*t*t:1-(-2*t+2)**3/2),behavior:"instant"});if(t<1)requestAnimationFrame(passo)};
  requestAnimationFrame(passo);
}
for(const n of ["wheel","touchstart","pointerdown","keydown"])addEventListener(n,()=>{voo++},{passive:true,capture:true});
$(".simulate",cap.pede).addEventListener("click",()=>{
  if(!mundo.ligado||!pode())return;
  const m=medir(cap.pede,1.06);legendas.length=0;
  const vai=$(".study",cap.pede).classList.contains("preview"),alvo=vai?.465:.03;
  voar(scrollY+(alvo-m.p)*m.curso,vai?5200:3200);
});

autoEquipe(true);
he.equipe[0].closest("fieldset").addEventListener("input",()=>autoEquipe(false));

/* Controles do capítulo Aprimore: mesmas opções e limites do painel original. */
ap.acesso.hidden=false;
ap.acesso.addEventListener("input",ev=>{
  ap.manual=true;const el=ev.target;
  if(el.type==="range"){ap.quadro.style.setProperty("--escala",el.value/100);$("label b",ap.acesso).textContent=el.value+"%"}
  else ap.quadro.classList.toggle(el.value,el.checked);
});
$(".simulate",cap.aprimore).addEventListener("click",()=>{ap.manual=true;$("[value=preview]",ap.acesso).checked=ap.quadro.classList.contains("preview")});

function semFilme(){
  raiz.classList.remove("filme-espera");
  // Sem WebGL, as portas G e T abrem em CSS sobre a mesma composição.
  if(scrollY<H*.2&&!location.hash){
    const p=document.createElement("div");p.className="portas";p.setAttribute("aria-hidden","true");p.innerHTML='<i><svg viewBox="0 0 413 452"><path d="M413 0H103L0 103v90l206 223v-93L60 168v-41l65-66h228z"/></svg></i><i><svg viewBox="0 0 413 452"><path d="M413 155H106l58 60h74v237l60-62V215h59z"/></svg></i>';
    hero.append(p);setTimeout(()=>p.remove(),2300);
  }
}
let ligando=null;
function comecar(){
  acordar();
  if(!pode()){limpar();raiz.classList.remove("filme","freio","filme-espera");return}
  if(filme){filme.nitido=false;raiz.classList.toggle("freio",!!freio);raiz.classList.toggle("mundo",mundo.ligado);return}
  ligando??=ligar().then(f=>{
    filme=f;antes=performance.now();
    if(location.hash||scrollY>H*.5)T=1;
    if(pode())raiz.classList.add("filme");
    raiz.classList.remove("filme-espera");
    acordar();
  }).catch(semFilme);
}
reduz.addEventListener("change",comecar);
new MutationObserver(comecar).observe(raiz,{attributes:true,attributeFilter:["data-gt-motion"]});
comecar();
