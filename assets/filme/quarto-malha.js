// O quarto do TH em miniatura, peça por peça. O setup segue as fotos do setup real: mesa preta com prateleira,
// teclado branco, azul e verde-água, mousepad de borda verde, braço com microfone e webcam e o PC no móvel de madeira.
// Medidas em metros. x para a direita, y para o fundo, z para cima. A luz de cada ponto foi calculada antes
// (assets/serra/quarto-luz.webp) e segue a ordem destes vértices: mudou uma peça, rode tools/quarto/refaz.sh.
import {Malha,glifo,pose} from "./malha.js?v=2";
import {ANTON} from "./glifos.js?v=1";

const PI=Math.PI;
// Luzes: 0 lâmpada do quarto, 1 setup, 2 vitral e vela, 3 neon. Um material é [cor, aspereza, metal, brilho].
export const SETUP=1,VITRAL=2,NEON=3,LAMPADA=0;
const PRETO=["1a1b1f",.55,0],FOSCO=["101114",.8,0],FERRO=["2a2c31",.4,.7],MADEIRA=["6b5140",.7,0],CLARA=["c08a4e",.7,0],PAREDE=["d8d5cf",.9,0],PISO=["b8ab9b",.45,0],TAPETE=["1d2430",.95,0],
  LARANJA=["f2601a",.42,0],VERMELHO=["b8221c",.45,0],BRANCO=["efece4",.5,0],AZUL=["5c6e88",.5,0],AGUA=["22b59b",.5,0],BORDA=["8d857b",.8,0],OURO=["d8a848",.3,.8];
const acaso=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

// Superfície em grade, para a luz calculada ter onde cair. Os lados u e v partem do canto o.
function plano(g,o,u,v,nu,nv,m,osso=0,tipo=0){
  const b=g.p.length/3,n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)g.ponto(o.map((x,k)=>x+u[k]*i/nu+v[k]*j/nv),n.map(x=>x/l),m,osso,tipo);
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=b+j*(nu+1)+i;g.i.push(a,a+1,a+nu+2,a,a+nu+2,a+nu+1)}
}
// Caixa com cada lado em grade. passo é o tamanho da célula.
function bloco(g,[x,y,z],[a,b,c],m,passo=.12,rot,osso=0){
  const q=v=>Math.max(1,Math.round(v/passo));
  g.em(pose([x,y,z],rot),()=>{const [A,B,C]=[a/2,b/2,c/2];
    plano(g,[-A,-B,C],[a,0,0],[0,b,0],q(a),q(b),m,osso);plano(g,[-A,B,-C],[a,0,0],[0,-b,0],q(a),q(b),m,osso);
    plano(g,[-A,-B,-C],[a,0,0],[0,0,c],q(a),q(c),m,osso);plano(g,[A,B,-C],[-a,0,0],[0,0,c],q(a),q(c),m,osso);
    plano(g,[A,-B,-C],[0,b,0],[0,0,c],q(b),q(c),m,osso);plano(g,[-A,B,-C],[0,-b,0],[0,0,c],q(b),q(c),m,osso)});
}
// Retângulo com imagem, virado para -y no próprio eixo. uv recorta o atlas de telas.
function quadro(g,M,w,h,[u0,v0,u1,v1],m,osso=0){
  g.em(M,()=>g.face([[-w/2,0,-h/2],[w/2,0,-h/2],[w/2,0,h/2],[-w/2,0,h/2]],m,osso,2,[[u0,v1],[u1,v1],[u1,v0],[u0,v0]]));
}

export const JANELA={y:.10,z:1.55,w:.92,h:1.46},SOL=[.80,-.24,-.62];
// respiro devolve a vez à página entre uma parte e outra.
export async function construir(respiro=()=>{}){
  const g=new Malha(),r=acaso(41);
  /* Casca: piso de cerâmica, parede lisa à esquerda e parede em relevo ao fundo. */
  plano(g,[-2.2,-1.8,0],[4.4,0,0],[0,3.6,0],150,122,PISO,0,3);
  await respiro();
  plano(g,[-2.2,-1.8,0],[0,3.6,0],[0,0,2.6],72,52,PAREDE);
  bloco(g,[0,0,-.09],[4.62,3.82,.17],BORDA,.5);bloco(g,[-2.28,.05,1.26],[.14,3.72,2.70],BORDA,.5);bloco(g,[.03,1.89,1.26],[4.58,.16,2.70],BORDA,.5);
  await respiro();
  {// Placas brancas com relevo, como na parede real: cada quadrado se dobra em triângulos virados para lados diferentes.
    const N=20,M=12,w=4.4/N,h=2.6/M;
    for(let i=0;i<N;i++)for(let j=0;j<M;j++){
      const x=-2.2+i*w,z=j*h,c=[x+w*(.32+r()*.36),1.79-.012-r()*.030,z+h*(.32+r()*.36)],q=[[x,1.79,z],[x+w,1.79,z],[x+w,1.79,z+h],[x,1.79,z+h]];
      for(let k=0;k<4;k++){const a=q[k],b=q[(k+1)%4],m1=a.map((v,e)=>(v+b[e])/2);g.face([a,m1,c],PAREDE,0,0);g.face([m1,b,c],PAREDE,0,0)}
    }
  }
  bloco(g,[0,1.765,.05],[4.4,.03,.10],BRANCO,.3);bloco(g,[-2.185,0,.05],[.03,3.6,.10],BRANCO,.3);

  await respiro();
  /* Cortinas: preta à esquerda, cinza no meio, no mesmo varão. */
  const pano=(x0,x1,ondas,m)=>{const nu=ondas*10,nv=20,b=g.p.length/3,f=a=>1.665+Math.sin(a*ondas*2*PI)*.045;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=i/nu,t=j/nv,y=f(a)+Math.sin(a*23+t*3)*.006*(1-t),d=Math.cos(a*ondas*2*PI)*.045*ondas*2*PI/(x1-x0),l=Math.hypot(d,1);
      g.ponto([x0+(x1-x0)*a,y,.10+t*2.32],[d/l,-1/l,0],m)}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=b+j*(nu+1)+i;g.i.push(a,a+1,a+nu+2,a,a+nu+2,a+nu+1)}};
  pano(-2.12,-1.12,7,["24262c",.95,0]);pano(-1.14,-.28,7,["a9acb0",.95,0]);
  g.tubo([[-2.18,1.665,2.45],[-.20,1.665,2.45]],[.018,.018],FERRO,0,10);

  await respiro();
  /* Mesa preta com prateleira e fita de LED azul atrás. */
  bloco(g,[-.70,1.30,.735],[1.90,.72,.035],PRETO,.05);
  bloco(g,[-1.62,1.30,.36],[.035,.66,.72],PRETO,.10);bloco(g,[.22,1.30,.36],[.035,.66,.72],PRETO,.10);bloco(g,[-.70,1.62,.48],[1.80,.02,.40],PRETO,.10);
  bloco(g,[-.88,1.50,.905],[1.46,.28,.025],PRETO,.05);for(const x of [-1.59,-.17])bloco(g,[x,1.50,.822],[.025,.27,.14],PRETO,.07);
  bloco(g,[-.88,1.635,.89],[1.40,.012,.014],["3a5cff",.5,0,1],.08,undefined,SETUP);
  bloco(g,[-.70,1.655,.70],[1.70,.010,.014],["4a4dff",.5,0,.9],.08,undefined,SETUP);
  // Monitor de pé em V. A imagem da tela vem do atlas.
  bloco(g,[-.88,1.535,1.295],[1.02,.045,.60],FOSCO,.10);quadro(g,pose([-.88,1.510,1.303]),.985,.555,[0,0,.625,.5],["ffffff",.3,0,.62],SETUP);
  bloco(g,[-.88,1.511,1.012],[.10,.004,.014],["7d8cff",.5,0,.5],.1,undefined,SETUP);
  g.tubo([[-.88,1.58,1.25],[-.88,1.575,1.02],[-.88,1.53,.935]],[.030,.026,.020],PRETO,0,12);
  for(const s of [-1,1])g.tubo([[-.88,1.53,.935],[-.88+s*.24,1.395,.922]],[.017,.010],PRETO,0,10);
  // Mousepad de borda verde, teclado e mouse.
  bloco(g,[-.72,1.13,.756],[1.06,.36,.006],["15171b",.9,0],.05);
  for(const [x,y,a,b] of [[-.72,.951,1.066,.008],[-.72,1.309,1.066,.008],[-1.251,1.13,.008,.366],[-.189,1.13,.008,.366]])bloco(g,[x,y,.758],[a,b,.008],["2dff4a",.5,0,.8],.06,undefined,SETUP);
  bloco(g,[-.86,1.13,.772],[.445,.150,.022],["2b2f36",.5,0],.08);
  for(let l=0;l<5;l++)for(let c=0;c<15;c++){
    if(l===4&&c>3&&c<9)continue;
    const borda=c<1||c>12||l===0&&c%5<1,cor=(l===0&&c===0)||(l===4&&c===14)?AGUA:borda||c<2&&l>2?BRANCO:AZUL;
    bloco(g,[-.86-.203+c*.029,1.13+.058-l*.029,.791],[.0245,.0245,.016],cor,1);
  }
  bloco(g,[-.86-.203+6*.029,1.13-.058,.791],[.140,.0245,.016],AGUA,1);
  g.em(pose([-.40,1.12,.774],[0,0,.1]),()=>g.tubo([[0,-.055,.008],[0,-.035,.014],[0,.01,.018],[0,.045,.012],[0,.058,.006]],[.012,.026,.031,.027,.010],FOSCO,0,14));
  // Enfeite de madeira da mesa: a moldura com a fogueira.
  for(const s of [-1,1])bloco(g,[-1.44+s*.045,1.45,.985],[.010,.010,.135],CLARA,1);bloco(g,[-1.44,1.45,1.05],[.10,.010,.010],CLARA,1);
  g.face([[-1.468,1.448,.945],[-1.412,1.448,.945],[-1.418,1.448,.985],[-1.440,1.448,1.035],[-1.462,1.448,.985]],CLARA,0,0);
  for(const [a,b] of [[-.55,.0],[.55,.02],[1.57,.01]])bloco(g,[-1.44,1.43+b,.930],[.115,.012,.012],CLARA,1,[0,0,a]);
  // Caneca, com o resto do café.
  g.tubo([[-1.40,1.10,.754],[-1.40,1.10,.756],[-1.40,1.10,.845]],[.034,.036,.038],LARANJA,0,18);

  await respiro();
  /* Braço articulado: webcam em cima do monitor e microfone na altura da boca. */
  g.tubo([[.16,1.52,.752],[.16,1.52,.80]],[.030,.026],PRETO,0,12);
  g.tubo([[.16,1.52,.80],[.20,1.50,1.28]],[.012,.012],PRETO,0,8);g.tubo([[.185,1.54,.80],[.225,1.52,1.28]],[.006,.006],FERRO,0,6);
  g.tubo([[.20,1.50,1.28],[-.10,1.20,1.36]],[.012,.012],PRETO,0,8);g.tubo([[.215,1.52,1.30],[-.10,1.225,1.385]],[.006,.006],FERRO,0,6);
  g.tubo([[-.10,1.20,1.36],[-.13,1.13,1.27]],[.008,.008],PRETO,0,8);
  g.tubo([[-.130,1.165,1.285],[-.130,1.150,1.270],[-.130,1.07,1.19],[-.130,1.055,1.175]],[.018,.030,.030,.026],FOSCO,0,18);g.tubo([[-.130,1.062,1.182],[-.130,1.040,1.160],[-.130,1.028,1.148]],[.034,.036,.022],["33363d",.6,.3],0,18);
  bloco(g,[-.88,1.53,1.615],[.115,.035,.035],FOSCO,1);g.tubo([[-.88,1.515,1.615],[-.88,1.507,1.615]],[.013,.013],["0a0d14",.1,.4],0,12);bloco(g,[-.835,1.5115,1.615],[.006,.002,.006],["ff5a2a",.5,0,1],1,undefined,SETUP);

  /* PC no móvel de madeira com rodinhas. O vidro mostra as ventoinhas acesas. */
  bloco(g,[.62,1.36,.23],[.34,.52,.34],MADEIRA,.08);for(const [x,y] of [[.50,1.14],[.74,1.14],[.50,1.58],[.74,1.58]])g.tubo([[x-.012,y,.028],[x+.012,y,.028]],[.028,.028],FOSCO,0,12);
  bloco(g,[.62,1.36,.635],[.215,.46,.455],FOSCO,.08);
  bloco(g,[.62,1.1275,.635],[.17,.004,.40],["1b2a7a",.3,0,.30],.05,undefined,SETUP);
  for(const z of [.505,.635,.765]){const v=[];for(let i=0;i<=30;i++){const a=i/30*2*PI;v.push([.62+Math.cos(a)*.054,1.122,z+Math.sin(a)*.054])}g.tubo(v,v.map(()=>.0055),["5a7bff",.4,0,1],SETUP,6);
    for(let k=0;k<7;k++)bloco(g,[.62+Math.cos(k*.9)*.026,1.124,z+Math.sin(k*.9)*.026],[.036,.002,.012],["26346e",.5,0,.2],1,[0,-k*.9-.5,0],SETUP)}
  bloco(g,[.725,1.13,.635],[.008,.010,.44],["8a4dff",.4,0,1],.08,undefined,SETUP);
  g.tubo([[.79,1.15,.05],[.95,1.0,.012],[1.02,1.16,.012],[.86,1.36,.012],[.80,1.5,.05]],[.007,.007,.007,.007,.007],["d2231c",.5,0],0,8);

  await respiro();
  /* TH em neon na parede em relevo. */
  g.em(pose([.66,1.735,1.86],[0,0,0]),()=>{let x=-.27;for(const c of "TH"){const q=glifo(ANTON,c);
    g.em(pose([x,0,-.24],[0,.10,0]),()=>{g.chapa(q,{k:.56,esp:.030,ch:.006,frente:["ff500c",.4,0,1],lado:["ff5a14",.4,0,.8],tipo:0})});x+=q.av*.56+.012}});
  for(let k=neonDe(g);k<g.p.length/3;k++)g.c[k*8+7]=NEON;

  /* Vitral na parede lisa, com moldura, e a cruz de madeira com a vela. */
  quadro(g,pose([-2.192,JANELA.y,JANELA.z],[0,0,PI/2]),JANELA.w,JANELA.h,[.625,0,1,1],["ffffff",.3,0,1],VITRAL);
  {const arco=[],{y,z,w,h}=JANELA,W=w/2+.02,H=h;arco.push([-2.175,y-W,z-H/2]);for(let i=0;i<=26;i++){const a=PI*i/26;arco.push([-2.175,y-Math.cos(a)*W,z-H/2+H*.62+Math.sin(a)*(H*.38+.02)])}arco.push([-2.175,y+W,z-H/2]);
    g.tubo(arco,arco.map(()=>.028),CLARA,0,8);bloco(g,[-2.13,y,z-H/2-.02],[.14,w+.16,.04],CLARA,.08)}
  bloco(g,[-2.165,1.02,1.86],[.026,.036,.42],["4a2f1c",.6,0],.08);bloco(g,[-2.165,1.02,1.945],[.026,.25,.036],["4a2f1c",.6,0],.08);
  bloco(g,[-2.11,1.02,1.40],[.17,.32,.025],MADEIRA,.05);
  g.tubo([[-2.11,.98,1.413],[-2.11,.98,1.415],[-2.11,.98,1.475]],[.026,.027,.026],["f2e6cc",.6,0,.10],VITRAL,16);g.tubo([[-2.11,.98,1.480],[-2.11,.98,1.494],[-2.11,.98,1.520]],[.005,.010,.002],["ffb14a",.5,0,1],VITRAL,10);
  g.tubo([[-2.12,1.10,1.413],[-2.12,1.10,1.416]],[.040,.040],OURO,0,18);

  await respiro();
  /* Canto do treino: tatame, suporte do saco, luvas na parede e halteres. */
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)bloco(g,[1.17+i*.66,.55+j*.66,.018],[.65,.65,.036],(i+j)%2?["8c1f1c",.9,0]:["22262e",.9,0],.05);
  g.tubo([[1.55,1.76,2.30],[1.55,1.02,2.30]],[.020,.020],FERRO,0,10);g.tubo([[1.55,1.76,1.95],[1.55,1.36,2.29]],[.014,.014],FERRO,0,8);bloco(g,[1.55,1.768,2.16],[.12,.02,.56],FERRO,.12);
  bloco(g,[2.02,1.30,.13],[.24,.74,.03],FERRO,.10);bloco(g,[2.02,1.30,.42],[.20,.74,.03],FERRO,.10);for(const y of [.95,1.65])bloco(g,[2.05,y,.24],[.10,.03,.46],FERRO,.12);
  for(const [z,R] of [[.18,.052],[.47,.044]])for(let i=0;i<3;i++){const y=1.06+i*.24;g.tubo([[1.93,y,z+R*.5],[2.11,y,z+R*.5]],[.013,.013],["b9bdc4",.3,1],0,8);for(const s of [-1,1])g.tubo([[2.02+s*.062,y,z+R*.5],[2.02+s*.10,y,z+R*.5]],[R,R],FOSCO,0,12)}

  /* Pufe para jogar no controle, e o tapete da cadeira. */
  plano(g,[-1.36,.34,.006],[1.28,0,0],[0,.60,0],26,12,TAPETE);
  {const N=26,M=14,b=g.p.length/3,P=[.46,.16];for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const a=i/N*2*PI,t=j/M,z=.46*Math.sin(t*PI/2)**.8*(1-.16*Math.max(0,-Math.sin(a))),R=.42*Math.cos(t*PI/2)**.42*(1+.05*Math.sin(a*5));
      const p=[P[0]+Math.cos(a)*R,P[1]+Math.sin(a)*R,Math.max(.004,z)],n=[Math.cos(a)*(1-t*.9),Math.sin(a)*(1-t*.9),t*1.3],l=Math.hypot(...n);g.ponto(p,n.map(v=>v/l),["c9501c",.85,0])}
    for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=b+j*(N+1)+i;g.i.push(a,a+1,a+N+2,a,a+N+2,a+N+1)}}

  await respiro();
  /* Fliperama do Universo GT, de lado para a porta, com o caixote que ele usa para alcançar. */
  bloco(g,[-1.27,-1.16,.085],[.40,.52,.17],CLARA,.07);
  g.em(pose([-1.84,-1.16,0],[0,0,PI/2]),()=>{
    const L=.62,c=["20242e",.5,0],perfil=[[.30,0],[.30,1.72],[-.20,1.72],[-.26,1.50],[-.06,1.44],[-.02,1.02],[-.34,.90],[-.34,.80],[-.22,.74],[-.22,0]];
    for(const s of [-1,1]){const x=s*L/2,b=g.p.length/3;for(const [y,z] of perfil)g.ponto([x,y,z],[s,0,0],["f2601a",.5,0]);
      const T=[[0,1,2],[0,2,4],[2,3,4],[0,4,5],[0,5,8],[5,6,8],[6,7,8],[0,8,9]];for(const [i,j,k] of T)s>0?g.i.push(b+i,b+k,b+j):g.i.push(b+i,b+j,b+k)}
    for(let k=0;k<perfil.length-1;k++){const [a,b]=[perfil[k],perfil[k+1]],comp=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(comp/.09));
      plano(g,[L/2-.012,a[0],a[1]],[-L+.024,0,0],[0,b[0]-a[0],b[1]-a[1]],6,n,c)}
    // Tela, letreiro e controles.
    quadro(g,pose([0,-.052,1.23],[-.095,0,0]),.50,.36,[0,.5,.3125,1],["ffffff",.3,0,.9],SETUP);
    quadro(g,pose([0,-.236,1.61],[-.265,0,0]),.56,.17,[.3125,.5,.625,.75],["ffffff",.4,0,1],SETUP);
    g.tubo([[-.14,-.18,.965],[-.14,-.19,1.03]],[.008,.008],FERRO,0,8);g.tubo([[-.14,-.19,1.02],[-.14,-.193,1.045],[-.14,-.196,1.062]],[.010,.024,.010],VERMELHO,0,14);
    for(const [x,y,m] of [[.02,-.16,"2a6bff"],[.09,-.15,"ffb21f"],[.16,-.16,"e5321f"],[.04,-.22,"22b59b"],[.11,-.21,"efece4"]])g.tubo([[x,y,.952-(y+.18)*-.37],[x,y,.975-(y+.18)*-.37]],[.020,.018],[m,.4,0,.25],SETUP,14);
  });
  return g;
}
// O neon é a última peça antes desta conta: acha onde ele começa pela cor.
function neonDe(g){const n=g.c.length/8;for(let k=n-1;k>=0;k--)if(!(g.c[k*8]===255&&g.c[k*8+1]>=76&&g.c[k*8+1]<=94))return k+1;return n}

/* Peças que se mexem. A origem de cada uma é o eixo em que ela gira. */
export function cadeira(){
  const g=new Malha();
  for(let k=0;k<5;k++){const a=k*2*PI/5+.3;g.tubo([[0,0,.075],[Math.cos(a)*.25,Math.sin(a)*.25,.055]],[.022,.014],PRETO,0,8);g.tubo([[Math.cos(a)*.25-.014,Math.sin(a)*.25,.028],[Math.cos(a)*.25+.014,Math.sin(a)*.25,.028]],[.028,.028],FOSCO,0,12)}
  g.tubo([[0,0,.07],[0,0,.40]],[.026,.022],FERRO,0,12);
  bloco(g,[0,.01,.435],[.46,.44,.085],PRETO,.2);bloco(g,[0,-.10,.482],[.24,.22,.012],LARANJA,.2);for(const s of [-1,1])bloco(g,[s*.215,.01,.475],[.055,.42,.060],LARANJA,.2);
  g.em(pose([0,.235,.50],[-.14,0,0]),()=>{bloco(g,[0,.02,.36],[.42,.075,.70],PRETO,.2);bloco(g,[0,-.024,.30],[.20,.012,.44],LARANJA,.2);for(const s of [-1,1])bloco(g,[s*.215,-.005,.36],[.055,.105,.54],LARANJA,.2);bloco(g,[0,.02,.76],[.27,.075,.14],PRETO,.2)});
  for(const s of [-1,1]){bloco(g,[s*.285,.05,.55],[.025,.05,.22],FERRO,1);bloco(g,[s*.285,.02,.665],[.065,.24,.025],PRETO,1)}
  return g;
}
export function saco(){
  const g=new Malha();g.tubo([[0,0,0],[0,0,-.30]],[.006,.006],FERRO,0,6);for(const a of [0,2.09,4.19])g.tubo([[0,0,-.16],[Math.cos(a)*.15,Math.sin(a)*.15,-.36]],[.006,.006],FERRO,0,6);
  g.tubo([[0,0,-.36],[0,0,-.365],[0,0,-.40],[0,0,-.62],[0,0,-.62],[0,0,-.76],[0,0,-.76],[0,0,-1.30],[0,0,-1.34],[0,0,-1.345]],[.05,.15,.172,.178,.180,.180,.178,.176,.150,.05],["9c1d18",.45,0],0,30);
  g.em(pose([0,-.186,-.94]),()=>{let x=-.128;for(const c of "TH"){const q=glifo(ANTON,c);g.chapa(q,{k:.26,x,esp:.012,ch:.002,frente:BRANCO});x+=q.av*.26+.008}});
  return g;
}
export function bola(){
  const g=new Malha(),R=.105,N=26,M=16,b=g.p.length/3,G=(1+Math.sqrt(5))/2,V=[];
  for(const [a,c] of [[1,G],[-1,G],[1,-G],[-1,-G]])V.push([0,a,c],[a,c,0],[c,0,a]);const K=V.map(v=>{const l=Math.hypot(...v);return v.map(x=>x/l)});
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const u=-PI/2+PI*j/M,w=i/N*2*PI,n=[Math.cos(u)*Math.cos(w),Math.cos(u)*Math.sin(w),Math.sin(u)],preto=K.some(k=>k[0]*n[0]+k[1]*n[1]+k[2]*n[2]>.955);g.ponto(n.map(v=>v*R),n,preto?["101114",.4,0]:["f1efe8",.4,0])}
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){const k=b+j*(N+1)+i;g.i.push(k,k+1,k+N+2,k,k+N+2,k+N+1)}return g;
}
export function barra(){
  const g=new Malha();g.tubo([[-.62,0,0],[.62,0,0]],[.013,.013],["c9ced3",.25,1],0,12);
  for(const s of [-1,1])for(const [x,R,m] of [[.47,.150,FOSCO],[.515,.150,LARANJA],[.555,.095,FOSCO]])g.tubo([[s*x-.017,0,0],[s*x-.012,0,0],[s*x+.012,0,0],[s*x+.017,0,0]],[R*.92,R,R,R*.92],m,0,28);
  return g;
}
export function controle(){
  const g=new Malha();g.tubo([[-.085,.012,0],[-.070,-.006,0],[0,-.012,0],[.070,-.006,0],[.085,.012,0]],[.020,.028,.026,.028,.020],BRANCO,0,14);
  for(const s of [-1,1])g.tubo([[s*.075,0,0],[s*.095,-.050,0]],[.024,.013],BRANCO,0,12);for(const [x,m] of [[-.045,PRETO],[.045,LARANJA]])g.tubo([[x,-.008,.022],[x,-.008,.034]],[.012,.014],m,0,12);return g;
}
