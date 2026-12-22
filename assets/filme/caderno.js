// Cena do Aprimore: a mesa de estudo atrás daquela janela. Letras soltas acham o lugar delas
// na folha, e as chaves de acessibilidade mudam a cena inteira.
import {Malha,ap,glifo,mul,pose,sub,uni} from "./malha.js?v=2";
import {ANTON,LEGIVEL} from "./glifos.js?v=1";
import {RAIO,RODAS,corpo,roda} from "./carro.js?v=2";
import {PAPEL} from "./cidade.js?v=2";

const PI=Math.PI,lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,suave=(a,b,x)=>{const t=lim((x-a)/(b-a));return t*t*(3-2*t)};
const CORES=[[.60,.082,.010],[.010,.050,.19],[.78,.29,.022],[.022,.028,.040]],AMARELO=[1.,.50,.025],ESP=.30;
// Uma frase em três linhas, medida nas duas fontes. As letras se correspondem uma a uma.
const LINHAS=["TODA CRIANÇA","APRENDE DO","SEU JEITO."],LISAS=["Toda criança","aprende do","seu jeito."];
function compor(fonte,linhas,k,entre,x0){
  const l=[];linhas.forEach((t,i)=>{let x=x0;for(const ch of t){if(ch===" "){x+=.30*k;continue}const av=glifo(fonte,ch).av*k;l.push({ch,x:x+av/2,y:(1-i)*entre,av});x+=av+.03*k}});return l;
}
const acaso=i=>{const s=Math.sin(i*127.1+11.7)*43758.5453;return s-Math.floor(s)};

export async function criarCaderno(gl,mundo,respiro=()=>{}){
  const guarda=new Map(),letra=(fonte,ch,k)=>{const id=(fonte===ANTON?"A":"L")+ch;if(!guarda.has(id)){const g=new Malha(),q=glifo(fonte,ch);g.chapa(q,{k,x:-q.av*k/2,esp:ESP,ch:.016,frente:["ffffff",.62,0]});guarda.set(id,g.gpu(gl))}return guarda.get(id)};
  const A=compor(ANTON,LINHAS,1,1.30,-2.92),L=compor(LEGIVEL,LISAS,.80,1.30,-2.92);
  for(const [fonte,letras,k] of [[ANTON,A,1],[LEGIVEL,L,.80]])for(const {ch} of letras){letra(fonte,ch,k);await respiro()}
  const pecas=A.map((a,i)=>({a,b:L[i],ma:letra(ANTON,a.ch,1),mb:letra(LEGIVEL,L[i].ch,.80),cor:CORES[(i*5+(i>>2)*3)%4],
    // Onde cada letra começa: longe da frase, virada, algumas em pé.
    solta:[mix(1.2,9.2,acaso(i)),mix(-3.4,7.6,acaso(i+40)),0],giro:(acaso(i+80)-.5)*5.6,tomba:acaso(i+120)<.42?PI/2*(.55+.45*acaso(i+9)):acaso(i+7)*.16}));
  const g=new Malha();
  g.tipo=12;g.face([[-40,-34,-.42],[40,-34,-.42],[40,46,-.42],[-40,46,-.42]],["6b4327",.4,0],0,12);
  g.tipo=0;for(let i=0;i<5;i++)g.caixa([1.9+i*.03,.2-i*.02,-.38+i*.062],[12.9,17.2,.05],[0,0,(i-2)*.004],["d9d5c8",.95,0]);
  g.face([[-4.55,-8.4,0],[8.35,-8.4,0],[8.35,8.8,0],[-4.55,8.8,0]],["ffffff",.92,0],0,9);
  // Espiral de arame na lateral.
  for(let i=0;i<31;i++){const y=-8.0+i*.545,p=[];for(let k=0;k<=12;k++){const a=k/12*2*PI*.86-.5;p.push([-4.62-Math.cos(a)*.36,y+(k/12)*.12,.02+Math.sin(a)*.36])}g.tubo(p,p.map(()=>.035),["c9ced3",.25,1],0,6);g.tubo([[-4.22,y,.004],[-4.22,y,.008]],[.10,.10],["2a1a10",1,0],0,14)}
  // Lápis, borracha, apontador e régua.
  g.em(pose([5.6,-3.9,.2],[0,0,.42]),()=>{g.tubo([[-3.6,0,0],[2.6,0,0]],[.17,.17],["e0901c",.35,0],0,6);g.tubo([[2.6,0,0],[3.12,0,0]],[.17,.052],["d8b083",.8,0],0,12);g.tubo([[3.12,0,0],[3.30,0,0]],[.052,.008],["17191c",.4,.2],0,10);g.tubo([[-3.95,0,0],[-3.6,0,0]],[.178,.178],["b9bec4",.3,1],0,20);g.tubo([[-4.22,0,0],[-3.95,0,0]],[.165,.165],["b8564a",.8,0],0,18)});
  g.em(pose([7.0,3.2,.18],[0,0,-.5]),()=>{g.caixa([-.35,0,0],[.9,.62,.34],undefined,["f1ede4",.7,0]);g.caixa([.42,0,0],[.75,.64,.36],undefined,["1f4d86",.6,0])});
  g.em(pose([-6.6,2.2,-.34],[0,0,1.46]),()=>{g.caixa([0,0,0],[9.5,.95,.07],undefined,["d8a13a",.3,0]);for(let i=0;i<=60;i++)g.caixa([-4.5+i*.15,.33-(i%5?0:.07),.04],[.014,i%5?.16:.30,.008],undefined,["3a2410",.8,0])});
  for(let i=0;i<8;i++)g.em(pose([-7.6+acaso(i)*2.2,-3.6+i*.34,-.24],[0,0,1.2+acaso(i+3)*.7]),()=>g.tubo([[-1.3,0,0],[1.1,0,0],[1.34,0,0]],[.11,.11,.02],[["c5330f","1f4d86","e0a51e","2f5d50","7a1a12","d8d5cc","ee6a1c","26303a"][i],.5,0],0,8));
  await respiro();const mesa=g.gpu(gl);await respiro();const carro=corpo().gpu(gl),rd=roda().gpu(gl);let alvo=null;
  // u: letras no lugar. c, l, m: contraste, fonte e tamanho, de 0 a 1. fim: a luz do quarto se apaga e o carrinho arranca.
  return function quadro({t=0,u=1,c=0,l=0,m=0,escala=1,fim=0,tela=1.6,ponteiro=[0,0],veu=0,corte=null,limpar=true}){
    const alta=tela<=1,W=[],k0=1+.10*m;
    pecas.forEach((q,i)=>{
      const n=pecas.length,at=(i%7)/7*.35+i/n*.25,v=suave(at,at+.40,u),s=1-v,e=k0*mix(1,escala,.35);
      const alvoX=mix(q.a.x,q.b.x,suave(.35,.65,l)),alvoY=q.a.y;
      const vira=suave(i/n*.45,.55+i/n*.45,l),lado=vira<.5?vira*PI:(vira-1)*PI,arco=Math.sin(v*PI)*(1.1+acaso(i)*1.4);
      const x=mix(q.solta[0],(alvoX+2.92)*e-2.92,v),y=mix(q.solta[1]-(alta?1.6:0),alvoY*e,v),z=mix(q.tomba>.5?.50:.16,ESP/2,v)+arco+Math.abs(Math.sin(lado))*.45;
      const M=pose([x,y,z],[-PI/2+q.tomba*s,lado,q.giro*s+Math.sin(v*PI)*(acaso(i+5)-.5)*1.2],e);
      // A origem da letra fica na linha de base. Aqui ela gira pelo meio.
      W.push([vira<.5?q.ma:q.mb,mul(M,pose([0,0,-.5])),q.cor]);
    });
    const anda=fim*fim*(3-2*fim),CP=alta?[mix(2.7,-1.7,anda),mix(-6.6,-4.9,anda)]:[mix(10.2,4.7,anda),mix(1.9,-.7,anda)],ang=alta?1.2:2.01,K=mul(pose([...CP,0],[0,0,ang],.44),pose([0,-2.1,0]));
    const rot=-anda*17,rodas=RODAS.map(([x,y])=>mul(K,mul(pose([x,y,RAIO],[0,0,x>0?0:PI]),pose([0,0,0],[x>0?rot:-rot,0,0]))));
    const sol=[-.72,.46,.52];
    alvo=mundo.sombrear([[mesa],...W,[carro,K],...rodas.map(r=>[rd,r])],{sol,centro:[2,0,0],meia:[11,10],fundo:22,lado:1536,folga:.02},alvo);
    const deriva=1-u,az=mix(-.10,.34,deriva)+ponteiro[0]*.05-t*.10,el=mix(1.08,.52,deriva)-ponteiro[1]*.03,d=(alta?17.2:11.3*Math.max(1,1.54/tela))*mix(1,.80,deriva)*mix(1,.94,fim),al=alta?[-.05,mix(-5.2,-2.4,deriva),0]:[mix(2.0,3.2,deriva),mix(-.62,.7,deriva),0];
    const olho=[al[0]+Math.sin(az)*Math.cos(el)*d,al[1]-Math.cos(az)*Math.cos(el)*d,Math.sin(el)*d],noite=lim(c*.86+fim*.95),f=1-noite,cf=ap(K,[0,4.5,.62]),df=uni(sub(ap(K,[0,8,.40]),cf));
    mundo.comecar({olho,alvo:al,fov:alta?.80:.62,sol,foco:[alta?0:.6,alta?-1:0,alta?9.5:8.2,.80],solCor:[4.7*f+.06,3.7*f+.07,2.45*f+.10],hor:[.42*f+.02,.30*f+.02,.19*f+.03],zen:[.15*f+.01,.17*f+.015,.22*f+.03],ceuA:[.34*f+.05,.34*f+.06,.38*f+.09],chao:[.22*f+.02,.14*f+.015,.08*f+.015],noite:0,nevoa:0,exp:.92,
      contraste:c,sombra:alvo,veu:[...PAPEL,veu],lado:[alta?0:1,.70],farol:[...cf,1,...df,fim*5.5],corte:corte??[0,0,0,0],longe:120},limpar);
    mundo.malha(mesa);
    for(const [ml,Wm,cor] of W)mundo.malha(ml,Wm,null,cor.map((v,j)=>mix(v,AMARELO[j],c)),c*.50*(1-fim*.6));
    mundo.malha(carro,K);for(const r of rodas)mundo.malha(rd,r);
    if(fim>.02&&!corte)mundo.brilhos([-.56,.56].map(x=>[...ap(K,[x,4.36,.60]),.9,fim*1.2,fim*1.0,fim*.75,0]));
  };
}
