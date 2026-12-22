// Direção do Modo Pro: a rolagem conduz câmera, luz e objetos, nos dois sentidos.
// A página continua completa sem este arquivo.
import {abrirWebGL} from "./placa.js?v=1";
const raiz=document.documentElement,corpo=document.body,$=(s,e=document)=>e?.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const pode=self.gtAnima;
const lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const suave=(a,b,x)=>{const t=lim((x-a)/(b-a));return t*t*(3-2*t)};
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

let W=innerWidth,H=innerHeight,ponteiro=[0,0],olhar=[0,0],cursor=false;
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
  if(!ap.manual)cenas?.chaves({});
  raiz.classList.remove("mundo","estrada");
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

// A coreografia do PedeON, do Aprimore e do LaunchControl mora em capitulos.js e entra na primeira rolagem.
let cenas=null,pedindoCenas=false;
function chamarCenas(){
  if(pedindoCenas)return;pedindoCenas=true;
  import("./capitulos.js?v=1").then(m=>{cenas=m.criarCapitulos({pe,ap,la,cap,por,mundo},()=>({W,H,c:celular()}));acordar()}).catch(()=>{});
}
// DEU BICHO! mora em bicho.js e entra quando o capítulo se aproxima.
let cenaHeist=null,pedindoBicho=false;
function chamarBicho(){
  if(pedindoBicho)return;pedindoBicho=true;
  import("./bicho.js?v=1").then(m=>{cenaHeist=m.criarBicho(he,por,()=>({W,H,olhar,c:celular()}));acordar()}).catch(()=>{});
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
  const [m,homem,relevo,telas]=await Promise.all([import("./corredor.js?v=2"),createImageBitmap(retrato,{premultiplyAlpha:"none",colorSpaceConversion:"none"}).catch(()=>retrato),bmp("assets/serra/gabriel-relevo.webp"),bmp("assets/serra/telas.webp"),document.fonts.load("100px Anton","GABRIELTEODORO")]);
  const desenhar=await m.criarCorredor(gl,{homem,relevo,telas});
  tela.addEventListener("webglcontextlost",ev=>{ev.preventDefault();desligar()});
  $("main").before(tela);tela.after(iris);
  return {gl,tela,desenhar,plano:m.plano,qualidade:Math.min(1.5e6,Math.max(5e5,W*H*(devicePixelRatio>1.5?1.1:1))),media:16,nitido:false};
}
function desligar(){filme?.tela.remove();filme=freio=mundo.cidade=mundo.caderno=mundo.estrada=null;mundo.ligado=false;escrito.clear();raiz.classList.remove("filme","freio","filme-espera","mundo","estrada");pedir()}
// As cenas se montam em fatias. Depois de alguns milissegundos, a vez volta para a rolagem e os toques.
let cedeu=0;const respiro=()=>performance.now()-cedeu<6?null:new Promise(r=>setTimeout(()=>{cedeu=performance.now();r()}));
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
    const {gl}=filme,[m,c,n]=await Promise.all(["mundo.js?v=2","cidade.js?v=2","caderno.js?v=2"].map(f=>import("./"+f)));
    // As telas dos celulares são as mesmas imagens que o capítulo já carrega.
    for(const n of $$("noscript.perto",cap.pede)){const t=document.createElement("template");t.innerHTML=n.textContent;n.replaceWith(t.content)}
    const telas=$$(".tela img",cap.pede);await Promise.all(telas.map(i=>i.decode()));
    const base=await m.criarMundo(gl);
    mundo.cidade=await c.criarCidade(gl,base,telas,respiro);await respiro();
    mundo.caderno=await n.criarCaderno(gl,base,respiro);mundo.base=base;
    if(filme)filme.nitido=false;pedir();
  }catch(e){mundo.cidade=mundo.caderno=null;if(filme)console.warn("Cena 3D indisponível:",e.message)}
}
// A estrada da Trajetória entra quando o jogo aparece. Sem ela, a seção continua em texto.
function chamarEstrada(){
  if(mundo.viagem||!mundo.base||!filme)return;mundo.viagem=true;
  import("./estrada.js?v=1").then(m=>m.criarEstrada(filme.gl,mundo.base,mundo.cidade.pecas,respiro)).then(e=>{if(filme){mundo.estrada=e;filme.nitido=false;pedir()}}).catch(e=>console.warn("Estrada indisponível:",e.message));
}
// No celular a roda aparece acima do título, sobe com a página e volta depois do texto.
function altoRoda({r,texto}){
  if(!celular())return 0;
  const cima=r.top-H*.085,baixo=H*.37+Math.max(0,r.top+texto-H*.10);
  return 1-2*(cima>-H*.13?cima:baixo)/H;
}
function chamarFreio(){
  if(pedindoFreio||!filme)return;pedindoFreio=true;
  import("./freio.js?v=2").then(m=>m.criarFreio(filme.gl)).then(m=>{freio=m;raiz.classList.add("freio");filme.nitido=false;pedir()}).catch(()=>{});
}
function ajustar(cheio,pesada){
  const {tela}=filme,w=tela.clientWidth,h=tela.clientHeight,d=Math.min(devicePixelRatio||1,2);
  const k=Math.min(d,Math.sqrt((cheio?(pesada?Math.min(3.2e6,filme.qualidade*2.4):3.6e6):filme.qualidade)/(w*h))),x=Math.max(2,Math.round(w*k)),y=Math.max(2,Math.round(h*k));
  if(tela.width!==x||tela.height!==y){tela.width=x;tela.height=y}
  return w/h;
}
const liso={E:0,g:0,S:0,Q:0,L:0,G:0,A:0,f:0,P:0,I:0,V:1,N:0,U:0,c:0,l:0,m:0};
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
  if(scrollY>0)chamarCenas();
  if(m.pede.vivo)cenas?.cenaPede(m.pede);
  if(m.aprimore.r.height&&m.aprimore.r.top<H*1.2&&m.aprimore.r.bottom>0)cenas?.cenaAprimore(m.aprimore);
  if(m.launch.vivo)cenas?.cenaLaunch(m.launch);
  if(m.launch.r.height&&m.launch.r.top<H*2||m.heist.r.height&&m.heist.r.top<H*3)chamarBicho();
  if(m.heist.vivo)cenaHeist?.(m.heist);else if(he.manual)autoEquipe(true);
  // O laranja do PedeON nasce na borda de baixo e cobre o estúdio.
  const abre=lim((H*.98-topo)/(H*.86)),abrindo=abre>0&&topo>-H*.02;
  corpo.classList.toggle("abrindo",abrindo);
  let cena=null,viagem;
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
      }else if(hf.top>=H&&(viagem=mundo.estrada?.medir(H))){
        cena="estrada";continua=seguir("E",viagem,dt,6)|continua;
      }else if(hf.height&&hf.top<H&&m.heist.r.bottom<0){
        cena="fim";const f=lim(-hf.top/Math.max(1,hf.height-H));continua=seguir("f",f,dt,7)|seguir("g",lim(1-hf.top/H),dt,9)|continua;
      }else if(freio&&(m.aprimore.s>0||m.launch.vivo&&m.aprimore.r.height===0||m.launch.vivo&&m.launch.r.top<=0)){
        cena="launch";continua=seguir("L",m.launch.p,dt,8)|seguir("G",m.launch.t,dt,8)|seguir("A",m.aprimore.r.height?m.aprimore.s:1,dt,8)|continua;
        if(m.launch.p>=1)cena=null;
      }
      if(m.aprimore.r.top<H*1.6||m.launch.r.top<H*2)chamarFreio();
    }
    if(S>.12||topo<H*2)chamarMundo();
    if(m.heist.r.height&&m.heist.r.top<H*.5)chamarEstrada();
    filme.tela.style.visibility=cena?"visible":"hidden";
    // No fim, a cena sobe junto com o convite para dar lugar ao rodapé.
    por(filme.tela,"translate",cena==="fim"?`0 ${Math.min(0,hf.bottom-H).toFixed(1)}px`:"");
    if(cena!==corte){corte=cena;filme.nitido=false;if(cena)raiz.classList.add("filme")}
    if(cena){
      const mover=continua||rolou;
      if(mover||!filme.nitido){
        const tela=ajustar(!mover,cena==="cidade"||cena==="caderno"||cena==="estrada");filme.nitido=!mover;
        const tempo=agora/1000;
        if(cena==="capa"||cena==="fim"){
          // Depois da estrada, o sol estourado clareia direto no estúdio. Sem ela, as portas abrem de novo.
          const f=liso.f,sol=cena==="fim"&&raiz.classList.contains("estrada"),P=cena==="capa"?filme.plano({T,S:liso.S,Q:liso.Q,tela,ponteiro:olhar,tempo,...enquadra(legenda,.165-56/H)}):
            filme.plano({T:sol?1:mix(.30,1,lim(f/.62)),S:1-suave(sol?.2:.5,sol?.9:1,f),tela,ponteiro:olhar,tempo,lado:0,...enquadra(convite,.13)});
          if(cena==="capa"){
            // O boneco acompanha o nome por este mesmo plano da câmera.
            vista=T>=1&&liso.S<.6?P:null;
            if(T>=1&&!morador)chamarBoneco();else if(vista&&typeof morador==="function")morador();
          }
          if(sol)P.exposicao=mix(.02,1,suave(.04,.62,liso.g));
          filme.desenhar(P,tempo);
          // O texto só perde o apoio escuro quando a camiseta já está atrás dele.
          por(cena==="capa"?hero:fim,"--apoio",(sol?0:1-suave(.80,.97,P.exposicao)).toFixed(3));
        }else if(cena==="estrada")mundo.estrada.quadro({p:liso.E,tela,ponteiro:olhar});
        else if(cena==="cidade"){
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
  // O último quadro sai sempre em resolução cheia, mesmo quando a rolagem para sem inércia.
  if(continua||cena&&!filme.nitido)pedir();
}
let rolou=true;
const acordar=()=>{rolou=true;pedir()};
addEventListener("scroll",acordar,{passive:true});
addEventListener("resize",()=>{W=innerWidth;H=innerHeight;if(filme)filme.nitido=false;acordar()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden){if(filme)filme.nitido=false;acordar()}});
if(matchMedia("(pointer:fine)").matches)addEventListener("pointermove",ev=>{cursor=true;ponteiro=[ev.clientX/W*2-1,ev.clientY/H*2-1];pedir()},{passive:true});
// No celular, inclinar o aparelho dá profundidade à foto. O repouso acompanha devagar a mão de quem segura.
let repouso=null;
addEventListener("deviceorientation",({beta,gamma})=>{
  if(gamma===null||!/capa|fim/.test(corte)||!pode())return;
  repouso=repouso?[mix(repouso[0],gamma,.02),mix(repouso[1],beta,.02)]:[gamma,beta];
  const q=[lim((gamma-repouso[0])/15,-1),lim((beta-repouso[1])/15,-1)];
  if(Math.hypot(q[0]-ponteiro[0],q[1]-ponteiro[1])>.05){ponteiro=q;pedir()}
},{passive:true});

// Mini-Gabriel chega depois que o nome pousa.
let vista=null,morador=null;
function chamarBoneco(){
  morador=1;
  import("./boneco.js?v=1").then(m=>m.morar($(".boneco"),{respiro,vista:()=>vista,ligado:()=>pode()&&!!filme,cursor:()=>(repouso||cursor)&&ponteiro})).then(f=>{morador=f}).catch(()=>{});
}
/* A função troca sozinha enquanto a capa está à vista. Leitores de tela ouvem só o texto fixo. */
const funcao=$(".funcao"),FUNCOES=["Engenharia de Software","Full stack","Cibersegurança","Jogos em C++"];let vez=0;
function rolar(){
  if(!pode()||document.hidden||scrollY>H*.4||filme&&T<1)return;
  if(!funcao.children[1]){
    for(const t of FUNCOES){const l=document.createElement("i");l.setAttribute("aria-hidden","true");[...t].forEach((c,n)=>{const u=document.createElement("u");u.textContent=c===" "?"\u00a0":c;u.style.cssText=`--n:${n};--de:${n%2?115:-115}%`;l.append(u)});funcao.append(l)}
    funcao.children[1].classList.add("agora");
  }
  const linhas=[...funcao.querySelectorAll("i")];
  if(funcao.classList.contains("rolando"))vez=(vez+1)%linhas.length;
  funcao.classList.add("rolando");linhas.forEach((l,i)=>l.classList.toggle("agora",i===vez));
}
setInterval(rolar,2900);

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

// Quem mexe nas chaves do Aprimore assume o controle, e a cena redesenha na hora.
for(const [el,ev] of [[ap.acesso,"input"],[$(".simulate",cap.aprimore),"click"]])el.addEventListener(ev,()=>{ap.manual=true;acordar()});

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
  if(!pode()){limpar();corte=null;raiz.classList.remove("filme","freio","filme-espera");return}
  // Religado no topo, o filme recomeça pelas portas.
  if(filme){if(scrollY<H*.3)T=0;filme.nitido=false;raiz.classList.toggle("freio",!!freio);raiz.classList.toggle("mundo",mundo.ligado);return}
  ligando??=ligar().then(f=>{
    filme=f;antes=performance.now();
    if(location.hash||scrollY>H*.5)T=1;
    if(pode())raiz.classList.add("filme");
    raiz.classList.remove("filme-espera");
    acordar();
  }).catch(semFilme);
}
matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change",comecar);
new MutationObserver(comecar).observe(raiz,{attributes:true,attributeFilter:["data-gt-motion"]});
comecar();
