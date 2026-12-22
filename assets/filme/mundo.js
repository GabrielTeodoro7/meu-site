// Luz, céu e materiais das cenas em 3D do Modo Pro. WebGL puro, sem biblioteca.
import {compilar,pronto} from "./corredor.js?v=2";
import {ID,camera,sub,uni,vet} from "./malha.js?v=2";

const COMUM=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
uniform vec3 uOlho,uSol,uSolCor,uHor,uZen;uniform vec4 uClima,uVeu;uniform vec2 uR,uLado;uniform float uFrente;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
// Céu do fim da tarde: a mesma função pinta o fundo, a névoa e os reflexos.
vec3 ceu(vec3 d){
  float h=max(d.z,0.),s=max(dot(d,uSol),0.);
  return mix(uHor,uZen,pow(min(h*1.9,1.),.5))+uSolCor*(pow(s,4.)*.05+pow(s,32.)*.13+pow(s,420.)*.55)*exp(-h*1.4);
}
vec3 nevoa(vec3 c,vec3 p){
  vec3 d=p-uOlho;float l=length(d);d/=l;
  float k=1.-exp(-l*uClima.y*exp(-max(min(p.z,uOlho.z),0.)*.045));
  return mix(c,ceu(normalize(vec3(d.xy,max(d.z,0.)*.4+.015))),k);
}
// Véu: a cor do capítulo por cima da cena enquanto há texto para ler.
vec3 veu(vec3 c){float x=gl_FragCoord.x/uR.x;return mix(c,uVeu.rgb,uVeu.a*mix(1.,smoothstep(uLado.y,uLado.y-.34,x),uLado.x));}
vec3 revelar(vec3 c){
  c*=uClima.z;vec2 q=gl_FragCoord.xy/uR-.5;c*=1.-dot(q,q)*.55;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  return veu(c)+(h1(gl_FragCoord.xy)-.5)*.014;
}`;

const VERT=`#version 300 es
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aM;
uniform mat4 uVP,uW;out vec3 vP,vN,vL,vK;out vec4 vC;out vec3 vM;flat out int vT;
void main(){vec4 p=uW*vec4(aP,1.);vT=int(aM.w*255.+.5)>>3;vL=aP;vK=aN;vN=mat3(uW)*aN;vP=p.xyz;vC=aC;vM=aM.xyz;gl_Position=uVP*p;}`;
// Tipos: 0 comum, 1 janela, 2 placa, 3 tela, 4 chão, 5 tijolo, 6 telha, 7 luz, 8 pintura, 9 papel, 10 folha, 11 letreiro.
const FRAG=COMUM+`
in vec3 vP,vN,vL,vK;in vec4 vC;in vec3 vM;flat in int vT;out vec4 o;
uniform vec3 uCeu,uChao;uniform mat4 uLuz;uniform vec4 uFar[2],uMapa,uCorte;uniform float uMistura,uSombra;
uniform vec4 uTinta,uFoco;uniform vec2 uFolha; // cor própria da peça; contraste e luz própria
uniform sampler2D tPlaca,tTela,tTela2,tMapa;uniform sampler2DShadow tSombra;
const vec3 SODIO=vec3(1.,.47,.15);
float faixa(float x,float a,float b){float w=fwidth(x)+.001;return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
vec4 mapa(vec2 p){return texture(tMapa,(p-uMapa.xy)*uMapa.zw);}
float sombra(vec3 p,vec3 n){
  if(uSombra<=0.)return 1.;
  vec4 s=uLuz*vec4(p+n*uSombra,1.);vec3 q=s.xyz*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 1.;
  float a=h1(gl_FragCoord.xy)*6.283,r=uSombra<.05?.0012:.00055,t=0.;mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a));q.z-=.0012;
  for(int i=0;i<4;i++){vec2 e=i==0?vec2(-.9,-.4):i==1?vec2(.9,.4):i==2?vec2(-.35,.9):vec2(.35,-.9);t+=textureLod(tSombra,vec3(q.xy+m*e*r,q.z),0.);}
  return t*.25;
}
void main(){
  if(uCorte.w>.5&&dot(gl_FragCoord.xy/uR,uCorte.xy)>uCorte.z)discard;
  vec3 cor=pow(vC.rgb,vec3(2.2)),n=normalize(vN),v=normalize(uOlho-vP),em=vec3(0);
  float ru=max(vM.x,.05),me=vM.y,ao=1.,molha=0.,longe=length(uOlho-vP),noite=uClima.x,ac=noite*smoothstep(0.,7.,uFrente-vP.y);
  if(!gl_FrontFacing)n=-n;
  vec2 uvw=abs(n.z)>.7?vP.xy:vec2(abs(n.x)>abs(n.y)?vP.y:vP.x,vP.z);
  float suja=ns(uvw*.55)*.6+ns(uvw*2.3)*.4;
  if(vT==3){
    // Tela de verdade: a captura aparece com as cores dela.
    vec2 q=abs(vC.rg-.5)*vec2(1.,2.165)-vec2(.5-.085,1.0825-.085);float r=length(max(q,0.))+min(max(q.x,q.y),0.)-.085;
    if(r>0.)discard;
    vec3 t=mix(texture(tTela,vC.rg).rgb,texture(tTela2,vC.rg).rgb,uMistura);
    o=vec4(veu(t*(.97-.05*noite)+pow(1.-abs(dot(n,v)),4.)*.12),1.);return;
  }
  if(vT==1){
    float q=vM.z,luz=step(q,.64)*smoothstep(q*9.,q*9.+3.,uFrente-vP.y)*smoothstep(.12,.45,noite);
    vec3 quente=mix(vec3(1.,.40,.085),vec3(1.,.60,.24),fract(q*7.31));
    em=quente*luz*(.34+.62*pow(ns(uvw*1.35+q*50.),1.6));cor*=.25;ru=.12;
  }else if(vT==2){
    vec4 t=texture(tPlaca,vC.rg);if(t.a<.5)discard;cor=pow(t.rgb,vec3(2.2));em=cor*vM.z*2.1*mix(step(.5,vM.z)*.7+.10,1.,ac);
  }else if(vT==4){
    vec2 p=vP.xy;float gr=ns(p*7.)*.5+ns(p*19.)*.5,l=ns(p*.35);
    float rua=max(max((1.-smoothstep(3.5,3.62,abs(p.x)))*step(p.y,121.),1.-smoothstep(3.2,3.32,abs(p.y+5.))),max(1.-smoothstep(3.2,3.32,abs(p.y-51.)),1.-smoothstep(3.3,3.42,abs(p.y-121.))));
    // Terra vermelha do Cerrado, com capim ralo.
    vec3 terra=mix(vec3(.21,.075,.030),vec3(.30,.125,.055),l)*(.75+.5*gr);
    terra=mix(terra,vec3(.055,.070,.022)*(.6+.9*gr),smoothstep(.56,.74,ns(p*.21+7.))*.75);
    vec2 c=abs(p-vec2(17.,76.5));float campo=1.-smoothstep(10.4,10.7,max(c.x,c.y));
    terra=mix(terra,vec3(.33,.155,.080)*(.8+.4*gr),campo);
    float cal=max(faixa(max(c.x,c.y),9.7,9.86),max(faixa(abs(length(p-vec2(17.,76.5))-2.4),0.,.07),faixa(c.y,-.07,.07)*step(c.x,9.8)));
    terra=mix(terra,vec3(.55,.50,.44),cal*.55*campo*(.4+.6*ns(p*3.)));
    vec3 asf=vec3(.030,.030,.034)*(.75+.55*gr)+vec3(.020,.011,.006)*l;
    asf*=1.-.22*smoothstep(.485,.5,ns(p*.9+3.))*smoothstep(.515,.5,ns(p*.9+3.));asf*=.8+.35*smoothstep(.9,2.1,abs(abs(p.x)-1.75));
    float gasta=.45+.55*ns(p*2.6);
    asf=mix(asf,vec3(.46,.27,.035),faixa(abs(p.x),.0,.075)*step(fract(p.y/4.2),.55)*step(3.6,abs(p.y+5.))*step(3.6,abs(p.y-51.))*gasta*.8);
    float zebra=step(.5,fract((p.x+3.4)/1.13));
    asf=mix(asf,vec3(.42,.40,.37),zebra*step(abs(p.x),3.4)*max(faixa(p.y,44.4,46.9),faixa(p.y,-1.2,.9))*gasta*.8);
    cor=mix(terra,asf,rua);ru=mix(.95,.62,rua);ao=1.-.62*mapa(p).g;molha=rua*smoothstep(.30,.72,ns(p*.42+11.)*.7+gr*.3);
  }else if(vT==5){
    // Tijolo baiano sem reboco.
    vec2 q=uvw*vec2(3.1,4.6);q.x+=step(1.,mod(q.y,2.))*.5;vec2 f=fract(q),w=fwidth(q)*.8+.001;
    float b=smoothstep(.035-w.x,.035+w.x,f.x)*smoothstep(.965+w.x,.965-w.x,f.x)*smoothstep(.06-w.y,.06+w.y,f.y)*smoothstep(.94+w.y,.94-w.y,f.y);
    float k=1./(1.+max(w.x,w.y)*max(w.x,w.y)*14.);
    cor=mix(vec3(.21,.18,.15),cor*(.70+.6*h1(floor(q))),mix(.82,b,k));
  }else if(vT==6){
    float u=abs(vK.x)>abs(vK.y)?vL.y:vL.x,on=sin(u*vM.z*255.);float k=exp(-fwidth(u*vM.z*255.)*1.3);
    cor*=1.+.34*on*k;cor*=.78+.44*ns(vL.xy*vec2(1.7,3.9));
  }else if(vT==7){
    em=cor*vM.z*(me>.5?ac*2.6:3.2);
  }else if(vT==9){
    // Folha pautada: fibra, pauta, margem e furos. No alto contraste ela apaga.
    float f=ns(vP.xy*38.)*.5+ns(vP.xy*9.)*.5,w=fwidth(vP.y)*.9+.004;
    float pauta=1.-smoothstep(.0,w,abs(fract(vP.y/.65+.5)-.5)*.65),mar=1.-smoothstep(0.,fwidth(vP.x)+.006,abs(vP.x+3.62));
    cor=vec3(.80,.79,.74)*(.93+.12*f);cor=mix(cor,vec3(.36,.52,.72),pauta*.55*step(abs(vK.z-1.),.1));cor=mix(cor,vec3(.72,.18,.12),mar*.7);
    cor=mix(cor,vec3(.0035,.010,.024),uFolha.x);
  }else if(vT==12){
    // Tampo de madeira.
    float t=floor(vP.y/1.9),g=ns(vec2(vP.x*.55+t*7.,vP.y*7.+t*3.)+ns(vP.xy*vec2(.6,1.7))*2.2),j=smoothstep(0.,.03,abs(fract(vP.y/1.9)-.5)*-1.9+.95);
    cor=mix(vec3(.17,.062,.022),vec3(.33,.145,.055),g)*(.8+.3*ns(vP.xy*vec2(3.,40.)))*(.25+.75*j);ru=.42;
  }else if(vT==11){
    // Letreiro com lâmpada própria: já se lê de dia e acende de vez quando o pedido chega.
    em=cor*(.20+1.05*ac)*(.86+.14*smoothstep(0.,1.,fract(vL.z*.9)));
  }else if(vT==10){
    float f=ns(vP.xz*5.+vP.y*3.)*.6+ns(vP.yz*11.)*.4;cor*=.45+1.1*f;n=normalize(n+(vec3(ns(vP.yz*6.),ns(vP.xz*6.),ns(vP.xy*6.))-.5)*1.1);
  }
  if(vT==8){
    // Arcos das rodas recortados na pintura, vãos de porta e capô.
    float a=min(length(vL.yz-vec2(.82,.335)),length(vL.yz-vec2(3.42,.335)));
    if(a<.385&&abs(vL.x)>.5)discard;
    float lad=step(.7,abs(vK.x)),vao=min(abs(vL.y-1.22-(vL.z-.5)*.10),abs(vL.y-2.62+(vL.z-.5)*.06));
    cor*=1.-.85*lad*(1.-smoothstep(.004,.012+fwidth(vL.y),vao))*step(.28,vL.z);
    cor*=1.-.6*lad*(1.-smoothstep(.004,.014,abs(vL.z-.60)))*step(.5,vL.y);
    float tampa=min(abs(vL.y-3.02),abs(vL.y-.50));cor*=1.-.8*step(.7,vK.z)*(1.-smoothstep(.004,.014+fwidth(vL.y),tampa));
    cor*=smoothstep(.385,.41,a)*.5+.5;
  }
  if(uTinta.a>0.){cor=uTinta.rgb*(.94+.10*ns(uvw*9.));em=uTinta.rgb*uFolha.y;}
  else if(vT<8||vT==10||vT==11)cor*=.80+.36*suja;
  if(vT<8&&vT!=4&&vT!=7)ao=mix(.42,1.,smoothstep(0.,1.7,vP.z))*(1.-.35*mapa(vP.xy+n.xy*.5).g*step(vP.z,3.));
  float nl=max(dot(n,uSol),0.),sh=nl>0.?sombra(vP,n):0.,nv=max(dot(n,v),.02);
  vec3 luz=uSolCor*nl*sh+mix(uChao,uCeu,n.z*.5+.5)*ao+uHor*.32*ao*max(dot(n.xy,normalize(uSol.xy)),0.);
  if(vT==10)luz+=uSolCor*.22*pow(max(dot(-v,uSol),0.),3.)*sh;
  // Poste de luz: mancha no chão e na parede de perto, acesa conforme o pedido passa.
  float pst=mapa(vP.xy+n.xy*1.1).r;
  luz+=SODIO*pst*ac*(1.7+(vT==4?3.4:1.1)*max(n.z,0.))*exp(-max(vP.z-5.2,0.)*.55);
  // Farol do carro.
  vec3 fl=vec3(0);
  if(uFar[1].w>0.){vec3 l=uFar[0].xyz-vP;float d=length(l);l/=d;vec3 dd=-l;vec3 e=uFar[1].xyz;float lt=length(cross(dd,e)-vec3(0,0,dot(cross(dd,e),vec3(0,0,1)))*0.);
    float vert=abs(dd.z-e.z),hor=length(dd.xy-e.xy*dot(dd.xy,e.xy)/max(dot(e.xy,e.xy),.001));
    float cone=exp(-hor*hor*7.)*exp(-vert*vert*60.)*step(0.,dot(dd,e));
    fl=vec3(1.,.90,.72)*uFar[1].w*cone/(1.+d*.10+d*d*.022)*(.25+.75*max(dot(n,l),0.));luz+=fl;}
  // Foco de luminária: a cena clareia no assunto e cai para as bordas.
  luz*=1.-uFoco.w*smoothstep(uFoco.z*.35,uFoco.z*1.35,length(vP.xy-uFoco.xy));
  vec3 F0=mix(vec3(.04),cor,me),dif=cor*(1.-me)*.9,r=reflect(-v,n);
  float a2=ru*ru*ru*ru;vec3 hv=normalize(uSol+v);float nh=max(dot(n,hv),0.),q=nh*nh*(a2-1.)+1.;
  vec3 esp=uSolCor*sh*nl*min(a2/(3.1416*q*q),12.)*.22*F0*4.;
  vec3 F=F0+(max(vec3(1.-ru),F0)-F0)*pow(1.-nv,5.);
  vec3 amb=r.z>0.?ceu(r)*.8:mix(uChao,uHor*.35,exp(r.z*4.));
  if(vT==8||vT==1||me>.5||ru<.2){
    // Os postes correm pela lataria.
    if(r.z>.03){vec2 p=vP.xy+r.xy/r.z*(7.-vP.z);float m=mapa(p).r;amb+=SODIO*m*m*m*7.*noite*smoothstep(0.,7.,uFrente-p.y)*exp(-length(p-vP.xy)*.05);}
    if(vT==8)F=max(F,vec3(.055)+.9*pow(1.-nv,5.));
  }else amb*=1.-ru;
  if(molha>0.&&r.z>.01){
    // Asfalto úmido: o céu e os postes escorrem no chão.
    vec3 q3=normalize(r+vec3((ns(vP.xy*9.)-.5)*.10,(ns(vP.xy*vec2(9.,2.))-.5)*.16,0.));vec2 p=vP.xy+q3.xy/max(q3.z,.02)*(7.-vP.z);float m=mapa(p).r;
    float fr=.03+.97*pow(1.-nv,5.);em+=(ceu(q3)*.55+SODIO*m*m*5.*noite*smoothstep(0.,7.,uFrente-p.y)*exp(-length(p-vP.xy)*.035))*fr*molha*.8;}
  vec3 c=dif*luz+esp+amb*F*mix(1.,ao,.6)+em;
  o=vec4(revelar(nevoa(c,vP)),1.);
}`;
const SOMBRA_V=`#version 300 es
layout(location=0) in vec3 aP;uniform mat4 uLuz,uW;void main(){gl_Position=uLuz*uW*vec4(aP,1.);}`,SOMBRA_F=`#version 300 es
precision mediump float;void main(){}`;
const CEU_V=`#version 300 es
out vec2 q;void main(){q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(q,.99999,1.);}`;
const CEU_F=COMUM+`
in vec2 q;out vec4 o;uniform mat3 uBase;uniform vec2 uTan;
void main(){
  vec3 d=normalize(uBase*vec3(q*uTan,1.)),c=ceu(d);
  float s=dot(d,uSol);c+=uSolCor*1.5*smoothstep(.99965,.99975,s);
  // Nuvens baixas riscando o poente, e estrelas depois que escurece.
  float a=atan(d.x,d.y),n=ns(vec2(a*5.,d.z*34.))*.55+ns(vec2(a*13.,d.z*85.))*.3+ns(vec2(a*31.,d.z*180.))*.15;
  float nu=smoothstep(.50,.78,n)*smoothstep(.02,.10,d.z)*smoothstep(.55,.16,d.z);
  c=mix(c,uSolCor*(.10+.35*pow(max(s,0.),3.))+uHor*.35+uZen*.6,nu*.6);
  vec2 e=vec2(a,d.z)*300.;float st=h1(floor(e));c+=vec3(.75,.85,1.)*step(.9975,st)*smoothstep(.42,.0,length(fract(e)-.5))*uClima.x*uClima.x*(.15+.7*fract(st*977.))*smoothstep(.05,.35,d.z);
  o=vec4(revelar(c),1.);
}`;
// Fios e o rastro do pedido: fitas que nunca ficam mais finas que um pixel.
const FITA_V=`#version 300 es
layout(location=0) in vec3 aA;layout(location=1) in vec3 aB;layout(location=2) in vec4 aI;
uniform mat4 uVP;uniform vec2 uR;uniform float uLarg;out float vS,vX,vA;out vec3 vP;
void main(){
  vec4 a=uVP*vec4(aA,1.),b=uVP*vec4(aB,1.);vec4 p=aI.y<.5?a:b;vP=aI.y<.5?aA:aB;
  vec2 d=(b.xy/max(b.w,.01)-a.xy/max(a.w,.01))*uR;d=length(d)>1e-4?normalize(d):vec2(1,0);
  float w=aI.w*uLarg*uR.y*1.6/max(p.w,.1),m=max(w,1.15);vA=w/m;vX=aI.x;vS=aI.z;
  p.xy+=vec2(-d.y,d.x)*aI.x*m/uR*p.w;gl_Position=p;if(a.w<.02||b.w<.02)gl_Position=vec4(0,0,2,1);
}`;
const FITA_F=COMUM+`
in float vS,vX,vA;in vec3 vP;out vec4 o;uniform vec4 uRastro;
void main(){
  if(uRastro.w<.5){vec3 c=nevoa(vec3(.010,.010,.013)+uHor*.02,vP);o=vec4(revelar(c),vA*smoothstep(1.,.5,abs(vX)));return;}
  float k=vS<uRastro.x?exp(-(uRastro.x-vS)*uRastro.y):0.;if(k<.003)discard;
  float f=exp(-vX*vX*5.)*.55+exp(-vX*vX*70.)*1.6;
  o=vec4(mix(vec3(1.,.36,.06),vec3(1.,.86,.62),exp(-vX*vX*40.)*k)*f*k*uRastro.z*(1.-uVeu.a*.8),1.);
}`;
const BRILHO_V=`#version 300 es
layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;uniform mat4 uVP;uniform vec2 uR;uniform vec3 uOlho;uniform float uFrente;out vec2 q;out vec3 vC;
void main(){
  q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float ac=aC.a>.5?smoothstep(0.,7.,uFrente-aP.y):1.;
  vec4 p=uVP*vec4(aP.xyz+normalize(uOlho-aP.xyz)*.35,1.);p.xy+=q*aP.w*1.6*vec2(uR.y/uR.x,1.);vC=aC.rgb*ac;gl_Position=ac<.01?vec4(0,0,2,1):p;
}`;
const BRILHO_F=COMUM+`
in vec2 q;in vec3 vC;out vec4 o;uniform float uForca;
void main(){float r=length(q);if(r>1.)discard;float k=pow(1.-r,2.6)*.55+pow(max(1.-r*5.,0.),2.)*1.1;o=vec4(vC*k*uForca*(1.-uVeu.a*.85),1.);}`;

const luzVP=(sol,centro,meia,fundo)=>{
  // Projeção ortográfica da luz, com a textura alinhada à cena.
  const f=sol.map(v=>-v),d=uni(vet(f,[0,0,1])),u=vet(d,f),pt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],[mx,my]=meia;
  return new Float32Array([d[0]/mx,u[0]/my,f[0]/fundo,0,d[1]/mx,u[1]/my,f[1]/fundo,0,d[2]/mx,u[2]/my,f[2]/fundo,0,-pt(d,centro)/mx,-pt(u,centro)/my,-pt(f,centro)/fundo,1]);
};
export function textura(gl,fonte,{repetir=false,mip=true,formato}={}){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,formato??gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fonte);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repetir?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repetir?gl.REPEAT:gl.CLAMP_TO_EDGE);
  if(mip){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    const an=gl.getExtension("EXT_texture_filter_anisotropic");if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4)}
  else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  return t;
}
export function fitas(gl,linhas){
  const d=[];
  for(const {ps,larg} of linhas){let s=0;for(let i=0;i<ps.length-1;i++){const a=ps[i],b=ps[i+1],l=Math.hypot(...sub(b,a));
    for(const [x,e] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]])d.push(...a,...b,x,e,s+e*l,larg);s+=l}}
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,40,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,40,12);gl.vertexAttribPointer(2,4,gl.FLOAT,false,40,24);
  for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);gl.bindVertexArray(null);return {vao,n:d.length/10};
}
function brilhos(gl,max){
  const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,max*32,gl.DYNAMIC_DRAW);
  gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);
  for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(null);return {vao,buf};
}

export async function criarMundo(gl){
  const progs=[[VERT,FRAG],[SOMBRA_V,SOMBRA_F],[CEU_V,CEU_F],[FITA_V,FITA_F],[BRILHO_V,BRILHO_F]].map(([v,f])=>compilar(gl,v,f));
  const [uc,us,uk,uf,ub]=await Promise.all(progs.map(p=>pronto(gl,p))),[cena,somb,fundo,fita,luz]=progs,vazio=gl.createVertexArray(),br=brilhos(gl,1400);
  const nada=textura(gl,new ImageData(1,1),{mip:false});
  let C=null;
  // Um mapa de sombra por cena parada: desenhado uma vez, usado em todos os quadros.
  // Quando as peças se mexem, o mesmo mapa é redesenhado: passe o anterior em alvo.
  function sombrear(malhas,{sol,centro,meia,fundo:prof,lado=2048,folga=.09},alvo){
    const M=luzVP(uni(sol),centro,meia,prof);let {t,fb}=alvo??{};
    if(!t){t=gl.createTexture();fb=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,lado,lado);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
    gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,lado,lado);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(somb);
    gl.uniformMatrix4fv(us.uLuz,false,M);
    for(const [m,W=ID] of malhas){gl.uniformMatrix4fv(us.uW,false,W);gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0)}
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {t,fb,M,folga};
  }
  const geral=u=>{gl.uniform3fv(u.uOlho,C.olho);gl.uniform3fv(u.uSol,C.solN);gl.uniform3fv(u.uSolCor,C.solCor);gl.uniform3fv(u.uHor,C.hor);gl.uniform3fv(u.uZen,C.zen);
    gl.uniform4f(u.uClima,C.noite,C.nevoa,C.exp,0);gl.uniform4fv(u.uVeu,C.veu);gl.uniform2f(u.uR,C.w,C.h);gl.uniform2fv(u.uLado,C.lado);gl.uniform1f(u.uFrente,C.frente)};
  const tex=(i,t,u)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t??nada);gl.uniform1i(u,i)};
  return {
    sombrear,
    // C: olho, alvo, fov, sol, cores do céu, noite, névoa, véu e o que mais a cena pedir.
    comecar(c,limpar=true){
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;C={noite:0,exp:1,veu:[0,0,0,0],lado:[0,.6],frente:1e4,ceuA:[.2,.2,.3],chao:[.1,.06,.05],desvio:[0,0],corte:[0,0,0,0],...c,w,h,solN:uni(c.sol)};
      C.VP=camera(C.olho,C.alvo,C.fov,w/h,C.desvio,C.perto??.1,C.longe??700);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT|(limpar?gl.COLOR_BUFFER_BIT:0));
      gl.useProgram(cena);geral(uc);gl.uniformMatrix4fv(uc.uVP,false,C.VP);gl.uniform3fv(uc.uCeu,C.ceuA);gl.uniform3fv(uc.uChao,C.chao);gl.uniform4fv(uc.uCorte,C.corte);
      const s=C.sombra;gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,s?.t??null);gl.uniform1i(uc.tSombra,4);gl.uniform1f(uc.uSombra,s?s.folga:0);if(s)gl.uniformMatrix4fv(uc.uLuz,false,s.M);
      tex(0,C.placa,uc.tPlaca);tex(3,C.mapa,uc.tMapa);tex(1,null,uc.tTela);tex(2,null,uc.tTela2);gl.uniform4fv(uc.uMapa,C.mapaArea??[0,0,1,1]);
      gl.uniform4fv(uc.uFar,C.farol??[0,0,0,0,0,1,0,0]);gl.uniform4fv(uc.uFoco,C.foco??[0,0,1,0]);gl.uniform1f(uc.uMistura,0);gl.uniform4f(uc.uTinta,0,0,0,0);gl.uniform2f(uc.uFolha,C.contraste??0,0);
    },
    malha(m,W=ID,telas=null,cor=null,brasa=0){
      if(cor){gl.uniform4f(uc.uTinta,...cor,1);gl.uniform2f(uc.uFolha,C.contraste??0,brasa)}else gl.uniform4f(uc.uTinta,0,0,0,0);
      gl.uniformMatrix4fv(uc.uW,false,W);if(telas){tex(1,telas[0],uc.tTela);tex(2,telas[1]??telas[0],uc.tTela2);gl.uniform1f(uc.uMistura,telas[2]??0)}
      gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0);
    },
    ceu(){
      const f=uni(sub(C.alvo,C.olho)),d=uni(vet(f,[0,0,1])),u=vet(d,f),t=Math.tan(C.fov/2);
      gl.useProgram(fundo);geral(uk);gl.uniformMatrix3fv(uk.uBase,false,[...d,...u,...f]);gl.uniform2f(uk.uTan,t*C.w/C.h,t);gl.bindVertexArray(vazio);gl.drawArrays(gl.TRIANGLES,0,3);
    },
    fios(m,larg=1,rastro=null){
      gl.useProgram(fita);geral(uf);gl.uniformMatrix4fv(uf.uVP,false,C.VP);gl.uniform1f(uf.uLarg,larg);gl.uniform4fv(uf.uRastro,rastro?[rastro[0],rastro[1],rastro[2],1]:[0,0,0,0]);
      gl.enable(gl.BLEND);rastro?gl.blendFunc(gl.ONE,gl.ONE):gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
      gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.n);gl.depthMask(true);gl.disable(gl.BLEND);
    },
    // lista: [x,y,z,tamanho, r,g,b, segue a noite]
    brilhos(lista,forca=1){
      if(!lista.length)return;gl.useProgram(luz);geral(ub);gl.uniformMatrix4fv(ub.uVP,false,C.VP);gl.uniform1f(ub.uForca,forca);
      gl.bindVertexArray(br.vao);gl.bindBuffer(gl.ARRAY_BUFFER,br.buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(lista.flat()));
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,lista.length);gl.depthMask(true);gl.disable(gl.BLEND);
    }
  };
}
