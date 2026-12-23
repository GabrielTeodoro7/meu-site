// Do "Ao vivo" ao Arcade, a página do TH acontece dentro do quarto dele. A rolagem escolhe a parada e a cena
// em assets/filme/quarto.js desenha. Sem animação ou sem placa de vídeo, cada parada vira uma foto da mesma cena.
const raiz=document.documentElement,$=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),aqui=u=>new URL(u,import.meta.url).href,poupa=navigator.connection?.saveData;
const vivo=()=>raiz.hasAttribute("data-serra");
let emFilme=false; // a página está montada para a cena em 3D, e não para as fotos
const TREINO=["peso","soco","jogo","bola"];
const PARTES=[["#aovivo","live"],["#conteudo","videos"],["#fe","fe"],["#lifestyle",...TREINO],["#resenha","noite"],["#redes","tchau"],["#parcerias","tchau"],[".creator-arcade","fliper"]].map(([s,...p])=>({el:$(s),p})).filter(q=>q.el);
const PASSOS=PARTES.flatMap(({el,p})=>p.map((nome,k)=>({el,nome,k,n:p.length,solta:!PARTES.some(q=>q.el===el.previousElementSibling)})));
const TEXTO={live:"O TH em miniatura na cadeira do setup, acenando, com o monitor, o microfone e o neon atrás.",videos:"O TH de costas, vendo a abertura TH vs. Breu no monitor.",fe:"O TH em silêncio diante de um vitral. A luz colorida entra pelo vidro e chega até ele.",
  noite:"O quarto inteiro visto do alto, com o TH trabalhando no computador.",tchau:"O TH no meio do quarto, com os dois braços para cima.",fliper:"O TH em cima de um caixote, jogando no fliperama do Universo GT.",
  peso:"O TH levantando uma barra.",soco:"O TH de luvas, acertando o saco de pancada.",jogo:"O TH no pufe, com o controle na mão.",bola:"O TH fazendo embaixadinha."};

/* Fotos: uma por parada, pedida quando a seção chega perto. */
const foto=(nome,duas)=>{const q=document.createElement("picture");q.className="cena";
  q.innerHTML=`${duas?'<source media="(max-aspect-ratio:1/1)">':""}<img alt="${TEXTO[nome]}" width="${duas?1600:640}" height="${duas?900:800}" decoding="async">`;q.dataset.foto=nome;return q};
const olheiro=new IntersectionObserver(vistos=>{for(const {target,isIntersecting} of vistos)if(isIntersecting&&!emFilme&&!poupa){
  olheiro.unobserve(target);const n=target.dataset.foto,s=$("source",target);if(s)s.srcset=aqui(`quarto/${n}-p.webp`);$("img",target).src=aqui(`quarto/${n}.webp`)}},{rootMargin:"90% 0px"});
for(const {el,p} of PARTES)if(p.length===1&&el.id!=="parcerias")el.prepend(foto(p[0],true));
const treino=$("#lifestyle"),itens=$$(".life-card",treino);
itens.forEach((a,k)=>a.prepend(foto(TREINO[k])));
// Os quatro gostos dividem uma tela só, presa enquanto o boneco troca de atividade.
const fixa=document.createElement("div");fixa.className="fixa";fixa.append(...treino.children);treino.append(fixa);
const fotos=()=>$$(".cena").forEach(q=>{if(!$("img",q).src)olheiro.observe(q)});

/* Leva a página até uma das quatro atividades. */
const ir=k=>{const r=treino.getBoundingClientRect();scrollTo({top:scrollY+r.top+(r.height-innerHeight)*(k+.55)/4,behavior:"smooth"})};
const botoes=itens.map((a,k)=>{const b=document.createElement("button"),h=$("h3",a);b.type="button";b.append(...h.childNodes);h.append(b);b.addEventListener("click",()=>ir(k));return b});
addEventListener("hashchange",()=>{if(emFilme&&location.hash==="#muay-thai")setTimeout(ir,60,1)});

/* Troca a montagem da página. Quem está lendo continua no mesmo ponto, e um salto já começado chega ao destino. */
// As publicações chegam depois do salto e empurram a página. O destino de um link fica no lugar até a pessoa mexer.
function segurar(vai){
  let visto=false;const fim=new AbortController(),o=new ResizeObserver(()=>{if(visto)vai();visto=true}),soltar=()=>{o.disconnect();fim.abort()};
  $$(".creator-main>*").forEach(e=>o.observe(e));setTimeout(soltar,5000);
  for(const t of ["wheel","touchstart","pointerdown","keydown"])addEventListener(t,soltar,{passive:true,signal:fim.signal});
}
const ancora=v=>{raiz.style.overflowAnchor=document.body.style.overflowAnchor=v};
// O elemento no meio da tela ou, com uma caixa aberta por cima, a seção que passa por ali.
const lugar=()=>{const m=innerHeight/2,e=document.elementFromPoint(innerWidth/2,m)?.closest("main *")??$$(".creator-main>*").find(q=>{const r=q.getBoundingClientRect();return r.top<=m&&r.bottom>m});return e&&{e,topo:e.getBoundingClientRect().top,hora:performance.now()}};
// Ligar ou parar também muda a altura do começo da página, antes da montagem. Por isso o ponto de leitura é guardado já no clique.
let lido=null;for(const t of ["click","change"])document.addEventListener(t,()=>{lido=lugar()},true);
function montagem(usa){
  const montada=raiz.classList.contains("quarto"),salto=!montada&&$(":target"),onde=salto?null:montada&&lido&&performance.now()-lido.hora<1500?lido:lugar();
  // A rolagem da página obedece ao body, por isso a âncora do navegador é desligada nos dois.
  const trocou=usa!==emFilme;if(salto||onde)ancora("none");emFilme=usa;raiz.classList.add("quarto");raiz.classList.toggle("quarto-filme",usa);botoes.forEach(b=>{b.disabled=!usa});
  if(salto){
    const vai=perto=>usa&&salto.id==="muay-thai"?ir(1):salto.scrollIntoView({behavior:perto?"instant":"auto"});
    vai(Math.abs(salto.getBoundingClientRect().top)<innerHeight);segurar(vai);
  }
  else if(trocou&&onde&&treino.contains(onde.e))treino.scrollIntoView({behavior:"instant"});
  else if(onde){const desvio=Math.trunc(onde.e.getBoundingClientRect().top-onde.topo);if(Math.abs(desvio)>1)scrollBy({top:desvio,behavior:"instant"})}
  requestAnimationFrame(()=>requestAnimationFrame(()=>ancora("")));
  if(!usa)fotos();
}

/* Cena em 3D. */
let filme=null,placa=null,rodando=null,semPlaca=false,perdas=0,vez=0;
let cedeu=0;const respiro=()=>performance.now()-cedeu<6?null:new Promise(r=>setTimeout(()=>{cedeu=performance.now();r()}));
async function abrirPlaca(){
  const {abrirWebGL}=await import("../filme/placa.js?v=1"),tela=document.createElement("canvas");tela.className="quarto-tela";tela.setAttribute("aria-hidden","true");
  const gl=abrirWebGL(tela,{alpha:false,antialias:true,depth:true});if(!gl)throw Error("sem placa de vídeo");
  tela.addEventListener("webglcontextlost",e=>{e.preventDefault();tela.remove();filme=placa=rodando=null;semPlaca=++perdas>1;sincronizar()});
  return {gl,tela};
}
async function rodar({gl,tela}){
  const imagem=async u=>createImageBitmap(await fetch(aqui(u)).then(r=>{if(!r.ok)throw Error(u);return r.blob()}),{premultiplyAlpha:"none",colorSpaceConversion:"none"});
  const [m,luz,breu]=await Promise.all([import("../filme/quarto.js?v=1"),imagem("quarto-luz.webp?v=1"),imagem("breu.webp"),document.fonts.load("100px Anton","TH")]);
  const desenhar=await m.criarQuarto(gl,{luz,breu,respiro});document.body.prepend(tela);return {tela,desenhar};
}
async function sincronizar(){
  const esta=++vez;
  if(vivo()&&!semPlaca)try{await(placa??=abrirPlaca())}catch{semPlaca=true}
  if(esta!==vez)return;
  const usa=vivo()&&!semPlaca;montagem(usa);
  if(!usa){if(filme)filme.tela.style.visibility="hidden";return}
  try{const pronto=await(rodando??=placa.then(rodar));if(esta!==vez)return;filme=pronto}catch{if(esta!==vez)return;semPlaca=true;return sincronizar()}
  pedir();
}

let pedido=0,antes=0,pintou=0,liso=null,tempo=0,ponteiro=[0,0],olhar=[0,0],media=17,pontos=1.4e6,teto=2.7e6,claro=0;
const pedir=()=>{if(!pedido)pedido=requestAnimationFrame(quadro)};
function quadro(agora){
  pedido=0;const dt=Math.min(80,agora-antes);antes=agora;if(!filme||!emFilme||document.hidden)return;
  const H=innerHeight,caixas=new Map(PARTES.map(({el})=>[el,el.getBoundingClientRect()]));
  const perto=[...caixas.values()].some(r=>r.height&&r.top<H&&r.bottom>0);filme.tela.style.visibility=perto?"visible":"hidden";if(!perto){liso=null;return}
  // Cada parada soma de 0 a 1 enquanto a seção dela sobe. A soma diz onde a câmera está.
  // Depois de uma seção opaca não há caminho para mostrar: a câmera já espera no lugar.
  let s=0,atual=0;PASSOS.forEach(({el,k,n,solta},i)=>{const r=caixas.get(el),a=k?(-r.top-(r.height-H)*k/n)/(H*.34)+.5:solta?(H*1.5-r.top)/(H*.4):(H*.94-r.top)/(H*.62);if(i&&r.height)s+=lim(a);if(el===treino&&k&&a>.5)atual=k});
  liso=liso===null?s:Math.abs(s-liso)>1.5?s-Math.sign(s-liso):liso;liso+=(s-liso)*(1-Math.exp(-dt/110));const parado=Math.abs(s-liso)<.0008;if(parado)liso=s;
  itens.forEach((a,k)=>{const e=k===atual;if(a.classList.contains("agora")!==e){a.classList.toggle("agora",e);botoes[k].setAttribute("aria-current",e)}});
  tempo+=dt/1000;media+=(dt-media)*.06;
  // A nitidez sobe enquanto sobra folga e desce se o aparelho apertar. O teto volta aos poucos, porque o aperto pode ter sido passageiro.
  teto=Math.min(2.7e6,teto*1.0002);
  // Sem rolagem, metade dos quadros basta.
  if(media>24&&pontos>2.2e5){teto=pontos*=.8;media=18}else if(media<17.6&&pontos<teto){pontos=Math.min(teto,pontos*1.12);media=18.5}
  if((parado||media>30)&&agora-pintou<28){pedir();return}pintou=agora;
  // No tema claro a lâmpada do quarto acende.
  claro+=((raiz.dataset.theme==="light")-claro)*.12;olhar=olhar.map((v,i)=>v+(ponteiro[i]-v)*.12);
  const {tela}=filme,w=tela.clientWidth,h=tela.clientHeight,k=Math.min(devicePixelRatio||1,Math.sqrt(pontos/(w*h))),x=Math.round(w*k),y=Math.round(h*k);
  if(Math.abs(tela.width-x)>8||Math.abs(tela.height-y)>8){tela.width=x;tela.height=y}
  const i=Math.min(PASSOS.length-1,Math.floor(liso)),A=PASSOS[i],B=PASSOS[Math.min(PASSOS.length-1,i+1)],q=liso-i,alta=w<=h*1.05;
  // O boneco fica no meio da parte da tela que a seção deixa livre, e entra com ela.
  const meio=({el,solta})=>{const y=caixas.get(el).top/H;return alta?lim(y+.30,.32,1.1):solta?lim(y+.49,.49,1.2):.49},c=meio(A)+(meio(B)-meio(A))*q*q*(3-2*q);
  filme.desenhar({de:A.nome,para:B.nome,q,t:tempo,tela:w/h,ponteiro:olhar,lado:alta?0:.30,sobe:1-2*c,claro});
  pedir();
}
addEventListener("scroll",pedir,{passive:true});addEventListener("resize",pedir);document.addEventListener("visibilitychange",pedir);
if(matchMedia("(pointer:fine)").matches)addEventListener("pointermove",e=>{ponteiro=[e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1]},{passive:true});

const folha=document.createElement("link");folha.rel="stylesheet";folha.href=aqui("quarto.css?v=2");
folha.addEventListener("load",()=>{sincronizar();new MutationObserver(sincronizar).observe(raiz,{attributes:true,attributeFilter:["data-serra"]})});
document.head.append(folha);
// A cena começa a baixar junto com a folha.
if(vivo()){rodando=(placa=abrirPlaca()).then(rodar);rodando.catch(()=>{})}
