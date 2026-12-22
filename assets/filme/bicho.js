// DEU BICHO!: a arte do jogo separada em planos. A câmera entra na cena e cada plano anda na própria profundidade.
// Carrega quando o capítulo está perto. A equipe cresce com a rolagem até alguém escolher um número.
const lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const suave=(a,b,x)=>{const t=lim((x-a)/(b-a));return t*t*(3-2*t)};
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
export function criarBicho(he,por,medidas){
  // A câmera recua e o jogo aparece onde ele nasce: na tela do monitor, em cima da mesa.
  function cenaMesa(q){
    const {W,H,c}=medidas();
    por(he.mesa,"visibility",q>0?"visible":"");
    por(he.mesa,"opacity",suave(0,.16,q).toFixed(3));por(he.painel,"visibility",q>.02?"hidden":"");
    if(q<=0)return;
    const foto=he.mesa.querySelector("img");if(!foto)return;
    const k=c?W*1.05/FOTO[0]:Math.min(H*1.14/FOTO[1],W*.62/FOTO[0]),x=c?-W*.025:W*.60-FOTO[0]*k/2,y=(c?H*.45:H*.475)-FOTO[1]*k*.5;
    const fim=MONITOR.map(([a,b])=>[a*k+x,b*k+y]),w=Math.max(W,H*16/9)*1.02,h=w*9/16,ini=[[W/2-w/2,H/2-h/2],[W/2+w/2,H/2-h/2],[W/2+w/2,H/2+h/2],[W/2-w/2,H/2+h/2]];
    // Recuo com velocidade constante para o olho: o tamanho cai na mesma proporção a cada passo.
    const r=(fim[1][0]-fim[0][0])/w,t=(r**suave(.04,.94,q)-1)/(r-1);
    por(foto,"transform",perspectiva(MONITOR,ini.map((p,i)=>[mix(p[0],fim[i][0],t),mix(p[1],fim[i][1],t)])));
    por(he.mesa,"--legenda",suave(.72,.94,q).toFixed(3));
  }
  return function cenaHeist({p:todo}){
    const {W,c,olhar}=medidas();
    const p=lim(todo/.70);cenaMesa(lim((todo-.70)/.30));
    por(he.porta,"transform",`translateY(${(-102*(c?suave(.10,.34,p):suave(.02,.30,p))).toFixed(2)}%)`);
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
}
