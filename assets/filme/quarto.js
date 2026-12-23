// O quarto do TH em miniatura: um cenário só, atrás das seções do Creator. A rolagem leva a câmera de um canto
// a outro e o boneco vai junto. A luz do cenário vem pronta em quarto-luz.webp, então o celular só pinta.
import {ID,Malha,ap,camera,gira,mul,pose,uni} from "./malha.js?v=2";
import {montar} from "./boneco.js?v=1";
import {JANELA,SOL,barra,bola,cadeira,construir,controle,saco} from "./quarto-malha.js?v=1";
import {SONDAS,ESCALA} from "./quarto-luz.js?v=1";

const PI=Math.PI,lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,mix3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const suave=(a,b,x)=>{const t=lim((x-a)/(b-a));return t*t*(3-2*t)};

/* Cada parada: câmera deitada e em pé [olho, alvo, abertura], luzes [lâmpada, setup, vitral, neon] e o lugar do boneco [x, y, z, giro]. */
export const PARADAS={
  live:{l:[[.98,-2.35,1.62],[-.42,1.02,1.08],.60],a:[[.30,-3.05,1.72],[-.60,1.05,1.00],.68],luz:[.75,1.25,.16,1.25],quem:[-.72,.68,.52,.12]},
  videos:{l:[[-.42,-.42,2.16],[-.90,1.52,1.20],.64],a:[[-.62,-.86,2.20],[-.88,1.50,1.18],.80],luz:[.40,1.45,.10,1.0],quem:[-.72,.68,.52,PI+.05]},
  fe:{l:[[1.35,-1.75,1.52],[-1.45,.20,1.10],.60],a:[[1.25,-2.10,1.62],[-1.56,.08,1.16],.80],luz:[.30,.34,1.35,.30],quem:[-1.12,-.20,0,-PI/2+.35]},
  peso:{l:[[.35,-2.75,1.50],[1.28,.72,.95],.58],a:[[.62,-3.10,1.60],[1.32,.80,.98],.66],luz:[1.15,.55,.10,1.05],quem:[1.42,.42,.036,-.10]},
  soco:{l:[[.10,-2.05,1.42],[1.30,.90,1.04],.58],a:[[.05,-2.45,1.55],[1.30,.90,1.06],.70],luz:[1.05,.55,.10,1.30],quem:[1.09,.97,.036,PI/2-.26]},
  bola:{l:[[1.05,-3.55,1.20],[1.05,-.30,.80],.54],a:[[1.05,-3.95,1.30],[1.12,-.30,.86],.62],luz:[1.25,.50,.16,.85],quem:[1.18,-.62,0,-.05]},
  jogo:{l:[[1.35,-2.45,1.36],[.34,.16,.70],.58],a:[[1.10,-3.00,1.48],[.44,.05,.72],.68],luz:[.85,1.1,.22,1.0],quem:[.44,-.06,.375,.38]},
  noite:{l:[[2.55,-3.35,2.75],[-.42,.35,.92],.66],a:[[1.45,-4.75,3.15],[.02,.20,.74],.94],luz:[.36,1.3,.60,1.2],quem:[-.72,.68,.52,PI+.05]},
  tchau:{l:[[.62,-3.15,1.42],[-.25,.10,1.02],.62],a:[[.10,-3.85,1.55],[0,.10,.98],.68],luz:[1.1,1.0,.50,1.05],quem:[-.10,-.52,0,.10]},
  fliper:{l:[[.62,-2.95,1.55],[-1.32,-.86,1.06],.56],a:[[.35,-3.75,1.62],[-1.42,-.86,1.04],.64],luz:[.60,1.4,.40,.60],quem:[-1.27,-1.16,.17,-PI/2+.22]},
  // A abertura, no lugar do "tchau": ele chega com o fone na mão, segura diante do peito e põe na cabeça.
  oi:{l:[[.10,-3.80,1.36],[-.04,.60,1.00],.64],a:[[.10,-3.70,1.40],[-.20,.60,1.02],.74],luz:[1.05,1.1,.50,1.15],quem:[.06,-1.45,0,.04],sonda:"tchau"},
  pega:{l:[[.42,-3.30,1.20],[.06,-1.20,1.02],.60],a:[[.34,-3.55,1.20],[.06,-1.20,.98],.74],luz:[.80,1.2,.40,1.35],quem:[.06,-1.45,0,.04],sonda:"tchau"},
  fone:{l:[[.18,-3.00,.86],[.08,-1.20,1.10],.62],a:[[.17,-3.25,.88],[.07,-1.20,1.07],.76],luz:[.40,1.4,.26,1.7],quem:[.06,-1.45,0,.04],sonda:"tchau"}
};
const LAMPADA=[1,.80,.62],LARANJA=[1,.235,.030];

const VERT=`#version 300 es
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aM;
layout(location=4) in vec3 aA;layout(location=5) in vec3 aB;layout(location=6) in vec3 aV;
uniform mat4 uVP,uW;uniform vec4 uLuz,uEsc;uniform vec3 uCubo[6];uniform float uVivo;
out vec3 vP,vN,vE;out vec4 vC;out vec3 vM;flat out ivec2 vT;
void main(){
  vec4 p=uW*vec4(aP,1.);vP=p.xyz;vN=normalize(mat3(uW)*aN);vC=aC;vM=aM.xyz;int t=int(aM.w*255.+.5);vT=ivec2(t>>3,t&7);gl_Position=uVP*p;
  if(uVivo>.5){vec3 q=vN*vN;vE=q.x*uCubo[vN.x>0.?0:1]+q.y*uCubo[vN.y>0.?2:3]+q.z*uCubo[vN.z>0.?4:5];}
  else vE=aA.x*aA.x*uEsc.x*uLuz.x*vec3(${LAMPADA})+aB*aB*uEsc.y*uLuz.y+aV*aV*uEsc.z*uLuz.z+aA.y*aA.y*uEsc.w*uLuz.w*vec3(${LARANJA});
}`;
const FRAG=`#version 300 es
precision highp float;in vec3 vP,vN,vE;in vec4 vC;in vec3 vM;flat in ivec2 vT;out vec4 o;
uniform vec3 uOlho;uniform vec4 uLuz;uniform sampler2D tTela,tBreu;uniform float uCena;uniform float uVeu,uVivo;
vec3 tom(vec3 c){c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
void main(){
  // 5: facho do vitral. 6: sombra no chão. As duas entram por mistura.
  if(vT.x==5){vec4 t=texture(tTela,vC.rg);if(t.a<.4)discard;o=vec4(pow(t.rgb,vec3(2.2))*vM.z*uLuz.z*(1.-uVeu),1.);return;}
  if(vT.x==6){float d=length(vC.rg*2.-1.);o=vec4(vec3(mix(1.,1.-vM.z,smoothstep(1.,.15,d)*(1.-uVeu))),1.);return;}
  vec3 n=normalize(vN),v=normalize(uOlho-vP),cor=pow(vC.rgb,vec3(2.2)),em=vec3(0);if(dot(n,v)<0.)n=-n;
  float ru=vM.x,forca=vT.y==0?uLuz.x:vT.y==1?uLuz.y:vT.y==2?uLuz.z:uLuz.w;
  if(vT.x==2){vec2 q=vC.rg;vec4 t=texture(tTela,q);if(q.x<.626&&q.y<.502&&uCena>0.)t=mix(t,texture(tBreu,q/vec2(.625,.5)),uCena);if(t.a<.4)discard;cor=pow(t.rgb,vec3(2.2));em=cor*vM.z*(vT.y==2?2.6:1.9)*mix(.35,1.,min(forca,1.3));cor*=.2;}
  else if(vM.z>.05){em=cor*vM.z*(vT.y==3?1.75:2.2)*forca;cor=vec3(0);}
  if(vT.x==3){
    // Cerâmica de 45 cm com rejunte e uma variação leve por peça.
    vec2 q=(vP.xy+vec2(2.2,1.8))/.45,f=abs(fract(q)-.5),w=fwidth(q)*1.2+.006;vec2 id=floor(q);
    float j=max(smoothstep(.5-w.x-.008,.5-.004,f.x),smoothstep(.5-w.y-.008,.5-.004,f.y)),a=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
    cor*=mix(.90+.16*a,.52,j);ru=mix(ru,.9,j);
  }
  float nv=max(dot(n,v),0.),f=pow(1.-nv,5.);vec3 F0=mix(vec3(.04),cor,vM.y);
  // O brilho sai da própria luz do lugar: quanto mais liso, mais ele aparece de lado.
  vec3 luz=vE;if(uVivo>.5)luz=luz*1.6+vec3(.36,.335,.32)*(.30+.70*nv);
  vec3 esp=luz*(F0+(1.-F0)*f*(1.-ru)*.75)*(1.-ru)*1.5;
  if(uVivo>.5){vec3 h=normalize(v+normalize(vec3(-.35,-.55,.75)));float k=pow(max(dot(n,h),0.),mix(90.,10.,ru));esp+=luz*k*(1.-ru)*1.1;}
  vec3 c=cor*(1.-vM.y*.7)*luz+esp+em;
  // Do lado de fora, o quarto some no fundo da página.
  o=vec4(mix(tom(c),vec3(.0157,.0706,.1098),uVeu),1.);
}`;
const HV=`#version 300 es
layout(location=0) in vec4 aP;layout(location=1) in vec4 aK;uniform mat4 uVP;uniform float uH;uniform vec4 uLuz;out vec3 vK;
void main(){gl_Position=uVP*vec4(aP.xyz,1.);gl_PointSize=min(aP.w*uH/gl_Position.w,1000.);int q=int(aK.w+.5);vK=aK.rgb*(q==1?uLuz.y:q==2?uLuz.z:uLuz.w);}`;
const HF=`#version 300 es
precision mediump float;in vec3 vK;out vec4 o;uniform float uVeu;void main(){float r=length(gl_PointCoord*2.-1.);if(r>1.)discard;float k=pow(1.-r,2.4);o=vec4(vK*k*(1.-uVeu),1.);}`;

function programa(gl,v,f){
  const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}
  gl.linkProgram(p);return {p,u:n=>gl.getUniformLocation(p,n)};
}
// O desenho do vitral. tools/quarto/luz.c repete esta conta para projetar as cores no chão.
function vitral(u,v){
  const t=v>.62?(v-.62)/.38:0;if(v<0||v>1||Math.abs(u)>Math.sqrt(Math.max(0,1-t*t)))return null;
  const x=u*.46,y=(v-.56)*1.46,d=Math.hypot(x,y),s=(Math.atan2(y,x)/(2*PI)+.5)*12,k=Math.floor(s);
  if(Math.abs(x)<.05&&y>-.5&&y<.4||Math.abs(y-.1)<.045&&Math.abs(x)<.24)return [1,.62,.16];
  if(Math.abs(d-.335)<.04)return [.95,.10,.12];
  if(Math.abs(s-Math.floor(s+.5))*d<.022||Math.abs(Math.abs(d-.335)-.044)<.007)return [.01,.01,.012];
  return d>.335?[[.05,.16,.95],[.42,.08,.85],[.04,.55,.70],[.12,.22,.98]][k&3]:[[.10,.32,1],[.62,.12,.75],[.08,.62,.62]][k%3];
}
// Uma imagem só para as telas: live e abertura no monitor, vitral, fliperama e letreiro.
async function telas(respiro){
  const c=document.createElement("canvas");c.width=1024;c.height=1024;const x=c.getContext("2d"),A="Anton,Impact,sans-serif";
  const g=x.createLinearGradient(0,0,640,512);g.addColorStop(0,"#0b2a3a");g.addColorStop(1,"#05121c");x.fillStyle=g;x.fillRect(0,0,640,512);
  x.fillStyle="#ff782f";x.fillRect(0,430,640,82);x.textBaseline="middle";x.font="italic 250px "+A;x.fillStyle="#fff";x.fillText("TH",60,235);x.fillStyle="#ff782f";x.fillText(".",60+x.measureText("TH").width+4,235);
  x.font="54px "+A;x.fillStyle="#101215";x.fillText("KICK.COM/SOUOTH",60,474);
  // Vitral, com um pouco de grão no vidro.
  const L=384,H=1024,q=x.createImageData(L,H);for(let j=0;j<H;j++){if(j%64===0)await respiro();for(let i=0;i<L;i++){const k=vitral((i+.5)/L*2-1,1-(j+.5)/H),o=(j*L+i)*4;if(!k)continue;const r=.86+.14*Math.sin(i*.35+Math.sin(j*.11)*3)*Math.sin(j*.27);for(let e=0;e<3;e++)q.data[o+e]=255*(k[e]*r)**(1/2.2);q.data[o+3]=255}}
  x.putImageData(q,640,0);
  // Fliperama: os três jogos da página.
  x.fillStyle="#0a0f24";x.fillRect(0,512,320,512);x.font="64px "+A;x.textAlign="center";
  for(const [t,y,k] of [["REFLEXO",610,"#35e06a"],["MEMÓRIA",735,"#4aa8ff"],["PALCO",860,"#ffb21f"]]){x.fillStyle=k;x.fillText(t,160,y);x.globalAlpha=.25;x.fillRect(40,y+44,240,6);x.globalAlpha=1}
  x.fillStyle="#fff";x.font="30px "+A;x.fillText("TOQUE PARA JOGAR",160,968);
  x.fillStyle="#ff782f";x.fillRect(320,512,320,256);x.fillStyle="#101215";x.font="128px "+A;x.fillText("ARCADE",480,646);
  return c;
}

/* Extras do boneco no Creator: fone laranja e luvas. */
function fone(){
  const g=new Malha(),P=["17191d",.4,0],L=["f2601a",.34,0],arco=[];for(let i=0;i<=22;i++){const a=PI*i/22;arco.push([-Math.cos(a)*.385,.02,.40+Math.sin(a)*.375])}
  g.tubo(arco,arco.map(()=>.030),P,0,10);
  for(const s of [-1,1]){g.tubo([[s*.330,.02,.36],[s*.345,.02,.36],[s*.400,.02,.36],[s*.418,.02,.36]],[.098,.112,.112,.085],P,0,24);g.tubo([[s*.418,.02,.36],[s*.428,.02,.36]],[.078,.070],L,0,24)}
  return g;
}
function luva(s){
  const g=new Malha(),L=["c8261c",.34,0];g.tubo([[0,0,-.13],[0,0,-.16],[0,0,-.215]],[.082,.088,.080],["efece4",.5,0],0,18);
  g.tubo([[0,-.004,-.20],[0,-.012,-.235],[0,-.022,-.30],[0,-.026,-.365],[0,-.022,-.405],[0,-.018,-.420]],[.088,.116,.134,.128,.090,.03],L,0,22);
  g.tubo([[-s*.085,-.050,-.225],[-s*.115,-.075,-.285],[-s*.095,-.085,-.335]],[.040,.050,.030],L,0,12);return g;
}

/* Corpo articulado. b: [abre para frente, abre para o lado], c: cotovelo, p: coxa, j: joelho. fone: 0 na mão, 1 diante do peito, 2 na cabeça. */
const NEUTRO={olha:[0,0],tomba:0,dobra:0,b:[[.1,.2],[.1,.2]],c:[[-.2,0],[-.2,0]],perna:[[0,0],[0,0]],j:[0,0],pula:0,desce:0,torce:0,fone:2};
function corpo(p,{base,olha,tomba,dobra,b,c,perna,j,fone,pisca=0,luvas=false}){
  const T=mul(base,pose([0,0,0],[dobra,0,0])),C=mul(T,pose([0,.005,.655],[olha[1],tomba,olha[0]],1.14)),k=1-pisca*.92;
  const l=[[p.tronco,T],[p.cabeca,C],[p.olhos,mul(C,new Float32Array([1,0,0,0,0,1,0,0,0,0,k,0,0,0,.37*(1-k),1]))]];
  [-1,1].forEach((s,i)=>{
    const O=mul(T,pose([s*.308,.02,.545],[b[i][0],-s*b[i][1],0])),A=mul(O,pose([0,0,-.255],[c[i][0],-s*c[i][1],0]));l.push([p.braco,O],[luvas?p["luva"+i]:s<0?p.anteE:p.anteD,A]);if(luvas)l.push([s<0?p.anteE:p.anteD,A]);
    const X=mul(base,pose([s*.135,.02,-.02],[perna[i][0],-s*perna[i][1],0]));l.push([p.coxa,X],[p.canela,mul(X,pose([0,.004,-.32],[j[i],0,0]))]);
    // Na mão, o fone pende da haste. Depois sobe diante do rosto e encaixa.
    if(!i&&fone<1){const m=ap(mul(pose([-.308,.02,.545],[b[0][0],b[0][1],0]),pose([0,0,-.255],[c[0][0],c[0][1],0])),[0,-.02,-.30]);l.push([p.fone,mul(T,pose(mix3([m[0],m[1],m[2]-.775],FONE[0],fone)))])}
  });
  if(fone>=1){const q=suave(1.5,2,fone),[x,y,z,e]=fone<1.5?mix3(FONE[0],FONE[1],suave(1,1.5,fone)):mix3(FONE[1],FONE[2],q);l.push([p.fone,mul(T,pose([x,y,z],[olha[1]*q,tomba*q,olha[0]*q],e))])}
  return l;
}
// O fone diante do peito, diante do rosto e na cabeça [x, y, z, tamanho], e os braços com as mãos nas conchas em cada ponto.
const FONE=[[0,-.38,-.07,1],[0,-.42,.42,1.07],[0,.005,.655,1.14]],MAOS=[[[-.47,.56],[-.74,-.16]],[[-.63,1.98],[-.55,.71]],[[-.07,2.27],[-.09,.77]]];
// Mistura duas poses número a número.
const junta=(a,b,k)=>typeof a==="number"?mix(a,b,k):Array.isArray(a)?a.map((v,i)=>junta(v,b[i],k)):Object.fromEntries(Object.keys(a).map(n=>[n,junta(a[n],b[n],k)]));
const QUADRIL=.87; // altura do quadril em pé, na medida do boneco
const K=.60;       // tamanho do boneco no quarto

/* Uma ação por parada. t em segundos. Devolve a pose e o que ele está usando. */
const SENTADO={perna:[[-1.5,.10],[-1.5,.10]],j:[1.42,1.42]};
const ACOES={
  live:t=>{const oi=suave(.72,.80,t/7%1)*(1-suave(.94,1,t/7%1)),n=Math.sin(t*3.4);return {...SENTADO,olha:[.10*Math.sin(t*.8),.07+n*.045],tomba:n*.045,b:[[mix(-.55,-.4,oi),.12],[mix(-.62,-.2,oi),mix(.10,2.25,oi)]],c:[[-1.15,-.25],[mix(-1.05,-.15,oi),mix(-.25,.55+Math.sin(t*10)*.40,oi)]],j:[1.42+Math.sin(t*3.4)*.10,1.42]}},
  videos:t=>({...SENTADO,olha:[Math.sin(t*.5)*.22,-.05],b:[[-.85,.05],[-.85,.05]],c:[[-.75+Math.sin(t*11)*.05,-.2],[-.75+Math.sin(t*13+1)*.05,-.2]]}),
  fe:t=>({olha:[0,.10+Math.sin(t*.7)*.02],b:[[-.62,-.10],[-.62,-.10]],c:[[-1.45,-.62],[-1.45,-.62]],respira:1}),
  peso:t=>{const s=.5-.5*Math.cos(t*1.9),e=s*s*(3-2*s);return {olha:[0,-.05],b:[[mix(-.85,-3.02,e),mix(.42,.20,e)],[mix(-.85,-3.02,e),mix(.42,.20,e)]],c:[[mix(-2.15,-.10,e),0],[mix(-2.15,-.10,e),0]],perna:[[-.10*(1-e),.10],[-.10*(1-e),.10]],j:[.20*(1-e),.20*(1-e)],desce:.02*(1-e),barra:1}},
  soco:t=>{const q=t*1.5%4,jab=q<2?Math.max(0,Math.sin(q*PI))**1.6:0,dir=q>=2&&q<3?Math.max(0,Math.sin((q-2)*PI))**1.6:0;return {luvas:true,bate:Math.max(jab,dir*1.4),olha:[-.10,.10],dobra:.10+dir*.08,torce:jab*.28-dir*.48,b:[[mix(-1.05,-1.52,jab),.10],[mix(-1.0,-1.50,dir),.08]],c:[[mix(-1.75,-.08,jab),.05],[mix(-1.85,-.08,dir),.05]],perna:[[-.30,.10],[.26,.12]],j:[.34,.30],desce:.035+Math.abs(Math.sin(t*4.7))*.012}},
  bola:t=>{const f=t*1.25%1,lado=Math.floor(t*1.25)&1,sobe=Math.max(0,1-Math.abs(f<.5?f:f-1)/.24),e=sobe*sobe*(3-2*sobe);return {embaixada:[f,lado],olha:[lado?-.16:.16,mix(.34,.10,Math.sin(f*PI))],b:[[.25,.62],[.25,.62]],c:[[-.35,.2],[-.35,.2]],perna:lado?[[0,.06],[-.95*e,.06]]:[[-.95*e,.06],[0,.06]],j:lado?[.06,.72*e]:[.72*e,.06],desce:.012}},
  jogo:t=>{const g=Math.sin(t*1.15)*Math.sin(t*.43);return {perna:[[-1.44,.22],[-1.44,.22]],j:[.98+g*.05,.98-g*.05],dobra:.06,olha:[g*.30,.02],tomba:g*.22,b:[[-.72,.02],[-.72,.02]],c:[[-1.02+g*.06,-.80],[-1.02-g*.06,-.80]],mao:g}},
  tchau:t=>{const p=Math.max(0,Math.sin(t*2.1))**2*(Math.sin(t*.5)>0?1:.25);return {pula:p*.16,olha:[Math.sin(t*.9)*.12,.04],tomba:Math.sin(t*2.1)*.06,b:[[-.15,2.35],[-.15,2.35]],c:[[-.1,.45+Math.sin(t*9)*.35],[-.1,.45+Math.sin(t*9+.6)*.35]],perna:[[-.28*p,.10+.10*p],[-.28*p,.10+.10*p]],j:[.5*p,.5*p]}},
  fliper:t=>{const a=Math.sin(t*6.5)*Math.sin(t*.9);return {olha:[a*.08,.05],tomba:a*.06,dobra:.06,b:[[-1.18,.02],[-1.18,.02]],c:[[-.34+a*.12,-.12],[-.34+Math.max(0,Math.sin(t*14))*.16,-.12]],perna:[[0,.10],[0,.10]],j:[.05+Math.max(0,a)*.12,.05+Math.max(0,-a)*.12]}}
};
ACOES.noite=ACOES.videos;
// Abertura: começa na pose da foto, agacha, salta com uma volta inteira, acena e dança. No fim volta à mesma pose.
ACOES.oi=t=>{
  const x=t%9.6,ida=(a,b,c,d)=>suave(a,b,x)*(1-suave(c,d,x)),v=lim((x-.74)/.78),ar=Math.sin(v*PI),baixa=ida(.28,.58,.64,.80)+.75*ida(1.46,1.54,1.58,1.95),
    danca=ida(5.0,5.7,8.3,8.9),ritmo=Math.sin(t*6.6),onda=ida(1.8,2.1,4.7,5.1),passo=[.5+.5*ritmo,.5-.5*ritmo].map(k=>k*danca);
  return {fone:0,pula:ar*.42,torce:2*PI*suave(0,1,v)+Math.sin(t*3.3)*.16*danca,desce:.083*baixa+.010*danca,
    olha:[.05*Math.cos(t*.65)+.10*danca*Math.sin(t*3.3),.02-.10*ar+.06*baixa+.05*danca*ritmo],tomba:.06+.10*onda*Math.sin(t*2.2)+.10*danca*Math.sin(t*3.3),dobra:.10*baixa,
    b:[junta([-.35,.30],[-.15,1.45],ar).map((q,i)=>i?q:q+.16*danca*ritmo),junta([-.15,2.35-1.0*baixa+.2*ar],[-.72+.14*ritmo,.38],danca)],
    c:[junta([-.85,.05],[-.25,.35],ar),junta([-.1,.45+onda*Math.sin(t*9)*.40],[-1.30+.22*ritmo,-.15],danca)],
    perna:[[-.60*baixa-.95*ar-.30*passo[0],.07+.10*ar],[-.60*baixa-.35*ar-.30*passo[1],.07+.10*ar]],j:[1.20*baixa+1.15*ar+.60*passo[0],1.20*baixa+.70*ar+.60*passo[1]]};
};
const veste=(t,k)=>{const n=Math.sin(t*6.4)*suave(.9,1,k),[A,B,q]=k<.5?[MAOS[0],MAOS[1],suave(0,.5,k)]:[MAOS[1],MAOS[2],suave(.5,1,k)],m=junta(A,B,q),g=(.5+.5*n)*suave(.9,1,k);
  return {fone:1+k,olha:[.05*Math.sin(t*.8),mix(.20,-.03,suave(.2,.9,k))+n*.045],tomba:.03*Math.sin(t*1.1),b:[m[0],m[0]],c:[m[1],m[1]],desce:.012*g,perna:[[-.16*g,.07],[-.16*g,.07]],j:[.32*g,.32*g]}};
ACOES.pega=t=>veste(t,0);ACOES.fone=t=>veste(t,1);

export async function criarQuarto(gl,{luz,breu,respiro=()=>{}}){
  const M=programa(gl,VERT,FRAG),S=programa(gl,HV,HF);await respiro();
  const g=await construir(respiro);await respiro();
  const casa=g.gpu(gl);await respiro();
  // Luz calculada: três faixas da imagem, uma linha a cada 256 vértices.
  {const n=g.p.length/3,l=Math.ceil(n/256),c=document.createElement("canvas");c.width=256;c.height=l*3;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(luz,0,0);
    gl.bindVertexArray(casa.vao);
    for(let k=0;k<3;k++){const d=x.getImageData(0,l*k,256,l).data;gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);gl.vertexAttribPointer(4+k,3,gl.UNSIGNED_BYTE,true,4,0);gl.enableVertexAttribArray(4+k)}gl.bindVertexArray(null)}
  await respiro();
  const an=gl.getExtension("EXT_texture_filter_anisotropic"),imagem=fonte=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fonte);gl.generateMipmap(gl.TEXTURE_2D);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);return t};
  const pintura=await telas(respiro);await respiro();const atlas=imagem(pintura);await respiro();// A capa do vídeo chega depois. Até lá o monitor fica com a tela da live.
  let capa=null;Promise.resolve(breu).then(b=>{capa=imagem(b)}).catch(()=>{});
  const p=await montar(gl,true,respiro),sol={};
  Object.assign(p,{fone:fone().gpu(gl),luva0:luva(-1).gpu(gl),luva1:luva(1).gpu(gl)});await respiro();
  for(const [k,f] of Object.entries({cadeira,saco,bola,barra,controle})){sol[k]=f().gpu(gl);await respiro()}
  // Facho do vitral em fatias, cada vez mais fracas, e a mancha de sombra no chão.
  const f=new Malha(),{y,z,w,h}=JANELA;for(let i=0;i<26;i++){const d=.06+i*.088,a=1+i*.012;f.face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[-2.19+SOL[0]*d,y+SOL[1]*d+u*w/2*a,z+SOL[2]*d+v*h/2*a]),["ffffff",0,0,.052*(1-i/27)],0,5,[[.625,1],[1,1],[1,0],[.625,0]])}
  const facho=f.gpu(gl),m=new Malha();m.face([[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]],["ffffff",0,0,.78],0,6,[[0,0],[1,0],[1,1],[0,1]]);const mancha=m.gpu(gl);
  // Halos: [x, y, z, tamanho, cor, luz de que depende].
  const H=[[.66,1.70,1.86,1.5,.62,.17,.03,3],[.66,1.70,1.86,.7,.50,.16,.03,3],[-.88,1.62,.90,1.0,.05,.09,.55,1],[-1.45,1.62,.90,.6,.05,.08,.5,1],[-.30,1.62,.90,.6,.05,.08,.5,1],[-.88,1.42,1.30,1.25,.05,.11,.17,1],[.62,1.06,.64,.62,.05,.09,.45,1],[.72,1.06,.64,.40,.22,.05,.5,1],[-.72,1.0,.77,.55,.01,.13,.02,1],[-1.70,-1.16,1.60,.62,.38,.12,.02,1],[-1.84,-1.16,1.20,.55,.04,.08,.20,1],[-2.08,.98,1.50,.34,.9,.42,.10,2],[-2.1,.10,1.60,1.6,.10,.07,.22,2]];
  const poeira=Array.from({length:22},(_,i)=>{const a=x=>{const s=Math.sin((i+1)*x)*43758.5;return s-Math.floor(s)};return [a(12.9),a(78.2),a(37.7),a(93.1)]});
  const hv=gl.createVertexArray(),hb=gl.createBuffer(),hd=new Float32Array((H.length+poeira.length)*8);gl.bindVertexArray(hv);gl.bindBuffer(gl.ARRAY_BUFFER,hb);gl.bufferData(gl.ARRAY_BUFFER,hd.byteLength,gl.DYNAMIC_DRAW);
  for(const k of [0,1]){gl.vertexAttribPointer(k,4,gl.FLOAT,false,32,k*16);gl.enableVertexAttribArray(k)}gl.bindVertexArray(null);
  if(!gl.getProgramParameter(M.p,gl.LINK_STATUS)||!gl.getProgramParameter(S.p,gl.LINK_STATUS))throw Error((gl.getProgramInfoLog(M.p)||gl.getProgramInfoLog(S.p)||"quarto").slice(0,300));
  const U=Object.fromEntries(["uVP","uW","uLuz","uEsc","uCubo","uVivo","uOlho","tTela","tBreu","uCena","uVeu"].map(n=>[n,M.u(n)])),u=Object.fromEntries(["uVP","uH","uLuz","uVeu"].map(n=>[n,S.u(n)]));
  const nomes=Object.keys(PARADAS),cubo=new Float32Array(18);
  const luzDe=(nome,L)=>{const s=SONDAS[nomes.indexOf(PARADAS[nome].sonda??nome)];for(let k=0;k<18;k++)cubo[k]=s[k]*L[0]+s[18+k]*L[1]+s[36+k]*L[2]+s[54+k]*L[3];return cubo};

  // claro: 1 acende a lâmpada do quarto. de e para: nomes das paradas. q: 0 a 1 entre elas. t: tempo do boneco. veu: quanto a cena já sumiu.
  // moldura: na abertura a cena tem de cair em cima da foto. alta diz qual das duas fotos, k quantas vezes a tela é mais alta que ela.
  return function desenhar({de,para=de,q=0,t=0,tela=1.6,ponteiro=[0,0],veu=0,lado=0,sobe=0,claro=0,moldura,largura=gl.drawingBufferWidth,altura=gl.drawingBufferHeight}){
    const camara=n=>{const P=PARADAS[n];if(n!=="oi"||!moldura)return tela<=1.05?P.a:P.l;const [o,m,f]=moldura.alta?P.a:P.l;return [o,m,2*Math.atan(Math.tan(f/2)*moldura.k)]};
    const A=PARADAS[de],B=PARADAS[para],e=suave(0,1,q),ca=camara(de),cb=camara(para),L=mix3(A.luz,B.luz,e);L[0]+=claro*.95;L[2]*=1+claro*.6;
    // Entre duas paradas a câmera recua um pouco, para o caminho ficar claro.
    const arco=Math.sin(e*PI)*Math.min(1,Math.hypot(...ca[1].map((v,i)=>v-cb[1][i]))/2),alvo=mix3(ca[1],cb[1],e),o0=mix3(ca[0],cb[0],e),olho=[o0[0]+arco*.5+ponteiro[0]*.16,o0[1]-arco*1.1,o0[2]+arco*.45-ponteiro[1]*.10],fov=mix(ca[2],cb[2],e);
    // Na abertura a câmera anda devagar em volta dele, a partir do ponto da foto.
    const roda=((de==="oi"?1-e:0)+(para==="oi"?e:0))*suave(0,2.5,t);olho[0]+=roda*.38*Math.sin(t*.42);olho[2]+=roda*.09*Math.sin(t*.55);
    const VP=camera(olho,alvo,fov,tela,[lado,sobe],.08,20);
    // O boneco pula de um lugar para o outro.
    const pulo=Math.sin(e*PI),dist=Math.hypot(A.quem[0]-B.quem[0],A.quem[1]-B.quem[1]),longe=dist>.05,nome=e<.5?de:para,
      F={...NEUTRO,...(longe||de===para?ACOES[nome](t):de==="pega"&&para==="fone"?veste(t,q):junta({...NEUTRO,...ACOES[de](t)},{...NEUTRO,...ACOES[para](t)},e))};if(["oi","pega","fone","live","tchau"].includes(nome))F.olha=[F.olha[0]+ponteiro[0]*.30,F.olha[1]+ponteiro[1]*.14];let d=B.quem[3]-A.quem[3];d=Math.atan2(Math.sin(d),Math.cos(d));
    const P=longe?mix3(A.quem.slice(0,3),B.quem.slice(0,3),suave(.12,.88,q)):A.quem.slice(0,3),giro=A.quem[3]+d*e+F.torce,Qz=n=>["live","videos","noite","jogo"].includes(n)?.02:QUADRIL;
    const base=mul(pose([P[0],P[1],P[2]+mix(Qz(de),Qz(para),e)*K+(longe?pulo*Math.min(.55,.25+dist*.22):0)+F.pula-F.desce],[longe?pulo*.25:0,0,giro]),pose([0,0,0],[0,0,0],K));
    const pisca=(x=>x<.04?Math.sin(x/.04*PI):0)(t/3.7%1),lista=corpo(p,{base,...F,pisca,...(longe&&pulo>.12?{b:[[-.4,1.2*pulo+.2],[-.4,1.2*pulo+.2]],perna:[[-.9*pulo,.1],[-.5*pulo,.1]],j:[1.0*pulo,.7*pulo]}:{})});
    const vivos=[[nome,lista]],sombras=[[P[0],P[1],.30+.10*(1-pulo),nome==="peso"||nome==="soco"?.040:.010]];
    // Objetos de cena no lugar de sempre, ou na mão dele.
    // A cadeira gira com ele. Vazia, fica meio de lado.
    const cad=n=>["live","videos","noite"].includes(n),ang=n=>cad(n)?PARADAS[n].quem[3]:.6;let gc=ang(para)-ang(de);gc=ang(de)+Math.atan2(Math.sin(gc),Math.cos(gc))*e;
    vivos.push(["live",[[sol.cadeira,pose([-.72,.68,0],[0,0,gc])]]]);sombras.push([-.72,.68,.36,.010]);
    const golpe=nome==="soco"&&pulo<.3?F.bate:0;vivos.push(["soco",[[sol.saco,mul(pose([1.55,1.02,2.29],[golpe*.13+Math.sin(t*2.2)*.015,-golpe*.10+Math.sin(t*1.7)*.012,-.55]),ID)]]]);sombras.push([1.55,1.02,.26,.040]);
    let bo=[1.72,.02,.105],rb=0;if(nome==="bola"&&pulo<.2){const [k,s]=F.embaixada,x=k<.5?k:k-1,al=.33+.44*(1-(2*k-1)**2),lad=mix(s?.10:-.10,s?-.10:.10,k);bo=ap(pose([P[0],P[1],0],[0,0,giro]),[lad,-.30,al]);rb=t*4}
    vivos.push(["bola",[[sol.bola,pose(bo,[rb,rb*.3,0])]]]);sombras.push([bo[0],bo[1],mix(.13,.20,lim(bo[2])),.012]);
    if(nome==="peso"&&pulo<.2){const s=.5-.5*Math.cos(t*1.9),k=s*s*(3-2*s),alt=P[2]+(QUADRIL+mix(.50,1.13,k))*K-F.desce;vivos.push(["peso",[[sol.barra,mul(pose([P[0],P[1],alt],[0,0,giro]),pose([0,mix(-.21,-.03,k),0]))]]])}
    else vivos.push(["peso",[[sol.barra,pose([1.42,-.02,.150],[0,0,.04])]]]);
    vivos.push(["jogo",[[sol.controle,nome==="jogo"&&pulo<.2?mul(base,pose([F.mao*.03,-.375,.375],[-.55,F.mao*.25,0],1.9)):pose([.62,.02,.425],[.10,.22,.5])]]]);

    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,largura,altura);gl.clearColor(.0157,.0706,.1098,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
    gl.useProgram(M.p);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,capa);gl.uniform1i(U.tBreu,1);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.uniform1i(U.tTela,0);gl.uniformMatrix4fv(U.uVP,false,VP);gl.uniform3fv(U.uOlho,olho);gl.uniform4fv(U.uEsc,ESCALA);gl.uniform1f(U.uVeu,veu);
    // A vela oscila. O monitor passa da live para a abertura.
    const vela=1+.06*Math.sin(t*11)*Math.sin(t*7.3),Lv=[L[0],L[1],L[2]*vela,L[3]],noVideo=x=>x==="videos"&&capa?1:0;gl.uniform4fv(U.uLuz,Lv);
    const peca=(g,W)=>{gl.uniformMatrix4fv(U.uW,false,W);gl.bindVertexArray(g.vao);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_INT,0)};
    gl.uniform1f(U.uVivo,0);gl.uniform1f(U.uCena,mix(noVideo(de),noVideo(para),e));peca(casa,ID);
    gl.uniform1f(U.uVivo,1);for(const [n,l] of vivos){
      if(n===nome&&longe&&pulo>0){const a=luzDe(de,Lv).slice(),b=luzDe(para,Lv);for(let k=0;k<18;k++)cubo[k]=mix(a[k],b[k],e)}else luzDe(n,Lv);
      gl.uniform3fv(U.uCubo,cubo);for(const [g,W] of l)peca(g,W);
    }
    gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.ZERO,gl.SRC_COLOR);for(const [x,y,r,z] of sombras)peca(mancha,mul(pose([x,y,z+.003]),new Float32Array([r,0,0,0,0,r,0,0,0,0,1,0,0,0,0,1])));
    gl.blendFunc(gl.ONE,gl.ONE);peca(facho,ID);
    H.forEach((h,i)=>{const k=i===11?vela*vela:1;hd.set([h[0],h[1],h[2],h[3],h[4]*k,h[5]*k,h[6]*k,h[7]],i*8)});
    poeira.forEach(([a,b,c,s],i)=>{const d=(a+t*.018*(1+s))%1*2.0,x=-2.1+SOL[0]*d;hd.set([x,y+SOL[1]*d+(b-.5)*.8+Math.sin(t*.4+i)*.05,z+SOL[2]*d+(c-.5)*1.1+Math.sin(t*.3+i*2)*.06,.013+.012*s,.42,.38,.55,2],(H.length+i)*8)});
    gl.useProgram(S.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform1f(u.uH,altura/Math.tan(fov/2));gl.uniform4fv(u.uLuz,Lv);gl.uniform1f(u.uVeu,veu);gl.bindVertexArray(hv);gl.bindBuffer(gl.ARRAY_BUFFER,hb);gl.bufferSubData(gl.ARRAY_BUFFER,0,hd);gl.drawArrays(gl.POINTS,0,H.length+poeira.length);
    gl.depthMask(true);gl.disable(gl.BLEND);gl.bindVertexArray(null);
    return {VP,ele:P};
  };
}
