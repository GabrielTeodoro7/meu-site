// PedeON, Aprimore e LaunchControl: o que cada elemento da página faz em cada ponto da rolagem.
// Carrega na primeira rolagem. Com a cena em 3D ligada, aqui ficam só as legendas e as chaves.
const lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const suave=(a,b,x)=>{const t=lim((x-a)/(b-a));return t*t*(3-2*t)};
const $$=(s,e)=>[...e.querySelectorAll(s)];
// Quadros-chave [instante, ...valores], com saída e chegada macias.
function trilha(p,q){
  let i=0;while(i<q.length-2&&p>q[i+1][0])i++;
  const t=suave(q[i][0],q[i+1][0],p);
  return q[i].slice(1).map((v,k)=>mix(v,q[i+1][k+1],t));
}
// medidas() dá a tela do momento e lugar(), a posição do PedeON na página.
export function criarCapitulos({pe,ap,la,cap,por,mundo},medidas,lugar){
  const dobra=document.createElement("div");dobra.className="dobra";cap.aprimore.prepend(dobra);

  /* PedeON: o pedido sai de uma tela, atravessa a imagem e chega à outra. */
  function cenaPede({p,t,r,texto}){
    const {W,H,c}=medidas();
    if(mundo.ligado){
      // Em 3D, a cidade mostra o caminho. No DOM ficam só as legendas de cada parada.
      const foco=[[-1,.10],[.40,.525],[.70,.785]].map(([a,b])=>suave(a,a+.035,p)*(1-suave(b,b+.035,p))*(p>0?1:0));
      pe.aparelhos.forEach((el,i)=>por(el,"--foco",foco[i].toFixed(3)));por(pe.resumo,"opacity",(1-Math.max(...foco)).toFixed(3));
      return;
    }
    const dep=c?Math.max(0,r.top+texto+H*.02-H*.16):0;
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
    const {W,H,c}=medidas(),dep=c?Math.max(0,r.top+texto-H*.06):0,sai=mundo.ligado?(1-suave(.86,.94,p)).toFixed(3):"";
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
    const {H,c}=medidas();
    const etapa=p<.02?0:p<.20?0:p<.42?1:p<.58?2:p<.80?3:4;
    la.etapas.forEach((el,i)=>el.classList.toggle("agora",i===etapa));
    const mostra=suave(H*(c?.31:.34),H*(c?.16:.10),r.top+texto);
    por(la.etapas[0].parentElement,"opacity",mostra.toFixed(3));
    por(la.porta,"transform",`translateY(${(-101*(1-suave(.93,1,p))).toFixed(2)}%)`);
    const abre=suave(.20,.36,p)-suave(.76,.88,p),giro=t*7+suave(0,.2,p)*6;
    const eixo=`rotateY(${(-19-abre*16).toFixed(2)}deg)`;
    por(la.disco,"transform",`${eixo} rotate(${(giro*57.3).toFixed(1)}deg)`);
    por(la.porcas,"transform",`${eixo} translateZ(${(abre*130).toFixed(1)}px) rotate(${(giro*57.3).toFixed(1)}deg)`);
    por(la.cubo,"transform",`${eixo} translateZ(${(-abre*170).toFixed(1)}px)`);
    por(la.pinca,"transform",`translateX(${(abre*112).toFixed(1)}%) rotate(${(abre*9).toFixed(2)}deg)`);
  }
  /* "Enviar à cozinha" leva quem clicou junto com o pedido. Qualquer gesto devolve o controle. */
  let voo=0;
  function voar(ate,tempo){
    const de=scrollY,ini=performance.now(),id=++voo;
    const passo=agora=>{if(id!==voo)return;const t=lim((agora-ini)/tempo);scrollTo({top:de+(ate-de)*(t<.5?4*t*t*t:1-(-2*t+2)**3/2),behavior:"instant"});if(t<1)requestAnimationFrame(passo)};
    requestAnimationFrame(passo);
  }
  for(const n of ["wheel","touchstart","pointerdown","keydown"])addEventListener(n,()=>{voo++},{passive:true,capture:true});
  cap.pede.querySelector(".simulate").addEventListener("click",()=>{
    if(!mundo.ligado||!gtAnima())return;
    const m=lugar();
    const vai=cap.pede.querySelector(".study").classList.contains("preview"),alvo=vai?.465:.03;
    voar(scrollY+(alvo-m.p)*m.curso,vai?5200:3200);
  });
  return {cenaPede,cenaAprimore,cenaLaunch,chaves};
}
