// O carro das entregas: um cupê desenhado por seções, sem modelo pronto nem marca de verdade.
// Frente para +y, z para cima, medidas em metros.
import {Malha,pose,sub,uni,vet} from "./malha.js?v=2";

const TINTA=["ee6a1c",.24,0],PRETO=["0b0d10",.5,.2],VIDRO=["0a0f16",.06,.4],ACO=["b9c0c7",.28,1],BORRACHA=["101113",.92,0];
export const RODAS=[[.80,.82],[-.80,.82],[.80,3.42],[-.80,3.42]],RAIO=.335;
// Estações ao longo do comprimento: [y, meia-largura, piso, cintura, teto].
const EST=[
  [0,.74,.36,.82,.82],[.05,.82,.30,.92,.93],[.16,.87,.25,.985,1.0],[.42,.90,.20,.975,.99],[.70,.915,.17,.955,1.09],[1.05,.915,.16,.94,1.245],[1.45,.905,.16,.925,1.325],
  [1.85,.895,.16,.915,1.345],[2.2,.89,.16,.905,1.325],[2.5,.89,.16,.90,1.22],[2.82,.90,.16,.89,1.015],[3.02,.905,.17,.875,.89],[3.45,.905,.18,.845,.858],[3.85,.885,.20,.79,.80],[4.15,.84,.24,.70,.71],[4.32,.76,.30,.60,.61],[4.38,.66,.36,.52,.53]];
function estacao(y){
  let i=1;while(i<EST.length-2&&y>EST[i+1][0])i++;
  const a=EST[i-1]??EST[i],b=EST[i],c=EST[i+1],d=EST[i+2]??c,t=Math.min(1,Math.max(0,(y-b[0])/(c[0]-b[0])));
  if(y<=EST[1][0]){const u=y/EST[1][0];return EST[0].map((v,k)=>v+(EST[1][k]-v)*u)}
  return b.map((_,k)=>{const m0=(c[k]-a[k])/(c[0]-a[0])*(c[0]-b[0]),m1=(d[k]-b[k])/((d[0]-b[0])||1)*(c[0]-b[0]),q=t*t,r=q*t;
    return (2*r-3*q+1)*b[k]+(r-2*q+t)*m0+(-2*r+3*q)*c[k]+(r-q)*m1});
}
const secao=y=>{
  const [,w,z0,z1,z2]=estacao(y),h=z1-z0,v=Math.max(0,z2-z1);
  return [[0,z0],[w*.80,z0],[w*.955,z0+.05],[w,z0+h*.36],[w*.995,z0+h*.60],[w*.965,z0+h*.86],[w*.905,z1],[w*.855,z1+.012],[w*(.835-.10*Math.min(1,v*2.6)),z1+.02+v*.50],[w*(.80-.165*Math.min(1,v*2.6)),z1+.02+v*.90],[w*(.62-.05*Math.min(1,v*2.6)),z2+.022],[w*.32,z2+.034],[0,z2+.038]];
};
export function corpo(){
  const g=new Malha(),N=64,Y=4.38,G=[];
  for(let i=0;i<=N;i++){const u=i/N,y=Y*(.5-.5*Math.cos(Math.PI*u))*.55+Y*u*.45;G.push(secao(y).map(([x,z])=>[x,y,z]))}
  const m=G[0].length;
  for(const s of [1,-1]){
    const p=(i,j)=>[G[i][j][0]*s,G[i][j][1],G[i][j][2]];
    const normal=(i,j)=>{const a=p(Math.min(i+1,N),j),b=p(Math.max(i-1,0),j),c=p(i,Math.min(j+1,m-1)),d=p(i,Math.max(j-1,0));
      const n=uni(vet(sub(a,b),sub(c,d))).map(v=>v*s);if(j===m-1||j===0)n[0]=0;return uni(n)};
    for(let i=0;i<N;i++)for(let j=0;j<m-1;j++){
      const y=(G[i][j][1]+G[i+1][j][1])/2,janela=j>=7&&j<=8&&y>1.0&&y<2.62,traseiro=j>=9&&y>.56&&y<1.24,frente=j>=9&&y>2.40&&y<2.90;
      const mat=j<2?PRETO:janela||traseiro||frente?VIDRO:TINTA,b=g.p.length/3;
      for(const [a,c] of [[i,j],[i+1,j],[i+1,j+1],[i,j+1]])g.ponto(p(a,c),normal(a,c),mat,0,mat===TINTA?8:0);
      s>0?g.i.push(b,b+1,b+2,b,b+2,b+3):g.i.push(b,b+2,b+1,b,b+3,b+2);
    }
  }
  // Tampas da traseira e da frente.
  for(const [k,dir] of [[0,-1],[N,1]]){const c=G[k],b=g.p.length/3;g.ponto([0,c[0][1],.6],[0,dir,0],TINTA,0,8);
    const v=[...c.map(([x,y,z])=>[x,y,z]),...c.slice(0,-1).reverse().map(([x,y,z])=>[-x,y,z])];for(const q of v)g.ponto(q,[0,dir,0],TINTA,0,8);
    for(let i=1;i<v.length;i++)dir<0?g.i.push(b,b+i,b+i+1):g.i.push(b,b+i+1,b+i)}
  // Caixas de roda, para o arco recortado não mostrar o vazio.
  for(const [x,y] of RODAS)g.caixa([x*.72,y,.42],[.44,.80,.62],undefined,["040506",1,0]);
  // Traseira: régua de luz, placa, difusor, escapes e a ponta do porta-malas.
  g.caixa([0,-.012,.735],[1.42,.05,.135],undefined,["12080a",.2,0]);
  g.tipo=7;g.caixa([0,-.028,.765],[1.36,.05,.022],undefined,["ff2415",.4,0,1]);
  for(const s of [-1,1]){g.caixa([s*.50,-.03,.715],[.36,.05,.05],undefined,["ff2415",.4,0,.85]);g.caixa([s*.23,-.03,.715],[.10,.05,.05],undefined,["ffd9b0",.4,0,.25])}
  g.tipo=0;
  g.caixa([0,.02,.40],[1.30,.10,.16],undefined,PRETO);for(const x of [-.36,-.12,.12,.36])g.caixa([x,-.01,.31],[.02,.16,.12],undefined,PRETO);
  for(const x of [-.52,.52]){g.tubo([[x,.05,.36],[x,-.07,.36]],[.052,.055],ACO,0,16);g.tubo([[x,-.066,.36],[x,-.075,.36]],[.043,.043],["050505",1,0],0,16)}
  g.caixa([0,.10,1.018],[1.56,.24,.022],[-.12,0,0],TINTA);
  // Frente: faróis, grade e lábio.
  for(const s of [-1,1]){g.caixa([s*.56,4.26,.60],[.36,.14,.075],[0,0,-s*.22],["15181c",.15,.3]);g.tipo=7;g.caixa([s*.56,4.325,.60],[.30,.05,.03],[0,0,-s*.22],["fff1d6",.3,0,1]);g.tipo=0;
    // Retrovisores e maçanetas.
    g.caixa([s*.985,2.46,.965],[.17,.10,.11],[0,0,s*.12],TINTA);g.caixa([s*.90,2.48,.93],[.12,.04,.03],undefined,PRETO);g.caixa([s*.905,1.42,.80],[.02,.16,.025],undefined,PRETO)}
  g.caixa([0,4.36,.44],[.92,.05,.13],undefined,["07080a",.6,.2]);g.caixa([0,4.30,.255],[1.36,.24,.03],undefined,PRETO);
  for(const s of [-1,1])g.caixa([s*.90,2.12,.20],[.05,1.9,.07],undefined,PRETO);
  // Luminoso de entrega no teto.
  g.caixa([0,1.80,1.40],[.62,.20,.03],undefined,PRETO);
  return g;
}
// Roda com freio aparente: aro de dez raios, disco e pinça laranja.
export function roda(){
  const g=new Malha();
  g.em(pose([0,0,0],[0,0,-Math.PI/2]),()=>{
    g.torno([[.235,-.115],[.30,-.12],[RAIO-.012,-.10],[RAIO,-.06],[RAIO,.06],[RAIO-.012,.10],[.30,.12],[.235,.115]].map(([r,y])=>[r,y]),BORRACHA,0,40);
    g.torno([[.215,-.085],[.235,-.115],[.243,-.115]],ACO,0,40);g.torno([[.235,.115],[.225,.07],[.215,-.085]],["3a3f45",.4,1],0,40);
    for(let i=0;i<10;i++){const a=i/10*Math.PI*2+(i%2?.10:-.10);g.caixa([Math.cos(a)*.135,-.085+.0,Math.sin(a)*.135],[.19,.024,.020],[0,-a,0],["d6dade",.25,1])}
    g.torno([[0,-.105],[.030,-.105],[.040,-.092],[.040,-.06]],["d6dade",.25,1],0,20);
  });
  return g;
}
export function freioDaRoda(){
  const g=new Malha();
  g.em(pose([0,0,0],[0,0,-Math.PI/2]),()=>{g.torno([[.04,-.035],[.185,-.035],[.185,-.012],[.04,-.012]],["8f979f",.35,1],0,40);g.setor(.13,.205,.5,1.5,-.07,.02,.01,["f2601a",.3,.05],0,8)});
  return g;
}
