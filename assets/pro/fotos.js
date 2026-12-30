// Modo Pro sem animação: a mesma história em fotos das próprias cenas 3D da página.
// Só carrega com o movimento desligado, ou quando alguém usa o botão do topo.
const raiz=document.documentElement,$=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const url=nome=>new URL(`./fotos/${nome}.webp`,import.meta.url).href;

function foto(nome,alt,w,h,retrato){
  const quadro=document.createElement("picture"),imagem=new Image(w,h);
  quadro.className="foto";
  if(retrato){
    const em_pe=document.createElement("source");
    em_pe.media="(max-aspect-ratio:1/1)";em_pe.width=880;em_pe.height=1100;quadro.append(em_pe);
  }
  imagem.decoding="async";imagem.alt=alt;imagem.dataset.foto=nome;quadro.append(imagem);
  return quadro;
}
// Cada capítulo busca as próprias fotos a uma tela de distância. O lazy nativo começaria já na capa.
const olheiro=new IntersectionObserver(vistos=>{
  for(const {target,isIntersecting} of vistos)if(isIntersecting&&!gtAnima()){
    olheiro.unobserve(target);
    for(const i of $$("[data-foto]",target)){const n=i.dataset.foto,s=i.previousElementSibling;if(s)s.srcset=url(n+"-p");i.src=url(n);i.removeAttribute("data-foto")}
  }
},{rootMargin:"100% 0px"});
const vigiar=()=>{for(const n of ["pede","aprimore","launch","track"]){const a=$("."+n);olheiro.unobserve(a);olheiro.observe(a)}};
function capa(capitulo,...fotos){
  const quadro=document.createElement("div"),credito=document.createElement("small");
  quadro.className="capa foto";credito.textContent="Cena em 3D feita para esta página";
  quadro.append(...fotos,credito);$("."+capitulo).prepend(quadro);
}
function montar(){
  capa("pede",foto("pede","Rua vista do alto no fim da tarde. Um risco de luz leva o pedido dos telhados até o restaurante.",1760,990,true));
  capa("aprimore",foto("aprimore","Caderno aberto com a frase “Toda criança aprende do seu jeito.” em letras coloridas de brinquedo.",1760,990,true),
    foto("aprimore-contraste","O mesmo caderno em alto contraste, com letras amarelas sobre folha preta.",1760,990,true));
  capa("launch",foto("launch","Freio desmontado no ar: disco perfurado, pastilhas, parafusos e pinça laranja.",1680,945,true));
  capa("track",foto("estrada","Estrada do Cerrado antes do amanhecer. Um carro laranja segue para o pórtico com as placas PedeON, Aprimore, LaunchControl e DEU BICHO!",1760,990,true));
  const rua=$$(".pede .aparelho"),passos=$$(".etapas li");
  ["Fim de tarde. No celular do cliente, o cardápio do PedeON.","Começo da noite. Em frente ao restaurante, a fila com o pedido 1001.","Noite fechada. A área do entregador com o pedido pronto para retirada."]
    .forEach((alt,i)=>rua[i].prepend(foto("pede-"+(i+1),alt,840,1260)));
  ["Roda montada, com a pinça laranja atrás dos raios.","Roda fora: disco, parafusos e pinça se separando.","Disco, pastilha gasta e pinça lado a lado.","Pastilha nova chegando ao disco.","Freio montado de novo."]
    .forEach((alt,i)=>passos[i].prepend(foto("launch-"+(i+1),alt,600,450)));
}
// Parado, o HappyMart aparece com a turma completa.
const turma=()=>{$('.crew [value="4"]').checked=true};

let pedidoFolha,montado=false,tentativa=0;
function folha(){
  if(montado)return Promise.resolve(true);
  if(pedidoFolha)return pedidoFolha;
  // A folha é opcional: não bloqueia a capa nem monta quadros sem estilos.
  pedidoFolha=new Promise(pronto=>{
    const l=document.createElement("link");l.id="fotos-css";l.href=new URL("./fotos.css?v=3"+(tentativa?"&retry="+tentativa:""),import.meta.url).href;
    const preload=l.relList?.supports?.("preload");
    l.rel=preload?"preload":"stylesheet";if(preload)l.as="style";
    const prazo=setTimeout(falhou,8000);
    function falhou(){
      if(!l.isConnected||l.dataset.ready)return;
      clearTimeout(prazo);l.remove();pedidoFolha=null;tentativa++;raiz.dataset.fotos="falhou";pronto(false);
    }
    l.addEventListener("error",falhou,{once:true});
    function estilizada(){
      if(!l.isConnected)return;
      clearTimeout(prazo);
      function montarQuandoLivre(){
        if(!l.isConnected)return;
        const g=$("[data-pro-gesto]")?.dataset.proGesto||"",idade=performance.now()-Number(g.slice(1));
        if(g[0]==="p"&&idade<5000||g[0]==="s"&&idade<350||$(":is(button,a,input,select,summary,label):active")){
          requestAnimationFrame(montarQuandoLivre);return;
        }
        const parado=!gtAnima(),voltar=parado?marcar(true):()=>{};
        $("[data-pro-gesto]")?.removeAttribute("data-pro-gesto");
        montar();montado=true;l.dataset.ready="true";delete raiz.dataset.fotos;
        if(parado){raiz.setAttribute("data-pro-fotos","");voltar();vigiar()}
        pronto(true);
      }
      montarQuandoLivre();
    }
    if(preload)l.addEventListener("load",()=>{
      if(!l.isConnected)return;
      l.addEventListener("load",estilizada,{once:true});l.rel="stylesheet";
    },{once:true});
    else l.addEventListener("load",estilizada,{once:true});
    document.head.append(l);
  });
  return pedidoFolha;
}
export const preparar=()=>{if(!gtAnima())turma();return folha()};

// Marca o título de quem chegou por um link, ou o texto mais perto do meio da tela,
// e devolve a página a ele depois que a altura muda. Na chegada vale o primeiro texto visível.
let liberarMarcacao,marcacao=0;
function marcar(chegando){
  liberarMarcacao?.();
  const atual=++marcacao;
  if(scrollY<innerHeight*.3){raiz.style.overflowAnchor="";return()=>{}}
  // Sem a âncora automática do navegador, que faria a mesma correção de novo.
  raiz.style.overflowAnchor="none";
  // Prefira o controle em foco ou recém-acionado, se ainda estiver na tela.
  const gesto=$('main [data-pro-gesto^="s"]');
  const recente=gesto&&performance.now()-Number(gesto.dataset.proGesto.slice(1))<1100;
  const candidatos=[document.activeElement,recente?gesto:null];
  const chegada=candidatos.map(e=>[e,e?.matches("main :is(h2,h3,button,a,input,select,summary,label)")&&e.getBoundingClientRect()])
    .find(([,r])=>r?.height&&r.bottom>0&&r.top<innerHeight);
  let alvo=chegada?[chegada[0],chegada[1].top]:null,menor=1/0;
  if(!chegada)for(const el of $$("main :is(h1,h2,h3,p,dt,strong,legend,figcaption,summary)")){
    const r=el.getBoundingClientRect(),d=chegando?r.bottom:Math.abs((r.top+r.bottom-innerHeight)/2);
    if(r.height&&r.bottom>90&&r.top<innerHeight-20&&d<menor&&(!el.checkVisibility||el.checkVisibility({opacityProperty:true,visibilityProperty:true}))){menor=d;alvo=[el,r.top]}
  }
  return()=>{
    const restaurar=()=>{if(atual===marcacao){raiz.style.overflowAnchor="";liberarMarcacao=null}};
    if(!alvo){requestAnimationFrame(()=>requestAnimationFrame(restaurar));return}
    const [el,topo]=alvo,cena=el.closest(".study,.loja"),rua=el.closest(".aparelho"),capitulo=el.closest("article,section,main");
    // No filme a cena fica presa à tela: quem estava numa foto volta para o começo dela.
    // Nas fotos, quem estava numa parada da rua encontra a foto da mesma parada.
    const corrigir=()=>{
      if(!el.isConnected)return;
      const r=el.getBoundingClientRect();
      const y=gtAnima()&&cena?$(".case-copy",capitulo).getBoundingClientRect().bottom-innerHeight*.15:rua?rua.getBoundingClientRect().top-70:r.height?r.top-topo:capitulo.getBoundingClientRect().top;
      if(Math.abs(y)>1)scrollBy({top:y,behavior:"instant"});
    };
    corrigir();
    if(gtAnima()||!("ResizeObserver" in window)){requestAnimationFrame(()=>requestAnimationFrame(restaurar));return}
    // Ajustes tardios do layout não devem deslocar quem está lendo.
    // Mantenha a leitura durante o ajuste, nunca depois de um novo gesto.
    const fim=new AbortController(),o=new ResizeObserver(()=>{if(!fim.signal.aborted)corrigir()});
    const parar=()=>{o.disconnect();fim.abort();clearTimeout(prazo);restaurar()};
    const prazo=setTimeout(parar,2500);liberarMarcacao=parar;
    $$("main,.panel,.featured,.track").forEach(e=>o.observe(e,{box:"border-box"}));
    for(const t of ["pointerdown","touchstart","wheel","keydown","resize","hashchange"])addEventListener(t,parar,{passive:true,signal:fim.signal});
    // Uma mudança de preferência do aparelho também deixa de preservar o ponto anterior.
    const preferencia=new MutationObserver(()=>{if(gtAnima())parar()});
    preferencia.observe(raiz,{attributes:true,attributeFilter:["data-gt-motion"]});
    fim.signal.addEventListener("abort",()=>preferencia.disconnect(),{once:true});
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change",parar,{signal:fim.signal});
  };
}

const aviso=document.createElement("p");let relogio;
aviso.setAttribute("role","status");
aviso.style.cssText="position:fixed;z-index:11;top:calc(var(--bar) + 10px);right:var(--pad);max-width:min(100vw - 40px,340px);padding:12px 18px;background:#070b12;color:#fff6e8;border:1px solid #ffffff59;font-size:1rem;line-height:1.4";
aviso.hidden=true;document.body.append(aviso);
function avisar(texto){
  aviso.textContent="";aviso.hidden=false;clearTimeout(relogio);
  requestAnimationFrame(()=>{aviso.textContent=texto});relogio=setTimeout(()=>{aviso.hidden=true},3000);
}

export async function trocar(aplicar,liga,atual){
  if(!atual())return;
  if(!liga){await folha();if(!atual())return;turma()}
  const voltar=marcar();
  aplicar(liga);await null; // app.js e direcao.js reagem à troca antes da medida
  voltar();if(montado)vigiar();if(atual())avisar(liga?"Animação ligada.":montado?"Animação desligada. Agora em fotos.":"Animação desligada. Fotos indisponíveis.");
}

// Também reavalia fotos próximas se o controle pausou antes da folha carregar.
new MutationObserver(()=>{if(!gtAnima()){turma();if(montado)vigiar()}})
  .observe(raiz,{attributes:true,attributeFilter:["data-gt-motion"]});
