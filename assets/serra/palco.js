// Da abertura ao Arcade, a página do TH acontece dentro do quarto dele. A rolagem escolhe a parada e a cena
// em assets/filme/quarto.js desenha. Sem animação ou sem placa de vídeo, cada parada vira uma foto da mesma cena.
import {abrirWebGL} from "../filme/placa.js?v=1";
const raiz=document.documentElement,$=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),aqui=u=>new URL(u,import.meta.url).href;
const vivo=()=>raiz.hasAttribute("data-serra");
let emFilme=false; // a página está montada para a cena em 3D, e não para as fotos
const TREINO=["peso","soco","jogo","bola"];
const PARTES=[[".creator-hero","oi"],[".studio-view","pega","fone"],["#aovivo","live"],["#conteudo","videos"],["#fe","fe"],["#lifestyle",...TREINO],["#resenha","noite"],["#redes","tchau"],["#parcerias","tchau"],[".creator-arcade","fliper"]].map(([s,...p])=>({el:$(s),p})).filter(q=>q.el);
const PASSOS=PARTES.flatMap(({el,p})=>p.map((nome,k)=>({el,nome,k,n:p.length,solta:!PARTES.some(q=>q.el===el.previousElementSibling)})));
const TEXTO={live:"O TH em miniatura na cadeira do setup, acenando, com o monitor, o microfone e o neon atrás.",videos:"O TH de costas diante do monitor com o letreiro TH.",fe:"O TH em silêncio diante de um vitral. A luz colorida entra pelo vidro e chega até ele.",
  noite:"O quarto inteiro visto do alto, com o TH trabalhando no computador.",tchau:"O TH no meio do quarto, com os dois braços para cima.",fliper:"O TH em cima de um caixote, jogando no fliperama do Universo GT.",
  peso:"O TH levantando uma barra.",soco:"O TH de luvas, acertando o saco de pancada.",jogo:"O TH no pufe, com o controle na mão.",bola:"O TH fazendo embaixadinha."};

/* Fotos: uma por parada, pedida quando a seção chega perto. */
const foto=(nome,duas)=>{const q=document.createElement("picture");q.className="cena";
  q.innerHTML=`${duas?'<source media="(max-aspect-ratio:1/1)">':""}<img alt="${TEXTO[nome]}" width="${duas?1600:640}" height="${duas?900:800}" decoding="async">`;q.dataset.foto=nome;return q};
const olheiro=new IntersectionObserver(vistos=>{for(const {target,isIntersecting} of vistos)if(isIntersecting&&!emFilme){
  olheiro.unobserve(target);const n=target.dataset.foto,v=n==="videos"?"?v=2":"",s=$("source",target);if(s)s.srcset=aqui(`quarto/${n}-p.webp${v}`);$("img",target).src=aqui(`quarto/${n}.webp${v}`)}},{rootMargin:"90% 0px"});
const capa=$(".creator-hero"),vista=$(".vista"),passagem=$(".studio-view"),treino=$("#lifestyle"),itens=$$(".life-card",treino);
const fotos=()=>$$(".cena").forEach(q=>{if(!$("img",q).src)olheiro.observe(q)});

/* Leva a página até uma das quatro atividades. */
const ir=k=>{const r=treino.getBoundingClientRect();scrollTo({top:scrollY+r.top+(r.height-innerHeight)*(k+.55)/4,behavior:"smooth"})};
let botoes=[];
function prepararQuarto(){
  for(const {el,p} of PARTES)if(TEXTO[p[0]]&&p.length===1&&el.id!=="parcerias")el.prepend(foto(p[0],true));
  itens.forEach((a,k)=>a.prepend(foto(TREINO[k])));
  // Os quatro gostos dividem uma tela só, presa enquanto o boneco troca de atividade.
  const fixa=document.createElement("div");fixa.className="fixa";fixa.append(...treino.children);treino.append(fixa);
  botoes=itens.map((a,k)=>{const b=document.createElement("button"),h=$("h3",a);b.type="button";b.append(...h.childNodes);h.append(b);b.addEventListener("click",()=>ir(k));return b});
}
addEventListener("hashchange",()=>{if(emFilme&&location.hash==="#muay-thai")setTimeout(ir,60,1)});

/* Troca a montagem da página. Quem está lendo continua no mesmo ponto, e um salto já começado chega ao destino. */
// As publicações chegam depois do salto e empurram a página. O destino de um link fica no lugar até a pessoa mexer.
function segurar(vai,{tempo=5000,primeiro=false,destino=location.hash}={}){
  let visto=primeiro,quadro=0,assentar=0;const fim=new AbortController();
  const o=new ResizeObserver(()=>{
    if(visto){
      vai();
      // O navegador pode ajustar o scroll depois da correção no observador.
      if(primeiro){
        if(!quadro)quadro=requestAnimationFrame(()=>{quadro=0;vai()});
        clearTimeout(assentar);assentar=setTimeout(vai,120);
      }
    }
    visto=true;
  });
  const soltar=()=>{o.disconnect();cancelAnimationFrame(quadro);clearTimeout(assentar);fim.abort()};
  // Bordas e respiros também empurram a leitura, mesmo com o conteúdo do mesmo tamanho.
  $$(".creator-main,.creator-main>*").forEach(e=>o.observe(e,{box:"border-box"}));setTimeout(soltar,tempo);
  for(const t of ["wheel","touchstart","pointerdown","keydown","resize"])addEventListener(t,soltar,{passive:true,signal:fim.signal});
  // O hash já pode estar aplicado quando o navegador entrega o evento do próprio salto.
  addEventListener("hashchange",()=>{if(location.hash!==destino)soltar()},{signal:fim.signal});
  return soltar;
}
// O quarto pode já estar montado quando a pessoa toca num objeto. Nesse caso
// também precisamos preservar o destino enquanto fotos e outros blocos carregam.
let soltarSalto;
const focoConteudo=":is(#live-links + button,#live-links a,#clips-ui button,#creator-feed a,#creator-feed button,#creator-search):focus";
function vigiarSalto(salto){
  soltarSalto?.();
  const alinhar=()=>{
    const controle=salto.querySelector(focoConteudo);
    (controle||salto).scrollIntoView({behavior:"instant",block:controle?"center":"start"});
  };
  if(!emFilme){alinhar();soltarSalto=segurar(alinhar,{primeiro:true});}
}
// Mover uma seção no DOM pode apagar :target no WebKit sem mudar o endereço.
const alvoQuarto=()=>pontos.some(a=>a.hash===location.hash)
  ?document.getElementById(location.hash.slice(1)):null;
addEventListener("hashchange",()=>{
  if(emFilme||!raiz.classList.contains("quarto"))return;
  const salto=alvoQuarto();
  if(salto)vigiarSalto(salto);
});
const ancora=v=>{raiz.style.overflowAnchor=document.body.style.overflowAnchor=v};
// O elemento no meio da tela ou, com uma caixa aberta por cima, a seção que passa por ali.
const lugar=()=>{const m=innerHeight/2,e=document.elementFromPoint(innerWidth/2,m)?.closest("main *")??$$(".creator-main>*").find(q=>{const r=q.getBoundingClientRect();return r.top<=m&&r.bottom>m});return e&&{e,topo:e.getBoundingClientRect().top,hora:performance.now()}};
// Ligar ou parar também muda a altura do começo da página, antes da montagem. Por isso o ponto de leitura é guardado já no clique.
let lido=null;for(const t of ["click","change"])document.addEventListener(t,()=>{lido=lugar()},true);
let pedidoAnterior=vivo(),soltarTroca;
// Consumido uma vez: trocas entre animação e fotos não repetem o salto inicial.
let consumirGesto=()=>null;
function montagem(usa){
  const saiuDoHash=consumirGesto();
  // O campo selecionado tem prioridade sobre a âncora, mas não sobre a rolagem manual.
  const campo=saiuDoHash!==location.hash&&!raiz.classList.contains("quarto")&&$(focoConteudo+",:is(#creator-share,#community-share,[id$=share-status] input):focus");
  consumirGesto=()=>null;
  const montada=raiz.classList.contains("quarto"),salto=!montada&&!campo&&saiuDoHash!==location.hash&&(alvoQuarto()||$(":target")),onde=salto?null:montada&&lido&&performance.now()-lido.hora<1500?lido:lugar();
  const mudouPedido=pedidoAnterior!==vivo();
  pedidoAnterior=vivo();
  if(mudouPedido)soltarTroca?.();
  // A rolagem da página obedece ao body, por isso a âncora do navegador é desligada nos dois.
  const trocou=usa!==emFilme;if(salto||onde)ancora("none");emFilme=usa;raiz.classList.add("quarto");raiz.classList.toggle("quarto-filme",usa);botoes.forEach(b=>{b.disabled=!usa});
  if(salto){
    const vai=perto=>usa&&salto.id==="muay-thai"?ir(1):salto.scrollIntoView({behavior:perto?"instant":"auto"});
    if(!usa)vigiarSalto(salto);
    else{vai(Math.abs(salto.getBoundingClientRect().top)<innerHeight);segurar(vai);}
  }
  else if(trocou&&onde&&treino.contains(onde.e))treino.scrollIntoView({behavior:"instant"});
  // A passagem entre a abertura e o "Ao vivo" só existe com a animação ligada.
  else if(trocou&&onde&&passagem.contains(onde.e))$("#aovivo").scrollIntoView({behavior:"instant"});
  else if(onde){
    const corrigir=()=>{if(!onde.e.isConnected)return;const desvio=Math.round(onde.e.getBoundingClientRect().top-onde.topo);if(Math.abs(desvio)>1)scrollBy({top:desvio,behavior:"instant"})};
    corrigir();
    // Imagens/textos logo acima podem mudar de altura após a troca, mesmo sem WebGL.
    if(montada&&mudouPedido)soltarTroca=segurar(corrigir,{tempo:900,primeiro:true});
  }
  requestAnimationFrame(()=>requestAnimationFrame(()=>ancora("")));
  if(campo){
    const manter=()=>{
      if(document.activeElement===campo)campo.scrollIntoView({block:"nearest",behavior:"instant"});
    };
    manter();
    const soltar=segurar(manter,{primeiro:true,tempo:1200});
    campo.addEventListener("blur",soltar,{once:true});
  }
  if(!usa)fotos();
}

/* Cena em 3D. */
let filme=null,placa=null,rodando=null,semPlaca=false,perdas=0,vez=0;
let cedeu=0;const respiro=()=>performance.now()-cedeu<6?null:new Promise(r=>setTimeout(()=>{cedeu=performance.now();r()}));
async function abrirPlaca(){
  const tela=document.createElement("canvas");tela.className="quarto-tela";tela.setAttribute("aria-hidden","true");
  const gl=abrirWebGL(tela,{alpha:false,antialias:true,depth:true});if(!gl)throw Error("sem placa de vídeo");
  tela.addEventListener("webglcontextlost",e=>{e.preventDefault();tela.remove();filme=placa=rodando=null;raiz.classList.remove("quarto-vivo");semPlaca=++perdas>1;sincronizar()});
  return {gl,tela};
}
async function rodar({gl,tela}){
  const carga=new AbortController();
  let prazo;
  // A luz passa pelo canvas 2D antes de ir à GPU. Usar ImageBitmap nessa etapa
  // derrubou o processo do WebKit em tela larga; o decoder de Image evita essa passagem.
  const imagem=async u=>{
    const blob=await fetch(aqui(u),{signal:carga.signal}).then(r=>{if(!r.ok)throw Error(u);return r.blob()});
    const url=URL.createObjectURL(blob);
    try{const img=new Image();img.src=url;await img.decode();return img}
    finally{URL.revokeObjectURL(url)}
  };
  // Se a rede deixar um recurso pendurado, volta às fotos. Uma resposta tardia não remonta a cena.
  const [m,luz]=await Promise.race([
    Promise.all([import("../filme/quarto.js?v=3"),imagem("quarto-luz.webp?v=1"),document.fonts.load("100px Anton","TH")]),
    new Promise((_,falhou)=>{prazo=setTimeout(()=>falhou(Error("tempo de carga do quarto")),8000)})
  ]).finally(()=>{clearTimeout(prazo);carga.abort()});
  // A capa do vídeo no monitor só aparece mais para baixo, então é pedida na primeira rolagem.
  const desenhar=await m.criarQuarto(gl,{luz,respiro});
  // Na abertura a cena entra por baixo da foto igual a ela. Nas outras seções ela clareia aos poucos.
  if(vista.getBoundingClientRect().bottom>0)tela.style.animation="none";
  return {tela,desenhar};
}
async function sincronizar(){
  const esta=++vez;
  if(vivo()&&!semPlaca)try{await(placa??=abrirPlaca())}catch{semPlaca=true}
  if(esta!==vez)return;
  const usa=vivo()&&!semPlaca;montagem(usa);
  if(!usa){if(filme)filme.tela.style.visibility="hidden";raiz.classList.remove("quarto-vivo");objetos.style.opacity=objetos.style.visibility="";pontos.forEach(a=>{a.style.translate=""});return}
  try{const pronto=await(rodando??=placa.then(rodar));if(esta!==vez)return;filme=pronto;if(!pronto.tela.isConnected)document.body.prepend(pronto.tela)}catch{if(esta!==vez)return;semPlaca=true;return sincronizar()}
  pedir();
}

let pedido=0,antes=0,pintou=0,liso=null,tempo=0,ponteiro=[0,0],olhar=[0,0],media=17,nitidez=1.4e6,teto=2.7e6,claro=0;
// Os objetos da abertura acompanham a câmera. O terceiro é o próprio TH, medido a partir dos pés. Com a página deitada, o ponto da
// cruz fica acima dela, fora do título. Em pé, vale o último.
const objetos=$(".pontos"),pontos=$$("a",objetos),OBJETOS=[[-.80,.62,.98],[-1.36,1.50,1.56],[0,-.12,.62],[1.52,.85,1.36],[.62,.02,.50],[-2.15,1.02,2.36],[.70,1.70,1.53],[-2.15,1.02,1.93]];
const pedir=()=>{if(!pedido)pedido=requestAnimationFrame(quadro)};
function quadro(agora){
  pedido=0;const dt=Math.min(80,agora-antes);antes=agora;if(!filme||!emFilme||document.hidden)return;
  const H=innerHeight,caixas=new Map(PARTES.map(({el})=>[el,el.getBoundingClientRect()]));
  const perto=[...caixas.values()].some(r=>r.height&&r.top<H&&r.bottom>0);filme.tela.style.visibility=perto?"visible":"hidden";if(!perto){liso=null;return}
  // Cada parada soma de 0 a 1 enquanto a seção dela sobe. A soma diz onde a câmera está. Na abertura ela anda já na primeira rolagem.
  // Depois de uma seção opaca não há caminho para mostrar: a câmera já espera no lugar.
  let s=0,atual=0;PASSOS.forEach(({el,k,n,solta},i)=>{const r=caixas.get(el),a=k?(-r.top-(r.height-H)*k/n)/(H*(el===treino?.34:.5))+.5:el===passagem?scrollY/Math.min(H*.6,r.top+scrollY-H/2):solta?(H*1.5-r.top)/(H*.4):(H*.94-r.top)/(H*.62);if(i&&r.height)s+=lim(a);if(el===treino&&k&&a>.5)atual=k});
  liso=liso===null?s:Math.abs(s-liso)>1.5?s-Math.sign(s-liso):liso;liso+=(s-liso)*(1-Math.exp(-dt/110));const parado=Math.abs(s-liso)<.0008;if(parado)liso=s;
  passagem.classList.toggle("vai",s>1.9);
  itens.forEach((a,k)=>{const e=k===atual;if(a.classList.contains("agora")!==e){a.classList.toggle("agora",e);botoes[k].setAttribute("aria-current",e)}});
  tempo+=dt/1000;media+=(dt-media)*.06;
  // A nitidez sobe enquanto sobra folga e desce se o aparelho apertar. O teto volta aos poucos, porque o aperto pode ter sido passageiro.
  teto=Math.min(2.7e6,teto*1.0002);
  // Sem rolagem, metade dos quadros basta.
  if(media>24&&nitidez>2.2e5){teto=nitidez*=.8;media=18}else if(media<17.6&&nitidez<teto){nitidez=Math.min(teto,nitidez*1.12);media=18.5}
  if((parado||media>30)&&agora-pintou<28){pedir();return}pintou=agora;
  // No tema claro a lâmpada do quarto acende.
  claro+=((raiz.dataset.theme==="light")-claro)*.12;olhar=olhar.map((v,i)=>v+(ponteiro[i]-v)*.12);
  const {tela}=filme,w=tela.clientWidth,h=tela.clientHeight,k=Math.min(devicePixelRatio||1,Math.sqrt(nitidez/(w*h))),x=Math.round(w*k),y=Math.round(h*k);
  if(Math.abs(tela.width-x)>8||Math.abs(tela.height-y)>8){tela.width=x;tela.height=y}
  const i=Math.min(PASSOS.length-1,Math.floor(liso)),A=PASSOS[i],B=PASSOS[Math.min(PASSOS.length-1,i+1)],q=liso-i,alta=w<=h*1.05;
  // O boneco fica no meio da parte da tela que a seção deixa livre, e entra com ela.
  // Na abertura o quarto fica parado e o texto sobe por cima dele.
  const v=vista.getBoundingClientRect(),emPe=v.width<v.height*1.5,m=q*q*(3-2*q);
  const meio=({el,solta})=>{const y=caixas.get(el).top/H;return el===capa?(v.top+scrollY+v.height/2)/h:el===passagem?.44:alta?lim(y+.30,.32,1.1):solta?lim(y+.49,.49,1.2):.49},lado=n=>(n.el===capa?emPe:alta)?0:.30;
  let c=meio(A)+(meio(B)-meio(A))*m;
  // No celular, o texto da abertura ainda cobre o alto da tela: a cena desce um pouco para a parte livre não mostrar o vazio na frente do piso.
  if(emPe&&!i)c+=.2*lim((q-.35)/.3)*lim((1-q)/.3);
  const {VP,ele}=filme.desenhar({de:A.nome,para:B.nome,q,t:tempo,tela:w/h,ponteiro:olhar,lado:lado(A)+(lado(B)-lado(A))*m,sobe:1-2*c,claro,moldura:{alta:emPe,k:h/v.height}});
  raiz.classList.add("quarto-vivo");
  objetos.style.opacity=lim(1-liso*7);objetos.style.visibility=liso<.14?"":"hidden";
  if(liso<.14)pontos.forEach((a,i)=>{
    const p=i===2?OBJETOS[2].map((n,e)=>n+ele[e]):OBJETOS[i===5&&emPe?7:i],eixo=e=>VP[e]*p[0]+VP[4+e]*p[1]+VP[8+e]*p[2]+VP[12+e],z=eixo(3);
    a.style.translate=`calc(${lim((eixo(0)/z*.5+.5)*w,24,w-24).toFixed(1)}px - 50%) calc(${((.5-eixo(1)/z*.5)*h-v.top).toFixed(1)}px - 50%)`;
  });
  pedir();
}
addEventListener("scroll",pedir,{passive:true});addEventListener("resize",pedir);document.addEventListener("visibilitychange",pedir);
if(matchMedia("(pointer:fine)").matches)addEventListener("pointermove",e=>{ponteiro=[e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1]},{passive:true});

export function iniciar(gesto,cancelar,pressionando){
  consumirGesto=gesto;
  const folha=document.createElement("link");folha.rel="stylesheet";folha.href=aqui("quarto.css?v=5");
  // Uma folha pendurada também deve deixar a navegação, atividades e foto do HTML.
  const prazo=setTimeout(falhou,8000);
  function falhou(){
    clearTimeout(prazo);cancelar();passagem.remove();folha.remove();placa=rodando=null;
  }
  folha.addEventListener("error",falhou,{once:true});
  folha.addEventListener("load",()=>{
    clearTimeout(prazo);
    if(!folha.isConnected)return; // A resposta tardia não deve remontar a página.
    // Não mude a posição de um controle entre pressionar e soltar.
    function montar(){
      if(pressionando()||$(":is(button,a,input,select,summary):active")){requestAnimationFrame(montar);return}
      prepararQuarto();sincronizar();new MutationObserver(sincronizar).observe(raiz,{attributes:true,attributeFilter:["data-serra"]});
    }
    montar();
  },{once:true});
  document.head.append(folha);
  // A cena começa a baixar junto com a folha.
  if(vivo()){rodando=(placa=abrirPlaca()).then(rodar);rodando.catch(()=>{})}
}
