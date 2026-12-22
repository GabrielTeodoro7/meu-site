// Cena da abertura: um corredor de telas, duas portas e, atrás delas, um estúdio branco com
// o retrato real. Tudo em um único shader, sem biblioteca, vídeo nem modelo externo. O mesmo
// cenário abre e encerra o Modo Pro. O corredor sozinho abre o Creator.
const VERT=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;

const FRAG=`#version 300 es
precision highp float;
uniform vec2 R,uDoor;
uniform vec3 uCam,uWarm;
uniform vec4 uLens,uHall,uSun,uMan,uName[2],uTurn[2];
uniform vec3 uTinta[2];
uniform float uSunE,uLuz,uTime,uExp,uVao;
const vec3 BRASA=vec3(1.,.34,.07),BRANCO=vec3(.975,.973,.969);
uniform sampler2D tMan,tRel,tWall,tText;
out vec4 o;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float spill(vec3 h){return uDoor.y*uDoor.x*exp(h.z*.34)*.75;}

// Paredes: telas acesas em onda, conforme a luz avança no corredor.
vec3 wall(vec3 h,vec3 d,float s,float t,float blur){
  float k=floor(h.z/3.1),u=fract(h.z/3.1);if(s>0.)u=1.-u;
  float mid=(uHall.y+uHall.z)*.5,span=(uHall.z-uHall.y)*.25,row=h.y>mid?1.:0.;
  float v=(h.y-(mid+(row-.5)*2.*span))/span*.5+.5;
  float rnd=h1(vec2(k,row+s*3.7)*1.7+3.1),n=floor(rnd*8.);
  float lit=smoothstep(0.,1.4,uHall.w-k*3.1-rnd*3.);
  lit*=1.-.5*step(.35,lit)*step(lit,.62);
  vec2 q=(vec2(u,v)-.5)/vec2(.445,.435);
  float e=.012+blur*.02,in_=smoothstep(e,-e,max(abs(q.x),abs(q.y))-1.);
  vec2 tile=vec2(mod(n,4.),floor(n/4.));
  float lod=clamp(log2(t*420./(uLens.z*R.y*max(abs(d.x),.06)))+blur,0.,6.);
  vec3 img=pow(textureLod(tWall,(tile+clamp(q*vec2(.5,-.5)+.5,.012,.988))/vec2(4.,2.),lod).rgb,vec3(2.2));
  vec3 av=pow(textureLod(tWall,(tile+.5)/vec2(4.,2.),7.).rgb,vec3(2.2));
  vec3 c=vec3(.010,.012,.016)+av*exp(-6.*max(max(abs(q.x)-1.,abs(q.y)-1.),0.))*.05*lit;
  c=mix(c,img*1.2*lit+vec3(.0025,.003,.004),in_);
  return c+uWarm*spill(h)*(.09+.05*in_);
}
vec3 roof(vec3 h,float blur){
  float k=floor(h.z/3.1),u=fract(h.z/3.1),lit=smoothstep(0.,1.2,uHall.w-k*3.1);
  float w=.045+blur*.03,x=abs(abs(h.x)-uHall.x*.46);
  float line=smoothstep(w,w*.35,x)*smoothstep(.03,.06,u)*smoothstep(.97,.94,u);
  return vec3(.006,.007,.009)+vec3(1.,.80,.58)*exp(-x*5.)*.03*lit+vec3(1.,.82,.62)*line*lit*2.6+uWarm*spill(h)*.12;
}
// Logo GT em duas peças: o G preso na folha esquerda, o T na direita. Fechadas, elas se encaixam.
float peca(vec3 h,float s,float blur){
  float L=min(uHall.x*1.36,(uHall.z-uHall.y)*.66);vec2 l=vec2(h.x-s*uDoor.x,h.y-(uHall.y+uHall.z)*.5)/L+.5;
  if(l.x<0.||l.x>1.||l.y<0.||l.y>1.)return 0.;
  return textureLod(tText,vec2((l.x+(s>0.?1.:0.))*.25,(1.-l.y)*.3333),clamp(blur*1.6,0.,5.)).r;
}
float emblema(vec3 h,float blur){return max(peca(h,-1.,blur),peca(h,1.,blur));}
vec3 door(vec3 h,float blur){
  float s=sign(h.x),x=abs(h.x)-uDoor.x,W=uHall.x,mid=(uHall.y+uHall.z)*.5,hh=(uHall.z-uHall.y)*.5;
  vec3 c=vec3(.012,.014,.018)*(.75+.25*sin(h.y*30.));
  c+=uDoor.y*(BRASA*emblema(h,blur)*(1.0+1.5*exp(-abs(h.y-mid-hh*.1)*.9))+uWarm*.05*exp(-1.6*length(vec2(max(x,0.),h.y-mid))));
  c+=uWarm*uDoor.y*2.4*exp(-max(x,0.)*70.);
  return c+uWarm*uDoor.y*.10*exp(-max(x,0.)*3.);
}
// Desfaz a curva de exposição: a foto e o branco terminam na tela com a cor que têm.
vec3 foto(vec3 y){vec3 b=.59*y-.03,a=2.43*y-2.51;return (-b-sqrt(max(b*b-4.*a*.14*y,0.)))/(2.*a)/uExp;}
// Retrato: a foto real no branco em que foi tirada. uLuz é a exposição, de estourada a normal.
// O relevo dá a paralaxe e impede que as letras de trás apareçam por cima da figura.
vec3 retrato(vec3 p,vec3 d,float blur,vec3 c){
  float t=(uMan.z-p.z)/d.z,H=uMan.w,W=H*1.0940;if(t<.05||uLuz<.004||H<=0.)return c;
  vec3 h=p+d*t;vec2 uv=vec2((h.x-uMan.x)/W+.5,1.-(h.y-uMan.y)/H);
  if(uv.y<0.)return c;
  vec3 pano=pow(textureLod(tMan,vec2(.5,.88),5.).rgb,vec3(2.2*uLuz));
  // A foto corta os braços nas laterais. Fora dela o contorno segue na mesma inclinação.
  float fora=max(-uv.x,uv.x-1.),px=t*3./(uLens.z*R.y*W);
  if(fora>0.)return mix(c,pano,smoothstep(-px,px,(uv.x<0.?(uv.y-.913)*.53:(uv.y-.935)*.41)-fora));
  uv.y=min(uv.y,.994);
  vec2 k=(uCam.xy-vec2(uMan.x,uMan.y+H*.66))/max(uMan.z-uCam.z,1.)*vec2(.15,-.15);
  vec2 q=uv+k*(max(textureLod(tRel,uv,1.).b,.5)-.70);q=uv+k*(max(textureLod(tRel,q,1.).b,.5)-.70);
  vec3 n=pow(textureLod(tMan,q,clamp(log2(t*2574./(uLens.z*R.y*H))+blur,0.,6.)).rgb,vec3(2.2*uLuz));
  float b=textureLod(tRel,q,0.).b,m=smoothstep(.04,.13,b);
  n=mix(n,pano,m*smoothstep(.86,.985,uv.y));
  // Entre os cachos, o branco da foto deixa ver o que passa atrás.
  vec3 fio=m*(1.-smoothstep(.36,.46,uv.y))*(1.-smoothstep(.40,.62,b))*clamp((n-.10)/.9,0.,1.);
  return n*mix(c,BRANCO,m)-fio*(BRANCO-c);
}
// Nome: letras com espessura, presas por uma dobradiça junto à figura.
vec4 word(int i,vec3 p,vec3 d,float blur){
  vec4 w=uName[i],T=uTurn[i];if(T.y<.004)return vec4(0);
  float c=cos(T.x),s=sin(T.x),m=i==0?-1.:1.;vec3 u=vec3(m*c,0,s),n=vec3(m*s,0,-c);
  float dn=dot(d,n),hgt=w.w*.3333;vec4 acc=vec4(0);
  for(int j=0;j<7;j++){
    vec3 b=w.xyz-n*float(j)*w.w*.0065;float t=dot(b-p,n)/dn;if(t<.02)continue;
    vec3 h=p+d*t-b;vec2 q=vec2(dot(h,u)/w.w,h.y/hgt+.5);
    if(q.x<-.06||q.x>1.06||q.y<-.1||q.y>1.1)break;
    if(q.x<.002||q.x>.998||q.y<.01||q.y>.99)continue;
    float lod=clamp(log2(t*4096./(uLens.z*R.y*w.w*max(abs(c),.2)))+blur,0.,7.);
    float a=textureLod(tText,vec2(i==0?1.-q.x:q.x,(float(i)+2.-q.y)*.3333),lod).r,e=.10+.12*min(lod,3.);
    a=smoothstep(.5-e,.5+e,a)*T.y;if(a<.004)continue;
    vec3 col=uTinta[i]*(.60+.40*abs(c))*(j==0?.90+.10*q.y:.40-.03*float(j));
    acc+=(1.-acc.a)*a*vec4(col,1.);if(acc.a>.985)break;
  }
  return acc;
}
// Sombra solta de cada palavra no fundo do estúdio.
float sombra(int i,vec3 p,vec3 d){
  vec4 w=uName[i],T=uTurn[i];if(T.y<.01)return 0.;
  vec2 h=(p+d*((w.z+1.3-p.z)/d.z)).xy-w.xy-vec2(.05,-.13);
  vec2 q=vec2(h.x*(i==0?-1.:1.)/(w.w*max(cos(T.x),.15)),h.y/(w.w*.3333)+.5);
  float f=smoothstep(-.10,.10,q.x)*smoothstep(1.10,.90,q.x)*smoothstep(-.10,.35,q.y)*smoothstep(1.10,.65,q.y);
  return f<=0.?0.:f*T.y*textureLod(tText,vec2(i==0?1.-q.x:q.x,(float(i)+2.-q.y)*.3333),6.7).r;
}
vec3 poe(vec3 c,vec4 a){return a.rgb+c*(1.-a.a);}
// Estúdio: fundo infinito branco, sem linha de horizonte. As cores aqui já são as da tela.
vec3 estudio(vec3 p,vec3 d,float blur){
  vec2 q=p.xy+d.xy*((uSun.z-p.z)/d.z)-uSun.xy;
  vec3 c=mix(BRANCO,vec3(.80,.81,.83),smoothstep(uSun.w,uSun.w*5.,length(q*vec2(.55,1.))));
  c*=1.-.30*max(sombra(0,p,d),sombra(1,p,d));
  vec4 A=word(0,p,d,blur),B=word(1,p,d,blur);
  if(uTurn[0].w<=.5)c=poe(c,A);if(uTurn[1].w<=.5)c=poe(c,B);
  c=retrato(p,d,blur,c);
  if(uTurn[0].w>.5)c=poe(c,A);if(uTurn[1].w>.5)c=poe(c,B);
  return foto(c)*uSunE;
}
vec3 fog(vec3 c,float t){return mix(vec3(.0016,.0024,.0042),c,exp(-t*.038));}
vec3 look(vec3 p,vec3 d,float blur){
  float leaf=0.;vec3 shut=vec3(0);
  if(p.z<0.){
    float t0=-p.z/d.z,s=d.x<0.?-1.:1.;
    float tx=(s*uHall.x-p.x)/(abs(d.x)<1e-4?1e-4*s:d.x),ty=d.y>0.?(uHall.z-p.y)/d.y:1e9,t=min(tx,ty);
    if(t<t0){vec3 h=p+d*t;return fog(tx<ty?wall(h,d,s,t,blur):roof(h,blur),t);}
    vec3 h=p+d*t0;float px=t0*1.6/(uLens.z*R.y);
    leaf=smoothstep(-px,px,abs(h.x)-uDoor.x);
    if(leaf<1.&&abs(h.x)<uHall.x){
      // A parte do emblema que passa da folha aparece na frente do vão.
      float e=emblema(h,blur);if(e>0.)leaf=max(leaf,e);
    }
    if(leaf>0.)shut=fog(door(h,blur),t0*.5);
    if(leaf>=1.)return shut;
  }
  return mix(estudio(p,d,blur),shut,leaf);
}
// Piso molhado do corredor. Depois das portas não há piso: o branco sobe sem emenda.
vec3 ground(vec3 p,vec3 d,float t){
  vec3 h=p+d*t;float near=exp(-t*.13);
  float a=ns(h.xz*vec2(2.1,.7)),b=(ns(h.xz*vec2(13.,4.)+9.)-.5)*near;
  float wet=mix(.35,1.,smoothstep(.25,.75,mix(.6,a,near)));
  vec3 r=normalize(vec3(d.x+b*.018,-d.y*(1.+b*.10)+.0015,d.z)),c=look(h+vec3(0,.002,0),r,1.6+2.2*(1.-wet));
  c*=(.10+.90*pow(1.-clamp(-d.y,0.,1.),4.))*wet;
  c*=.80*(1.-.5*near*smoothstep(.985,1.,abs(fract(h.z/1.55)*2.-1.)));
  return c+uWarm*spill(h)*(.05+b*.04)*exp(-abs(h.x)*.6)+vec3(.0016,.002,.003);
}
void main(){
  vec2 q=(gl_FragCoord.xy*2.-R)/R.y;
  float cr=cos(uLens.w),sr=sin(uLens.w);q=mat2(cr,-sr,sr,cr)*q;
  vec3 d=normalize(vec3(q,uLens.z)),p=uCam,c;
  float cp=cos(uLens.y),sp=sin(uLens.y),cy=cos(uLens.x),sy=sin(uLens.x);
  d.yz=mat2(cp,-sp,sp,cp)*d.yz;d.xz=mat2(cy,-sy,sy,cy)*d.xz;
  float tf=d.y<-1e-4?(uHall.y-p.y)/d.y:1e9,tw=1e9;
  bool hall=p.z<0.,shut=false;
  if(hall){
    float s=d.x<0.?-1.:1.,t0=-p.z/d.z;tw=(s*uHall.x-p.x)/(abs(d.x)<1e-4?1e-4*s:d.x);
    if(min(tw,tf)>t0){tw=1e9;shut=abs(p.x+d.x*t0)>uDoor.x;}
  }
  c=!shut&&tf<tw&&hall&&p.z+d.z*tf<0.?fog(ground(p,d,tf),tf):look(p,d,0.);
  if(hall){
    // Bruma só no vão das portas. Some quando a câmera o atravessa.
    float t0=-p.z/d.z;vec2 h=p.xy+d.xy*t0;
    float dx=max(abs(h.x)-uDoor.x,0.),dy=max(abs(h.y-(uHall.y+uHall.z)*.5)-(uHall.z-uHall.y)*.5,0.);
    c+=uWarm*uDoor.y*(.006+.075*smoothstep(0.,uHall.x,uDoor.x))*exp(-length(vec2(dx,dy))*1.15)*exp(-t0*.045)*(1.-exp(-t0*.22));
  }
  c*=uExp;vec2 v=gl_FragCoord.xy/R-.5;c*=1.-dot(v,v)*.62;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  c+=(h1(gl_FragCoord.xy+fract(uTime)*61.)-.5)*.022;
  // Com uVao, o que está além das portas fica transparente e mostra a página.
  float a=1.;
  if(uVao>0.){
    a=0.;
    if(hall){float t0=-p.z/d.z;vec2 h=p.xy+d.xy*t0;float px=t0*1.6/(uLens.z*R.y);
      a=smoothstep(-px,px,max(abs(h.x)-uDoor.x,max(uHall.y-h.y,h.y-uHall.z)));if(abs(h.x)<uHall.x)a=max(a,emblema(vec3(h,0.),0.));}
  }
  o=vec4(c*a,a);
}`;

const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const suave=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const chega=t=>1-(1-clamp(t))**4, vaivem=t=>{t=clamp(t);return t<.5?4*t*t*t:1-(-2*t+2)**3/2};

// Trechos literais dos repositórios públicos. São eles que iluminam o corredor.
const CODIGO=[
`FHeistDifficulty UHeistRules::ForCrew(
  int32 Humans, int32 RequestedBots) {
 Humans = FMath::Clamp(Humans, 1, 4);
 FHeistDifficulty Rules;
 const float EffectiveCrew =
   Humans + 0.65f * Rules.BotSlots;
 Rules.LootTarget = FMath::RoundToInt(
   4.f + 3.f * EffectiveCrew);
 Rules.ThreatMultiplier =
   0.65f + 0.15f * EffectiveCrew;
 return Rules;
}`,
`const statuses={
  new:'Novo pedido',
  accepted:'Aceito',
  preparing:'Em preparo',
  ready:'Pronto',
  assigned:'Entregador a caminho',
  picked:'Saiu para entrega',
  delivered:'Entregue'
};
const actionLabel={
  new:'Aceitar pedido',
  accepted:'Iniciar preparo',
  preparing:'Marcar como pronto'
};`,
`root.classList.toggle('high-contrast',
  settings.highContrast);
root.classList.toggle('focus-mode',
  settings.focusMode);
root.classList.toggle('dyslexic-font',
  settings.dyslexicFont);

root.style.setProperty(
  '--font-size-multiplier',
  settings.fontSizeMultiplier.toString());`,
`const statuses = {
  AGUARDANDO: "Aguardando",
  EM_ANALISE: "Em análise",
  AGUARDANDO_APROVACAO:
    "Aguardando aprovação",
  APROVADO: "Aprovado",
  RECUSADO: "Recusado",
  EM_EXECUCAO: "Em execução",
  CONCLUIDO: "Concluído"
};`];

export const LOGO={G:"M413 0H103L0 103v90l206 223v-93L60 168v-41l65-66h228z",T:"M413 155H106l58 60h74v237l60-62V215h59z"};
function letras(){
  const c=document.createElement("canvas");c.width=c.height=2048;
  const x=c.getContext("2d"),H=2048/3;
  x.fillRect(0,0,2048,2048);x.fillStyle="#fff";x.textAlign="center";
  const poe=(s,cx,linha,max)=>{
    x.font="700px Anton";let m=x.measureText(s);
    x.font=700*Math.min(max/m.width,(H-40)/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent))+"px Anton";
    m=x.measureText(s);
    x.fillText(s,cx,linha*H+H/2+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
  };
  // O logo GT, uma peça por célula e as duas no mesmo quadro.
  [LOGO.G,LOGO.T].forEach((d,i)=>{x.save();x.translate(i*512+256,H/2);x.scale(512/500,H/500);x.translate(-206.5,-226);x.fill(new Path2D(d));x.restore()});
  poe("GABRIEL",1024,1,2000);poe("TEODORO",1024,2,2000);
  return c;
}
function parede(telas){
  const c=document.createElement("canvas");c.width=2048;c.height=640;
  const x=c.getContext("2d");x.textBaseline="top";x.font="600 17px ui-monospace,Menlo,Consolas,monospace";
  for(let i=0;i<8;i++){
    const X=i%4*512,Y=(i>>2)*320;x.fillStyle="#0b1420";x.fillRect(X,Y,512,320);
    if(i<4&&telas){const w=telas.width/2,h=telas.height/2;x.drawImage(telas,i%2*w,(i>>1)*h,w,h,X,Y,512,320);continue}
    CODIGO[i%4].split("\n").forEach((l,j)=>{
      x.fillStyle=/\b(const|return|int32|float|FHeistDifficulty)\b/.test(l)?"#ff9a5a":"#dbe7ef";
      x.fillText(l,X+22,Y+18+j*21);
    });
  }
  return c;
}

export function compilar(gl,vert,frag){
  const p=gl.createProgram();
  for(const [tipo,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
    const s=gl.createShader(tipo);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(p,s);
  }
  gl.linkProgram(p);
  return p;
}
// Espera a compilação sem travar a página quando o navegador oferece a extensão.
export async function pronto(gl,p){
  const ext=gl.getExtension("KHR_parallel_shader_compile");
  if(ext)while(!gl.isContextLost()&&!gl.getProgramParameter(p,ext.COMPLETION_STATUS_KHR))await new Promise(r=>setTimeout(r,16));
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
    const log=gl.getAttachedShaders(p)?.map(s=>gl.getShaderInfoLog(s)).join("\n");
    throw Error(gl.getProgramInfoLog(p)||log||"Shader");
  }
  const u={};
  for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){
    const nome=gl.getActiveUniform(p,i).name.replace("[0]","");u[nome]=gl.getUniformLocation(p,nome);
  }
  return u;
}

export async function criarCorredor(gl,{homem,relevo,telas}){
  const prog=compilar(gl,VERT,FRAG);
  const aniso=gl.getExtension("EXT_texture_filter_anisotropic");
  // Uma imagem por vez, para a página responder entre elas.
  const texs=[];for(const [i,fazer] of [()=>homem,()=>relevo,()=>parede(telas),letras].entries()){
    await new Promise(r=>setTimeout(r));
    const src=fazer(),t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    if(i===3)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,src);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);
    texs.push(t);
  }
  const u=await pronto(gl,prog), vazio=gl.createVertexArray();
  return function desenhar(P,tempo,vao=0){
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(prog);gl.bindVertexArray(vazio);
    texs.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)});
    gl.uniform1i(u.tMan,0);gl.uniform1i(u.tRel,1);gl.uniform1i(u.tWall,2);gl.uniform1i(u.tText,3);
    gl.uniform2f(u.R,w,h);gl.uniform2fv(u.uDoor,P.porta);
    gl.uniform3fv(u.uCam,P.cam);gl.uniform3fv(u.uTinta,P.tinta);gl.uniform1f(u.uLuz,P.exposicao);gl.uniform3fv(u.uWarm,P.luz);
    gl.uniform4fv(u.uLens,P.lente);gl.uniform4fv(u.uHall,P.corredor);gl.uniform4fv(u.uSun,P.fundo);
    gl.uniform4fv(u.uMan,P.homem);gl.uniform4fv(u.uName,P.nome);gl.uniform4fv(u.uTurn,P.giro);
    gl.uniform1f(u.uSunE,P.brilho);gl.uniform1f(u.uTime,tempo);gl.uniform1f(u.uExp,P.exp);gl.uniform1f(u.uVao,vao);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

// Decupagem. T vai de 0 (corredor apagado) a 1 (retrato e nome). S é a rolagem do nome até o
// perfil, Q a descida pelo perfil. lado 0 mantém a figura no centro. longe afasta a câmera em telas baixas. recuo sobe a cena para caber o texto no celular, desce o Gabriel para trás do
// cabelo e, acima de 1, afasta a câmera.
const GRAFITE=[.018,.021,.027],LARANJA=[.66,.072,.009];
export function plano({T=1,S=0,Q=0,tela=1.6,ponteiro=[0,0],tempo=0,recuo=0,longe=0,lado=1}={}){
  // Duas composições, sem meio-termo: nome ao lado da figura ou empilhado com ela.
  const v=tela>1?0:1;
  const W=lerp(2.25,1.55,v),F=lerp(-1.5,-1.25,v),C=lerp(1.75,2.6,v);
  const foco=lerp(2.15,1.72,v),fim=lerp(1.48,1.15,v),s=vaivem(S);
  const avanco=vaivem(T/.90)*.74+suave(0,.92,T)*.26;
  const abre=vaivem((T-.32)/.34),luz=suave(.62,.92,T),nome=chega((T-.60)/.40),ve=suave(.585,.64,T);
  const clarao=1+1.1*Math.exp(-(((T-.60)/.09)**2));
  const H=lerp(3.25,2.95,v),base=lerp(-2.02,-1.72,v),mz=4.7;
  const cx=lerp(1.12,0,v)*lado*s*suave(.45,.75,T)+lerp(.22,0,v)*Q,cy=lerp(-.10,-.12,v)+lerp(.04,-.16,v)*s;
  const z=lerp(-21,fim,avanco)-lerp(.18,.45,v)*s-Q*.12-Math.max(0,recuo-1)*1.35-longe*(1-s*.6);
  // O nome ocupa o que sobra entre a figura e a borda, em qualquer proporção de tela.
  const zG=5.3,zT=lerp(5.3,4.25,v),meia=(zG-fim)/foco*tela,miolo=.76;
  const lG=lerp(Math.min(2.5,meia*.965-miolo),Math.min(2.25,meia*1.84),v),lT=lerp(lG,Math.min(1.75,(zT-fim)/foco*tela*1.84),v);
  const giro=(1-nome)*1.42-s*1.2,sai=s*lerp(1.6,2.7,v);
  const yG=lerp(.52,1.46-.5*Math.min(.8,Math.max(0,recuo-.2)),v),yT=lerp(.52,-.52,v),pe=v>.5;
  return {
    cam:[cx+ponteiro[0]*.24*luz,cy+Math.sin(tempo*.6)*.004-ponteiro[1]*.09*luz,z],
    lente:[-ponteiro[0]*.036*luz,(lerp(lerp(-.012,.055,s*lado),.135,v)-Math.min(1.1,recuo)*.145)*suave(.45,1,T),foco,0],
    corredor:[W,F,C,lerp(-22,4,suave(0,.46,T))],
    porta:[W*abre*1.02,lerp(.34,1.05,suave(.22,.58,T))],
    fundo:[0,.72,9.5,2.4],
    homem:[0,base,mz,H],
    exposicao:luz,
    // Cada metade gira por uma dobradiça: Gabriel abre para a esquerda, Teodoro para a direita.
    nome:[(pe?lG/2:-miolo)-sai,yG,zG-s*1.4,lG, (pe?-lT/2:miolo)+sai,yT,zT-s*1.4,lT],
    giro:[giro,ve*(1-suave(.72,.98,S)),0,0, giro,ve*(1-suave(.72,.98,S)),0,pe?1:0],
    tinta:[...GRAFITE,...LARANJA],
    luz:[1,.95,.88],
    brilho:lerp(.45,1,abre)*clarao,
    exp:lerp(.95,1.12,luz)
  };
}
