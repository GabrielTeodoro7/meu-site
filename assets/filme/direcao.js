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
const pe={aparelhos:$$(".aparelho",cap.pede),nota:$(".ticket",cap.pede),selo:$(".stamp",cap.pede)};
const ap={quadro:$(".study",cap.aprimore),linhas:$$(".frase span",cap.aprimore),agenda:$(".agenda",cap.aprimore),acesso:$(".acesso",cap.aprimore)};
const la={etapas:$$(".etapas li",cap.launch),porta:$(".porta",cap.launch),disco:$(".rotor",cap.launch),porcas:$(".bolts",cap.launch),cubo:$(".hub-back",cap.launch),pinca:$(".caliper",cap.launch)};
const he={porta:$(".porta",cap.heist),loja:$(".loja",cap.heist),planos:$$(".plano",cap.heist),equipe:$$(".crew input",cap.heist),saldo:$(".crew-result",cap.heist)};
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
  for(const e of la.etapas)e.classList.remove("agora");
}
// t: capítulo inteiro. p: a cena depois que o texto passa. e: entrada. s: quanto o próximo capítulo já cobriu.
function medir(a,coberto=0){
  const r=a.getBoundingClientRect(),texto=$(".case-copy",a).offsetHeight,ini=Math.max(0,texto-H*(celular()?.34:.62));
  const total=r.height-H*(1+coberto);
  for(const el of [$("figcaption",a)??$(".crew",a),$(".porta",a)])if(el)por(el,"--legenda",suave(H*.52,H*.18,r.top+texto).toFixed(2));
  return {a,r,texto,t:lim((H-r.top)/Math.max(1,r.height)),vivo:r.height>0&&r.top<H&&r.bottom>0,p:lim((-r.top-ini)/Math.max(1,total-ini)),e:lim((H-r.top)/H),s:coberto?lim((-r.top-r.height+2*H)/H):0};
}

/* PedeON: o pedido sai de uma tela, atravessa a imagem e chega à outra. */
function cenaPede({p,t,r,texto}){
  const c=celular(),dep=c?Math.max(0,r.top+texto+H*.02-H*.16):0;
  const [centro,vao,k,dx]=trilha(p,[[0,0,1,1,c?0:.235],[.10,0,1,1,0],[.26,0,1,1,0],[.40,1,1,1,0],[.56,1,1,1,0],[.70,2,1,1,0],[.80,2,1,1,0],[.96,1,c?.31:.25,c?.44:.66,0]]);
  pe.aparelhos.forEach((el,i)=>{
    const d=i-centro;
    por(el,"transform",`translate3d(${((d*vao+dx)*W).toFixed(1)}px,${dep.toFixed(1)}px,${(-Math.abs(d)*150*vao).toFixed(1)}px) rotateY(${(-d*30*vao-dx*46+(t-.4)*26*(1-Math.min(1,p*3))).toFixed(2)}deg) scale(${k.toFixed(4)})`);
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
  const c=celular(),dep=c?Math.max(0,r.top+texto-H*.06):0;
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
  const c=celular(),mostra=c?suave(-.02,.05,p-(r.top+texto>H*.75?1:0)):suave(H*.34,H*.10,r.top+texto);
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
function cenaHeist({p}){
  por(he.porta,"transform",`translateY(${(-102*suave(.02,.30,p)).toFixed(2)}%)`);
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
let filme=null,freio=null,pedindoFreio=false,T=0,visto=0,corte=null;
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
function desligar(){filme?.tela.remove();filme=freio=null;raiz.classList.remove("filme","freio","filme-espera");pedir()}
function chamarFreio(){
  if(pedindoFreio||!filme)return;pedindoFreio=true;
  import("./freio.js?v=1").then(m=>m.criarFreio(filme.gl)).then(m=>{freio=m;raiz.classList.add("freio");filme.nitido=false;pedir()}).catch(()=>{});
}
function ajustar(cheio){
  const {tela}=filme,w=tela.clientWidth,h=tela.clientHeight,d=Math.min(devicePixelRatio||1,2);
  const k=Math.min(d,Math.sqrt((cheio?3.6e6:filme.qualidade)/(w*h))),x=Math.max(2,Math.round(w*k)),y=Math.max(2,Math.round(h*k));
  if(tela.width!==x||tela.height!==y){tela.width=x;tela.height=y}
  return w/h;
}
function solNaTela(P,tela){
  const d=P.sol[2]-P.cam[2],a=Math.atan2(P.sol[1]-P.cam[1],d)-P.lente[1];
  return [50+50*(P.sol[0]-P.cam[0])/d*P.lente[2]/tela,50-50*Math.tan(a)*P.lente[2]];
}
const liso={S:0,Q:0,L:0,G:0,A:0,f:0};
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
  if(m.pede.vivo)cenaPede(m.pede);
  if(m.aprimore.r.height&&m.aprimore.r.top<H*1.2&&m.aprimore.r.bottom>0)cenaAprimore(m.aprimore);
  if(m.launch.vivo)cenaLaunch(m.launch);
  if(m.heist.vivo)cenaHeist(m.heist);else if(he.manual)autoEquipe(true);
  // O sol do perfil cresce até virar o laranja do PedeON.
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
      if(hf.height&&hf.top<H&&m.heist.r.bottom<0){
        cena="fim";const f=lim(-hf.top/Math.max(1,hf.height-H));continua=seguir("f",f,dt,7)|continua;
      }else if(freio&&(m.aprimore.s>0||m.launch.vivo&&m.aprimore.r.height===0||m.launch.vivo&&m.launch.r.top<=0)){
        cena="launch";continua=seguir("L",m.launch.p,dt,8)|seguir("G",m.launch.t,dt,8)|seguir("A",m.aprimore.r.height?m.aprimore.s:1,dt,8)|continua;
        if(m.launch.p>=1)cena=null;
      }
      if(m.aprimore.r.top<H*1.6||m.launch.r.top<H*2)chamarFreio();
    }
    filme.tela.style.visibility=cena?"visible":"hidden";
    if(cena!==corte){corte=cena;filme.nitido=false;if(cena)raiz.classList.add("filme")}
    if(cena){
      const mover=continua||rolou;
      if(mover||!filme.nitido){
        const tela=ajustar(!mover);filme.nitido=!mover;
        const tempo=agora/1000;
        if(cena==="capa"||cena==="fim"){
          const f=liso.f,P=cena==="capa"?filme.plano({T,S:liso.S,Q:liso.Q,tela,ponteiro:olhar,tempo}):
            filme.plano({T:mix(.30,1,lim(f/.62)),S:1-suave(.5,1,f),tela,ponteiro:olhar,tempo,dia:1,recuo:celular()?1:0});
          filme.desenhar(P,tempo);
          if(cena==="capa"){visto=1;const [x,y]=solNaTela(P,tela);por(iris,"--ix",x.toFixed(1)+"%");por(iris,"--iy",y.toFixed(1)+"%")}
        }else if(cena==="launch"){
          const p=liso.L,c=celular(),d=suave(.20,.36,p)-suave(.76,.88,p);
          freio({tela,ponteiro:olhar,abre:d,troca:suave(.58,.74,p),calor:suave(0,.12,p)*(1-suave(.17,.36,p)),giro:liso.G*9+suave(0,.2,p)*22+suave(.88,1,p)*9,
            farol:liso.A,entra:mix(.25,1,suave(.1,.9,liso.A)),lado:c?-.42*d:mix(.36,.27,d),alto:c?.26-2*Math.max(0,m.launch.r.top+m.launch.texto-H*.10)/H:0,longe:c?mix(1.95,2.7,d):mix(1.02,1.16,d)});
        }
        // Qualidade se ajusta ao aparelho. Parado, sai um quadro em resolução cheia.
        if(mover&&dt<79){filme.media=mix(filme.media,dt,.12);
          if(filme.media>25&&filme.qualidade>2.4e5){filme.qualidade*=.74;filme.media=17}
          else if(filme.media<12.5&&filme.qualidade<2.6e6){filme.qualidade*=1.22;filme.media=16}}
      }
    }
  }
  if(abrindo){
    const raio=suave(0,1,abre)*Math.hypot(W,H)*1.02;
    por(iris,"visibility","visible");por(iris,"clipPath",`circle(${raio.toFixed(1)}px at var(--ix,50%) var(--iy,42%))`);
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
    const p=document.createElement("div");p.className="portas";p.setAttribute("aria-hidden","true");p.innerHTML="<i>G</i><i>T</i>";
    hero.append(p);setTimeout(()=>p.remove(),2300);
  }
}
let ligando=null;
function comecar(){
  acordar();
  if(!pode()){limpar();raiz.classList.remove("filme","freio","filme-espera");return}
  if(filme){filme.nitido=false;if(freio)raiz.classList.add("freio");return}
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
