// Mini-Gabriel: um boneco de brinquedo articulado, desenhado por código. Senta em cima do nome na abertura,
// balança as pernas, acompanha o cursor (ou a inclinação do celular) e chama para conversar.
// De frente para -y, z para cima. A origem é o assento.
import {LOGO} from "./corredor.js?v=2";
import {ID,Malha,camera,contorno,mul,pose,uni,vet} from "./malha.js?v=2";

const PI=Math.PI,lim=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t;
const suave=(a,b,x)=>{const t=lim((x-a)/(b-a));return t*t*(3-2*t)};
const PELE=["bb7b53",.42,0],NARIZ=["ad6a46",.42,0],CABELO=["1b1411",.46,0],RASPADO=["120d0b",.95,0],PRETO=["17191d",.62,0],GOLA=["0e1013",.6,0],
  JEANS=["2b4a72",.70,0],BARRA=["48698f",.74,0],BRANCO=["f7f4ec",.32,0],LARANJA=["f2601a",.34,0],PRATA=["d5dadd",.16,1],OLHO=["0a0808",.08,0],DENTE=["fffdf6",.22,0],LABIO=["a5503f",.45,0];

// Volume entre a esfera e o cubo: o cantinho arredondado que dá cara de brinquedo.
const pot=(v,e)=>Math.sign(v)*Math.abs(v)**e;
function volume(g,[x,y,z],[a,b,c],e,m,N=28){
  const M=N>>1,ini=g.p.length/3;
  for(let i=0;i<=M;i++)for(let j=0;j<=N;j++){
    const u=-PI/2+PI*i/M,w=2*PI*j/N,cu=Math.cos(u),su=Math.sin(u),cw=Math.cos(w),sw=Math.sin(w);
    g.ponto([x+a*pot(cu,e)*pot(cw,e),y+b*pot(cu,e)*pot(sw,e),z+c*pot(su,e)],uni([pot(cu,2-e)*pot(cw,2-e)/a+1e-9,pot(cu,2-e)*pot(sw,2-e)/b,pot(su,2-e)/c]),m);
  }
  for(let i=0;i<M;i++)for(let j=0;j<N;j++){const k=ini+i*(N+1)+j;g.i.push(k,k+1,k+N+2,k,k+N+2,k+N+1)}
}
const CAB=[.315,.285,.325],EC=.74,CZ=.36; // cabeça: meias medidas, forma e altura acima do pescoço
// Frente do rosto num ponto [x, z] medido a partir do centro da cabeça.
const rosto=(x,z,fora=0)=>-(CAB[1]*Math.max(0,1-Math.abs(x/CAB[0])**(2/EC)-Math.abs(z/CAB[2])**(2/EC))**(EC/2)+fora);
const nele=(x,z,fora)=>[x,rosto(x,z,fora),CZ+z];
const acaso=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

async function cabeca(respiro){
  const g=new Malha(),r=acaso(19);
  volume(g,[0,0,CZ],CAB,EC,PELE,40);
  for(const s of [-1,1]){volume(g,[s*.318,.035,CZ-.02],[.045,.035,.075],.9,PELE,14);volume(g,[s*.338,.012,CZ-.02],[.018,.02,.045],.9,NARIZ,10)}
  // Cabelo: lados mais baixos e, em cima, cachos soltos em várias direções.
  volume(g,[0,.055,CZ+.085],[.333,.285,.255],.80,RASPADO,32);volume(g,[0,.045,CZ+.215],[.335,.300,.185],.86,RASPADO,32);
  const cacho=(c,n,R,esp)=>{
    const a=uni([r()-.5,r()-.5,r()-.5]),t=uni(vet(n,a)),b=uni(vet(n,t)),f=r()*2*PI,volta=1.15+r()*.5,L=.020+r()*.035,ps=[],rs=[],Q=15;
    // Eixo quase deitado sobre a cabeça, para o anel aparecer de frente.
    for(let i=0;i<=Q;i++){const u=i/Q,w=f+u*volta*2*PI,q=R*(1-.25*u);ps.push(c.map((v,k)=>v+t[k]*Math.cos(w)*q+(b[k]*.55+n[k]*.83)*Math.sin(w)*q+b[k]*(u-.5)*L));rs.push(esp*(1-Math.abs(2*u-1)**5*.72))}
    g.tubo(ps,rs,CABELO,0,7);
  };
  for(let k=0;k<250;k++){
    // Espalha por igual e guarda só topo, frente, lados altos e nuca.
    const z=1-2*(k+.5)/250,w=k*2.39996,q=Math.sqrt(1-z*z),n=[Math.cos(w)*q,Math.sin(w)*q,z],frente=n[1]<-.35&&Math.abs(n[0])<.72;
    if(z<(frente?-.02:-.42))continue;
    const p=[pot(n[0],.86)*.350,.045+pot(n[1],.86)*.318,CZ+.195+pot(z,.86)*.205];
    if(frente&&p[2]<CZ+.165)continue;
    cacho(p,uni(n),.034+r()*.028,.0125+r()*.0055);await respiro();
  }
  // Franja: cachos que caem na testa.
  for(const [x,z,R] of [[-.20,.200,.044],[-.125,.178,.050],[-.045,.190,.046],[.035,.168,.052],[.115,.186,.048],[.195,.205,.044],[-.245,.150,.036],[.250,.155,.036],[-.085,.225,.05],[.075,.225,.05]])cacho(nele(x,z,.035),[x*.8,-1,.25],R,.0145);
  // Sobrancelhas, nariz, bigode, mosca e cavanhaque.
  for(const s of [-1,1]){
    const fio=(ps,rs)=>g.tubo(ps.map(([x,z,f])=>nele(s*x,z,f)),rs,CABELO,0,9);
    fio([[.042,.092,.004],[.070,.104,.007],[.105,.111,.008],[.140,.108,.007],[.172,.095,.005],[.196,.077,.002]],[.0125,.0165,.0165,.0145,.0105,.0050]);
    fio([[.010,-.126,.000],[.034,-.120,.004],[.062,-.121,.005],[.090,-.130,.004],[.114,-.146,.002],[.128,-.163,-.001]],[.0060,.0092,.0098,.0086,.0062,.0028]);
  }
  volume(g,nele(0,-.058,.018),[.038,.042,.048],.95,NARIZ,16);
  volume(g,nele(0,-.232,-.002),[.013,.010,.016],.9,CABELO,10);
  const queixo=Array.from({length:17},(_,i)=>i/8-1);g.tubo(queixo.map(u=>nele(u*.112,-.279+.034*u*u,-.010)),queixo.map(u=>.0245*(1-u*u)**.5+.003),CABELO,0,12);
  // Sorriso aberto: dentes, e o lábio por baixo.
  const N=14,cima=u=>-.158+.022*u*u,baixo=u=>-.158-.050*(1-u*u)**.8+.022*u*u,ini=g.p.length/3;
  for(let i=0;i<=N;i++){const u=i/N*2-1,x=u*.105;for(const z of [cima(u),baixo(u)])g.ponto(nele(x,z,.004),uni([x*1.4,-1,-.1]),DENTE)}
  for(let i=0;i<N;i++){const k=ini+i*2;g.i.push(k,k+1,k+3,k,k+3,k+2)}
  g.tubo(Array.from({length:N+1},(_,i)=>{const u=i/N*2-1;return nele(u*.108,baixo(u)-.003,.003)}),Array.from({length:N+1},(_,i)=>.004+.0065*(1-(i/N*2-1)**2)),LABIO,0,8);
  // Óculos prata: barra de cima firme, aro fino embaixo, ponte e hastes.
  for(const s of [-1,1]){
    const cx=s*.128,cz=.014,w=.104,h=.066,aro=[];for(let i=0;i<=28;i++){const a=i/28*2*PI;const x=cx+pot(Math.cos(a),.55)*w,z=cz+pot(Math.sin(a),.62)*h;aro.push([x,rosto(x*.86,z,.036),CZ+z])}
    g.tubo(aro,aro.map((_,i)=>i<=14?.0098:.0062),PRATA,0,8);
    g.tubo([[s*.226,rosto(.195,.05,.034),CZ+.056],[s*.300,-.150,CZ+.050],[s*.336,.030,CZ+.030]],[.013,.012,.010],PRATA,0,8);
  }
  g.tubo([[-.026,rosto(.026,.03,.040),CZ+.034],[0,rosto(0,.04,.050),CZ+.046],[.026,rosto(.026,.03,.040),CZ+.034]],[.0085,.0085,.0085],PRATA,0,8);
  return g;
}
function olhos(){
  const g=new Malha();
  for(const s of [-1,1]){volume(g,nele(s*.122,.010,-.002),[.037,.020,.050],.95,OLHO,18);volume(g,nele(s*.122-.013,.031,.017),[.0115,.006,.0115],1,DENTE,10)}
  return g;
}
function tronco(emPe){
  const g=new Malha();
  volume(g,[0,.02,.345],[.275,.185,.335],.54,PRETO,36);
  g.tubo([[0,.01,.60],[0,.005,.74]],[.094,.090],PELE,0,20);
  g.em(pose([0,.008,.650],[PI/2,0,0]),()=>{const v=[];for(let i=0;i<=10;i++){const a=i/10*2*PI;v.push([.112+Math.cos(a)*.024,Math.sin(a)*.018])}g.torno(v,GOLA,0,28)});
  // GT no peito.
  g.em(pose([-.112,-.176,.455],[-.10,0,-.10]),()=>{for(const d of [LOGO.G,LOGO.T])g.chapa(contorno(d,452),{k:.115,x:-.052,esp:.012,ch:.002,frente:LARANJA})});
  volume(g,[0,.02,.03],[.262,.178,.125],.55,JEANS,32);
  if(!emPe)for(const s of [-1,1])g.tubo([[s*.140,-.02,.085],[s*.146,-.22,.092],[s*.150,-.400,.085],[s*.150,-.445,.060]],[.128,.122,.112,.085],JEANS,0,20);
  return g;
}
// Braço e antebraço pendurados no próprio eixo: ombro e cotovelo são a origem de cada peça.
function braco(){
  const g=new Malha();volume(g,[0,0,0],[.108,.108,.108],1,PRETO,20);
  g.tubo([[0,0,-.01],[0,0,-.10],[0,0,-.185]],[.106,.108,.112],PRETO,0,20);g.tubo([[0,0,-.12],[0,0,-.255]],[.076,.070],PELE,0,16);volume(g,[0,0,-.255],[.071,.071,.071],1,PELE,16);return g;
}
function antebraco(s){
  const g=new Malha();g.tubo([[0,0,0],[0,0,-.10],[0,0,-.205]],[.070,.068,.056],PELE,0,16);
  // Relógio preto no pulso esquerdo e mão de luva, com polegar.
  volume(g,[0,-.004,-.276],[.078,.056,.088],.82,PELE,20);volume(g,[-s*.070,-.020,-.246],[.028,.030,.054],.95,PELE,12);return g;
}
function canela(){
  const g=new Malha();volume(g,[0,0,0],[.112,.110,.105],1,JEANS,20);
  g.tubo([[0,0,0],[0,.004,-.16],[0,.006,-.315]],[.110,.102,.106],JEANS,0,20);g.tubo([[0,.006,-.300],[0,.006,-.345]],[.112,.112],BARRA,0,20);
  g.tubo([[0,.006,-.33],[0,.006,-.39]],[.066,.066],BRANCO,0,14);
  // Tênis branco com detalhe laranja.
  volume(g,[0,-.055,-.430],[.098,.170,.072],.62,BRANCO,26);volume(g,[0,-.058,-.480],[.104,.178,.030],.40,["e9e4d8",.5,0],26);
  for(const s of [-1,1])volume(g,[s*.088,-.020,-.425],[.016,.060,.018],.6,LARANJA,12);return g;
}
// Peças soltas, prontas para qualquer cena. poses() devolve cada uma no lugar.
export async function montar(gl,emPe=false,respiro=()=>{}){
  const q={tronco:tronco(emPe),cabeca:await cabeca(respiro),olhos:olhos(),braco:braco(),anteE:antebraco(-1),anteD:antebraco(1),canela:canela()};
  if(emPe){const g=q.canela,c=new Malha();c.tubo([[0,0,0],[0,.004,-.18],[0,.004,-.33]],[.128,.118,.110],JEANS,0,20);q.coxa=c}
  for(const k in q){await respiro();q[k]=q[k].gpu(gl)}
  return q;
}
// olha: [giro, inclinação] da cabeça. aceno: 0 a 1. pernas: ângulo de cada canela. pisca: 0 a 1.
export function poses(p,{base=ID,olha=[0,0],tomba=0,aceno=0,onda=0,pernas=[0,0],pisca=0,respira=0,emPe=false}={}){
  const T=mul(base,pose([0,0,respira*.006])),C=mul(T,pose([0,.005,.655],[olha[1],tomba,olha[0]],1.14)),lista=[[p.tronco,T],[p.cabeca,C]];
  const k=1-pisca*.92;lista.push([p.olhos,mul(C,new Float32Array([1,0,0,0,0,1,0,0,0,0,k,0,0,0,(CZ+.010)*(1-k),1]))]);
  for(const s of [-1,1]){
    const a=s>0?aceno:0,O=mul(T,pose([s*.308,.02,.545],[mix(emPe?.10:.24,-.18,a),s*mix(emPe?-.20:-.30,-2.05,a),0])),A=mul(O,pose([0,0,-.255],[mix(emPe?-.22:-.42,-.12,a),s*mix(emPe?.10:.16,-.75+onda*.42,a),0]));
    lista.push([p.braco,O],[s<0?p.anteE:p.anteD,A]);
    if(emPe)lista.push([p.coxa,mul(T,pose([s*.135,.02,-.02]))],[p.canela,mul(T,pose([s*.135,.024,-.34]))]);
    else lista.push([p.canela,mul(T,pose([s*.150,-.452,.045],[pernas[s<0?0:1],0,0]))]);
  }
  return lista;
}

// O alto da letra em que ele senta, projetado na tela: no D de Teodoro ou, em pé, no G de Gabriel.
function assento({nome,giro,cam:[cx,cy,cz],lente:[gx,gy,lf]}){
  const W=innerWidth,H=innerHeight,g=W>H?4:0,[nx,ny,nz,nl]=nome.slice(g,g+4),a=giro[g],q=(g?.42:.80)*nl,z=nz+Math.sin(a)*q-cz,e=lf*H/2;
  const y=H/2-((ny+nl*.139-cy)/z-gy)*e;
  return {x:W/2+((nx+(g?1:-1)*Math.cos(a)*q-cx)/z-gx)*e,y,k:Math.min(nl*(g?.265:.22)*e/z,(y-(W>760?80:70))/1.62)};
}
/* A vida dele na abertura. O link inteiro leva ao contato. vista() é o plano da câmera enquanto o nome está na tela. */
export async function morar(link,{respiro,vista,cursor,ligado}){
  const tela=document.createElement("canvas");tela.setAttribute("aria-hidden","true");link.prepend(tela);
  const p=await palco(tela,respiro);if(!p){tela.remove();return}
  const LARG=1.9,ALTO=2.55,SOBE=1.76,D=6.4;let k0=0,antes=0,t=0,chegou=0,lento=16,olha=[0,0],alvo=[0,0],troca=1.2,pisca=2,aceno=0,sobre=false,pedido=0,visto=true;
  const olho=[-.5,-D,.42],abre=2*Math.atan(ALTO/2/D),meio=SOBE-ALTO/2;
  link.addEventListener("pointerenter",()=>{sobre=true;acordar()});link.addEventListener("pointerleave",()=>{sobre=false});link.addEventListener("focus",()=>{sobre=true;acordar()});link.addEventListener("blur",()=>{sobre=false});
  const acordar=()=>{if(!pedido){antes=0;pedido=requestAnimationFrame(quadro)}};
  function quadro(agora){
    pedido=0;const plano=vista(),a=plano&&assento(plano);
    // Animação desligada: o link volta a ser a foto dele, no lugar que o CSS marca.
    if(!ligado()){link.removeAttribute("style");link.classList.remove("aqui","fala");k0=chegou=0;return}
    if(!a||document.hidden||!visto){link.classList.toggle("aqui",!!a);return}
    const dt=antes?Math.min(.05,(agora-antes)/1000):.016;lento=mix(lento,antes?agora-antes:16,.05);antes=agora;
    // Aparelho apertado: metade dos quadros, para a página nunca sentir.
    if(lento>26&&(quadro.par=!quadro.par)){pedido=requestAnimationFrame(quadro);return}
    t+=dt;chegou=Math.min(4,chegou+dt);link.classList.add("aqui");
    if(!k0||Math.abs(a.k/k0-1)>.25){k0=a.k;const d=Math.min(2,devicePixelRatio||1);tela.style.cssText=`width:${LARG*k0}px;height:${ALTO*k0}px;left:${-LARG*k0/2}px;top:${-SOBE*k0}px`;tela.width=LARG*k0*d;tela.height=ALTO*k0*d;link.style.setProperty("--k",k0+"px")}
    // Queda, quique curto e aceno de chegada.
    const q=chegou/.62,cai=q<1?(1-q*q)*(a.y+SOBE*k0):q<1.45?-Math.sin((q-1)/.45*PI)*k0*.10:0,amassa=q>=1&&q<1.5?Math.sin((q-1)/.5*PI)*.055:0;
    link.style.transform=`translate3d(${a.x.toFixed(1)}px,${(a.y-cai).toFixed(1)}px,0) scale(${(a.k/k0).toFixed(4)})`;
    link.classList.toggle("fala",chegou>1.05);
    const quer=(chegou>.75&&chegou<2.7)||sobre;aceno+=((quer?1:0)-aceno)*Math.min(1,dt*7);
    const c=cursor();
    if(c)alvo=[lim((c[0]+1-a.x/innerWidth*2)*1.05,-.72,.72),lim(((c[1]+1)/2-(a.y-k0)/innerHeight)*.95,-.30,.42)];
    else if((troca-=dt)<0){troca=1.6+Math.random()*2.6;alvo=Math.random()<.4?[0,.04]:[(Math.random()-.5)*1.1,(Math.random()-.35)*.4]}
    olha=olha.map((v,i)=>v+(alvo[i]-v)*Math.min(1,dt*6));if((pisca-=dt)<-.13)pisca=1.8+Math.random()*3.2;
    const ar=q<1?1:0,b=pose([0,0,0],[0,0,-.06],1-amassa);
    p.desenhar(poses(p.pecas,{base:b,olha,tomba:Math.sin(t*1.1)*.03+aceno*.07,aceno:Math.max(aceno,ar*.8),onda:Math.sin(t*9.5),pernas:[Math.sin(t*2.6)*.30+.04-ar*.5,Math.sin(t*2.6+2.5)*.30+.04-ar*.3],pisca:pisca<0?1-Math.abs(pisca+.065)/.065:0,respira:Math.sin(t*2)}),camera(olho,[0,0,meio],abre,LARG/ALTO,[0,0],1,20),olho);
    pedido=requestAnimationFrame(quadro);
  }
  new IntersectionObserver(([e])=>{visto=e.isIntersecting;if(visto)acordar()}).observe(link.parentElement);
  document.addEventListener("visibilitychange",()=>acordar());acordar();return acordar;
}

/* Palco pequeno, só para ele: uma tela transparente por cima do nome. */
const V=`#version 300 es
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aM;
uniform mat4 uVP,uW,uL;out vec3 vP,vN,vS;out vec4 vC,vM;
void main(){vec4 p=uW*vec4(aP,1.);vP=p.xyz;vN=mat3(uW)*aN;vC=aC;vM=aM;vS=(uL*vec4(p.xyz+vN*.012,1.)).xyz*.5+.5;gl_Position=uVP*p;}`;
const F=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 vP,vN,vS;in vec4 vC,vM;uniform vec3 uO;uniform sampler2DShadow tS;out vec4 o;
const vec3 L=vec3(-.4048,-.5667,.7177);
// Estúdio branco: teto e chão claros, e uma caixa de luz à esquerda que aparece no brilho do plástico.
vec3 volta(vec3 d,float r){
  float k=mix(.10,.45,r),c=smoothstep(.72-k,.72+k,dot(d,normalize(vec3(-.62,-.46,.64)))),e=smoothstep(.80-k,.80+k,dot(d,normalize(vec3(.88,-.30,.36))));
  return mix(vec3(.50,.49,.48),vec3(.98),smoothstep(-.6,.7,d.z))*.72+c*2.3*(1.-r*.7)+e*.9*(1.-r*.7);
}
void main(){
  vec3 n=normalize(vN),v=normalize(uO-vP),cor=pow(vC.rgb,vec3(2.2));if(dot(n,v)<0.)n=-n;
  // Pequeno na tela, o brilho se espalha, para os cachos não chuviscarem.
  vec3 dx=dFdx(vN),dy=dFdy(vN);
  float ru=min(1.,sqrt(max(vM.x*vM.x,.005)+min(.5*(dot(dx,dx)+dot(dy,dy)),.45))),me=vM.y,sh=0.,a=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)*6.28;mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));
  for(int i=0;i<8;i++){float f=float(i)*2.4,q=sqrt((float(i)+.5)/8.)*.0075;sh+=textureLod(tS,vec3(vS.xy+m*vec2(cos(f),sin(f))*q,vS.z-.004),0.);}sh*=.125;
  float nl=max(dot(n,L),0.)*sh,nv=max(dot(n,v),.03);vec3 h=normalize(L+v);
  float r2=ru*ru*ru*ru,nh=max(dot(n,h),0.),q=nh*nh*(r2-1.)+1.;
  vec3 F0=mix(vec3(.045),cor,me),Fr=F0+(max(vec3(1.-ru),F0)-F0)*pow(1.-nv,5.);
  // Sem oclusão calculada: o que olha para baixo e perto do corpo recebe menos luz.
  float ao=mix(.62,1.,smoothstep(-.9,.5,n.z))*mix(.75,1.,sh);
  vec3 c=cor*(1.-me)*(nl*vec3(2.15,2.08,1.98)+mix(vec3(.46,.44,.43),vec3(.80,.81,.84),n.z*.5+.5)*ao)+F0*min(r2/(3.1416*q*q),10.)*nl*.55+volta(reflect(-v,n),ru)*Fr*mix(ao,1.,me);
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);
}`;
const SV=`#version 300 es
layout(location=0) in vec3 aP;uniform mat4 uL,uW;void main(){gl_Position=uL*uW*vec4(aP,1.);}`,SF=`#version 300 es
precision mediump float;void main(){}`;

export async function palco(tela,respiro){
  const gl=tela.getContext("webgl2",{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:"low-power"});if(!gl)return null;
  const prog=(v,f)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);return p};
  const P=prog(V,F),S=prog(SV,SF);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(P)||"boneco");
  const u=n=>gl.getUniformLocation(P,n),U={VP:u("uVP"),W:u("uW"),L:u("uL"),O:u("uO"),S:u("tS")},sW=gl.getUniformLocation(S,"uW"),sL=gl.getUniformLocation(S,"uL");
  const lado=768,t=gl.createTexture(),fb=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,lado,lado);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  // Luz da esquerda, de cima e da frente, em projeção reta.
  const f=[.4048,.5667,-.7177],d=uni(vet(f,[0,0,1])),c=vet(d,f),pt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],alvo=[0,-.05,.55],m=1.12,LM=new Float32Array([d[0]/m,c[0]/m,f[0]/2,0,d[1]/m,c[1]/m,f[1]/2,0,d[2]/m,c[2]/m,f[2]/2,0,-pt(d,alvo)/m,-pt(c,alvo)/m,-pt(f,alvo)/2,1]);
  gl.enable(gl.DEPTH_TEST);
  // Visão: [olho, alvo, abertura]. Quem chama decide o enquadramento.
  return {gl,pecas:await montar(gl,false,respiro),desenhar(lista,VP,olho){
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,lado,lado);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(S);gl.uniformMatrix4fv(sL,false,LM);
    for(const [g,W] of lista){gl.uniformMatrix4fv(sW,false,W);gl.bindVertexArray(g.vao);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_INT,0)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,tela.width,tela.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(P);gl.uniformMatrix4fv(U.VP,false,VP);gl.uniformMatrix4fv(U.L,false,LM);gl.uniform3fv(U.O,olho);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(U.S,0);
    for(const [g,W] of lista){gl.uniformMatrix4fv(U.W,false,W);gl.bindVertexArray(g.vao);gl.drawElements(gl.TRIANGLES,g.n,gl.UNSIGNED_INT,0)}
  }};
}
