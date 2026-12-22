// Cena do LaunchControl: um freio a disco montado com primitivas na própria página.
// Não há biblioteca 3D nem arquivo de modelo.
import {compilar,pronto} from "./corredor.js?v=2";
import {ID,Malha,camera,gira,mul,pose,uni} from "./malha.js?v=2";
import {roda as rodaDoCarro} from "./carro.js?v=2";

const VERT=`#version 300 es
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aM;
uniform mat4 uVP,uW,uO[3];
out vec3 vP,vN,vL;out vec4 vC;out vec3 vM;flat out int vT;
void main(){
  int k=int(aM.w*255.+.5);mat4 W=uW*uO[k&7];vT=k>>3;
  vec4 p=W*vec4(aP,1.);vL=aP;vN=mat3(W)*aN;vP=p.xyz;vC=aC;vM=aM.xyz;gl_Position=uVP*p;
}`;
// Tipos: 0 peça comum, 1 letreiro, 3 disco.
const FRAG=`#version 300 es
precision highp float;
in vec3 vP,vN,vL;in vec4 vC;in vec3 vM;flat in int vT;out vec4 o;
uniform vec3 uOlho,uCima,uBaixo,uLC[4],uCC[3],uEixo;uniform vec4 uLP[4],uCD[3];
uniform vec2 uAj; // exposição, calor
uniform sampler2D tTexto;
void main(){
  vec3 cor=pow(vC.rgb,vec3(2.2)),n=normalize(vN),v=normalize(uOlho-vP),brilho=vec3(0);
  float ru=max(vM.x,.06),me=vM.y,em=0.,al=1.;
  if(!gl_FrontFacing)n=-n;
  if(vT==1){
    float a=texture(tTexto,vC.rg).r;if(a<.02)discard;
    al=a;cor=vec3(1.,.89,.75);em=.25;
  }
  float r=length(vL.xz);vec3 T=vec3(0);
  if(vT==3){
    float an=atan(vL.z,vL.x);
    if(r>.78){
      // Furos e canais de ventilação do disco.
      float fila=floor((r-.80)/.115),g=6.2832/20.,aa=an+fila*.105;
      vec2 f=vec2((fract(aa/g+.5)-.5)*g*r,r-.80-(fila+.5)*.115);
      if(fila>=0.&&fila<6.&&length(f)<.027)discard;
      cor*=.86+.14*sin(r*420.)*.5+.07;
    }else{
      float g=6.2832/5.;vec2 f=vec2((fract(an/g)-.5)*g*r,r-.50);
      if(length(f)<.062||r<.27)discard;
    }
    T=normalize(cross(n,normalize(vP-uEixo)));
    float q=smoothstep(.76,1.05,r)*(1.-smoothstep(1.38,1.56,r)*.6);
    brilho+=vec3(1.,.13,.015)*uAj.y*q*(.95+.12*sin(an*3.+r*9.));
    brilho+=vec3(1.,.34,.06)*uAj.y*uAj.y*q*q*q*.42;cor*=1.-.45*uAj.y*q;
  }
  vec3 F0=mix(vec3(.04),cor,me),dif=cor*(1.-me),L=vec3(0);
  float nv=max(dot(n,v),.02),a2=ru*ru*ru*ru;
  for(int i=0;i<4;i++){
    vec3 l=uLP[i].xyz-vP;float d=length(l);l/=d;
    float at=1./(1.+d*d*uLP[i].w),nl=max(dot(n,l),0.);
    vec3 h=normalize(l+v);float nh=max(dot(n,h),0.),q=nh*nh*(a2-1.)+1.;
    float sp=a2/(3.1416*q*q)*.25/max(mix(nl,1.,ru)*mix(nv,1.,ru),.08);
    if(vT==3){float th=dot(T,h);sp=mix(sp,.9*pow(max(1.-th*th,0.),40.),.75);}
    L+=(dif*.318+(F0+(1.-F0)*pow(1.-max(dot(v,h),0.),5.))*min(sp,6.))*nl*at*uLC[i]*(vT==3&&(i==1||i==3)?.22:1.);
  }
  vec3 R=reflect(-v,n);float w=.06+ru*.6;
  vec3 amb=mix(uBaixo,uCima,smoothstep(-w,w,R.z)),ad=mix(uBaixo,uCima,.5+.5*n.z);
  for(int i=0;i<3;i++){
    float k=dot(R,uCD[i].xyz);
    if(vT==3){float t2=dot(uCD[i].xyz,T);k=1.-t2*t2*1.3-.2*(1.-max(dot(R,uCD[i].xyz),0.));}
    amb+=uCC[i]*(vT==3&&i==1?.22:1.)*smoothstep(uCD[i].w-w*.7,uCD[i].w+w*.45,k);
  }
  vec3 F=F0+(max(vec3(1.-ru),F0)-F0)*pow(1.-nv,5.);
  vec3 c=L+dif*ad+amb*F+cor*em+brilho;
  c*=uAj.x;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),al);
}`;

const LETRA="LAUNCHCONTROL";
function etiqueta(){
  const c=document.createElement("canvas");c.width=1024;c.height=128;const x=c.getContext("2d");
  x.fillRect(0,0,1024,128);x.fillStyle="#fff";x.textAlign="center";x.textBaseline="middle";x.font="100px Anton";
  const w=x.measureText(LETRA).width+24;x.setTransform(1024/w,0,0,1,512,68);x.fillText(LETRA,0,0);
  return [c,w/128];
}

export async function criarFreio(gl){
  const prog=compilar(gl,VERT,FRAG),tex=gl.createTexture(),[placa,prop]=etiqueta();
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,placa);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const u=await pronto(gl,prog),REPOUSO=new Float32Array([...ID,...ID,...ID]);
  function comecar(P){
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    gl.viewport(0,0,w,h);gl.clearColor(...P.fundo,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(u.tTexto,0);
    gl.uniformMatrix4fv(u.uVP,false,camera(P.olho,P.alvo,P.fov,w/h,P.desvio));
    gl.uniform3fv(u.uOlho,P.olho);gl.uniform3fv(u.uCima,P.cima);gl.uniform3fv(u.uBaixo,P.baixo);gl.uniform3fv(u.uEixo,P.eixo);gl.uniform2fv(u.uAj,P.ajuste);
    gl.uniform4fv(u.uLP,P.luzes.flatMap(l=>l.slice(0,4)));gl.uniform3fv(u.uLC,P.luzes.flatMap(l=>l.slice(4)));
    gl.uniform4fv(u.uCD,P.caixas.flatMap(l=>[...uni(l.slice(0,3)),l[3]]));gl.uniform3fv(u.uCC,P.caixas.flatMap(l=>l.slice(4)));
  }
  function peca(m,W,ossos=REPOUSO){gl.uniformMatrix4fv(u.uW,false,W);gl.uniformMatrix4fv(u.uO,false,ossos);gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0)}

  const aco=["aab2ba",.34,1,0],ferro=["5d646c",.55,.9,0],escuro=["15181c",.7,.3,0],laranja=["f2601a",.30,.05,0],atrito=["2b2724",.95,0,0],nova=["8a8f96",.5,.7,0],preto=["0c0e11",.45,.4,0];
  const disco=new Malha(),cubo=new Malha(),porcas=new Malha(),pinca=new Malha(),past=new Malha(),letra=new Malha();
  disco.torno([[.74,-.11],[1.5,-.11]],aco,0,120,3);disco.torno([[1.5,.11],[.74,.11]],aco,0,120,3);
  disco.torno([[1.5,-.11],[1.5,-.045]],ferro,0,96);disco.torno([[1.5,.045],[1.5,.11]],ferro,0,96);
  disco.torno([[1.5,-.045],[.78,-.045]],escuro,0,64);disco.torno([[.78,.045],[1.5,.045]],escuro,0,64);
  for(let i=0;i<44;i++){const a=i/44*Math.PI*2;disco.caixa([Math.cos(a)*1.12,0,Math.sin(a)*1.12],[.66,.09,.028],[0,-a-.22,0],ferro,0)}
  disco.torno([[.27,-.40],[.66,-.40]],aco,0,72,3);disco.torno([[.66,-.40],[.72,-.36],[.75,-.11]],["7d858d",.38,1,0],0,72);disco.torno([[.27,-.32],[.27,-.40]],ferro,0,40);
  cubo.torno([[0,-.30],[.24,-.30],[.255,-.27],[.255,-.02],[.62,-.02],[.66,.02],[.66,.14],[.5,.2],[.5,.62],[.36,.7],[0,.7]],ferro,0,56);
  cubo.torno([[0,-.335],[.13,-.335],[.17,-.30]],aco,0,32);
  for(let i=0;i<5;i++){const a=(i+.5)/5*Math.PI*2,x=Math.cos(a)*.5,z=Math.sin(a)*.5;
    cubo.tubo([[x,0,z],[x,-.62,z]],[.045,.045],aco,0,12);
    porcas.tubo([[x,-.42,z],[x,-.45,z],[x,-.58,z],[x,-.60,z]],[.10,.085,.085,.06],["d5dadf",.22,1,0],0,6);
    porcas.tubo([[x,-.405,z],[x,-.425,z]],[.115,.115],aco,0,20)}
  const g=Math.PI/180;
  for(const s of [-1,1]){
    const [a,b]=s<0?[-.62,-.20]:[.20,.62];
    pinca.setor(1.0,1.80,-40*g,40*g,a,b,.07,laranja,0,30);
    for(const [an,r,q] of [[-22,1.33,.21],[0,1.33,.23],[22,1.33,.21]]){const x=Math.cos(an*g)*r,z=Math.sin(an*g)*r;
      if(s<0){pinca.tubo([[x,a+.03,z],[x,a-.05,z],[x,a-.075,z]],[q,q,q*.86],laranja,0,28);pinca.tubo([[x,a-.07,z],[x,a-.085,z]],[q*.62,q*.58],preto,0,24)}}
    for(const an of [-34,34]){const x=Math.cos(an*g)*1.68,z=Math.sin(an*g)*1.68;pinca.tubo([[x,s*.62,z],[x,s*.70,z]],[.075,.07],aco,0,6)}
  }
  for(const an of [-33,-11,11,33])pinca.setor(1.58,1.80,(an-4.5)*g,(an+4.5)*g,-.24,.24,.03,laranja,0,6);
  // Pastilhas gastas (osso 1) e novas (osso 2) usam o mesmo suporte.
  for(const s of [-1,1])for(const [osso,esp,m] of [[1,.035,atrito],[2,.10,["6b5748",.9,0,0]]]){
    const y=s*.125;past.setor(1.02,1.47,-29*g,29*g,Math.min(y,y+s*esp),Math.max(y,y+s*esp),.012,m,osso,20);
    const k=y+s*esp;past.setor(1.0,1.5,-31*g,31*g,Math.min(k,k+s*.045),Math.max(k,k+s*.045),.012,nova,osso,20);
  }
  letra.letra([1.655,-.628,0],.118*1.25*prop,.118*1.25,[0,Math.PI/2,0],nova);
  const M=[disco,cubo,porcas,pinca,past,letra].map(m=>m.gpu(gl)),pneu=rodaDoCarro().gpu(gl);
  // solta 0..1 (a roda do carro sai da frente), abre 0..1, giro em radianos, calor 0..1, troca 0..1 (pastilha gasta para nova), entra 0..1
  return function({solta=1,abre=0,giro=0,calor=0,troca=0,entra=1,tela=1.6,ponteiro=[0,0],lado=0,alto=0,longe=1,farol=0}={}){
    const yaw=.62-.10*ponteiro[0]-.30*abre,pit=.16+.06*ponteiro[1];
    const B=pose([0,0,0],[pit,0,yaw]),d=9.2*longe;
    const k=x=>x*abre;
    comecar({olho:[0,-d,0],alvo:[0,0,0],fov:.50,desvio:[lado,alto],fundo:[.027,.031,.038],ajuste:[1.05*entra,calor],
      cima:[.020,.026,.036],baixo:[.006,.005,.005],eixo:gira(B,[0,k(.35),0]),
      luzes:[[-4.5+9*farol,-6,3.4,.02,6.4,6.6,6.9],[5,-3,-1.5,.03,4.2,1.5,.35],[2.5,5,4,.03,3.2,5,7.5],[-5,2.5,-2.5,.03,6.5,2.1,.45]],
      caixas:[[-.75+1.3*farol,-.45,.55,.86,.60-.12*calor,.65-.30*calor,.72-.45*calor],[.9,-.1,.28,.90,1.15,.42,.10],[.1,.5,.85,.88,.22,.36,.58]]});
    const mv=(y,x=0,z=0,ry=0)=>mul(B,pose([x,y,z],[0,ry,0]));
    peca(M[1],mv(k(2.1),0,0,giro));peca(M[0],mv(k(.35),0,0,giro));peca(M[2],mv(k(-1.25),0,0,giro+k(1.4)));
    const pin=mv(k(-2.0),k(.55));peca(M[3],pin);
    const sai=troca*2.6,ent=1-troca,o=[ID,pose([k(.10)+sai*.9,-k(.85)-sai*.25,-sai*1.6],[0,sai*.5,0],troca>.985?0:1),pose([k(.10)-ent*2.4,-k(.85)-ent*.6,ent*2.6],[0,-ent*.7,0],troca<.015?0:1)];
    peca(M[4],B,new Float32Array(o.flatMap(m=>[...m])));
    if(solta<.999)peca(pneu,mul(B,mul(pose([solta*solta*3.4,-.42-solta*3.2-solta*solta*3.4,solta*solta*1.2],[solta*.5,giro+k(1.4),solta*solta*1.1]),pose([0,0,0],[0,0,Math.PI/2],7.6))));
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    peca(M[5],pin);
    gl.depthMask(true);gl.disable(gl.BLEND);
  };
}
