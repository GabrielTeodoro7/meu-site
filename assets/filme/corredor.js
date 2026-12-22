// Cena da abertura: um corredor de telas, duas portas e o retrato real, em um único
// shader. Não há biblioteca, vídeo nem modelo externo. O mesmo cenário abre e encerra
// o Modo Pro e abre o Creator.
const VERT=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;

const FRAG=`#version 300 es
precision highp float;
uniform vec2 R,uDoor;
uniform vec3 uCam,uSky,uWarm;
uniform vec4 uLens,uHall,uSun,uMan,uKey,uName[2],uTurn[2];
uniform float uSunE,uTime,uExp,uVao;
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
// Portas: as iniciais são recortes por onde a luz do outro lado passa.
vec3 door(vec3 h,float blur){
  float s=sign(h.x),x=abs(h.x)-uDoor.x,W=uHall.x,mid=(uHall.y+uHall.z)*.5,hh=(uHall.z-uHall.y)*.5;
  vec3 c=vec3(.012,.014,.018)*(.75+.25*sin(h.y*30.));
  float ls=min(W*.74,hh*1.02);
  vec2 l=vec2((x*s-s*W*.5)/ls+.5,(h.y-mid)/(ls*1.334)+.5);
  float a=0.;
  if(l.x>0.&&l.x<1.&&l.y>0.&&l.y<1.)a=textureLod(tText,vec2((l.x+(s>0.?1.:0.))*.25,(1.-l.y)*.3333),clamp(blur*1.6,0.,5.)).r;
  c+=uWarm*uDoor.y*(a*(1.1+1.5*exp(-abs(h.y-mid-hh*.1)*.9))+.05*exp(-3.*abs(l.x-.5)-2.5*abs(l.y-.5)));
  c+=mix(uWarm,vec3(1.,.72,.42),.5)*uDoor.y*2.4*exp(-max(x,0.)*70.);
  return c+uWarm*uDoor.y*.10*exp(-max(x,0.)*3.);
}
vec3 sky(vec3 p,vec3 d){
  float t=(uSun.z-p.z)/d.z;vec2 q=p.xy+d.xy*t-uSun.xy;
  float r=length(q),e=uSun.w,w=.012*e+t*.0009;
  float disc=smoothstep(e+w,e-w,r),lim=sqrt(max(1.-r*r/(e*e),0.));
  vec3 core=mix(uWarm*vec3(1.,.62,.5),uWarm*vec3(1.,1.3,1.7),smoothstep(-.9,.9,-q.y/e))*(.55+.45*lim);
  float halo=exp(-max(r-e,0.)*1.05)*.15+exp(-max(r-e,0.)*.33)*.04;
  return uSky*(.55+.9*smoothstep(-.35,.5,d.y))+uSunE*(core*disc*1.35+uWarm*vec3(1.,.82,.86)*halo*(1.-disc));
}
// Desfaz a curva de exposição para a foto terminar com as cores originais.
vec3 foto(vec3 y){vec3 b=.59*y-.03,a=2.43*y-2.51;return (-b-sqrt(max(b*b-4.*a*.14*y,0.)))/(2.*a)/uExp;}
// Retrato: a foto real. O relevo serve para a silhueta e para a luz subir. No fim fica a foto como é.
vec4 man(vec3 p,vec3 d,float blur){
  float t=(uMan.z-p.z)/d.z;if(t<.05)return vec4(0);
  vec3 h=p+d*t;float H=uMan.w,W=H*1.0943;
  vec2 uv=vec2((h.x-uMan.x)/W+.5,1.-(h.y-uMan.y)/H);
  if(uv.x<.001||uv.x>.999||uv.y<.001||uv.y>.999)return vec4(0);
  vec2 k=(uCam.xy-vec2(uMan.x,uMan.y+H*.66))/max(uMan.z-uCam.z,1.)*vec2(.17,-.17);
  vec2 q=uv+k*(textureLod(tRel,uv,0.).b-.70);q=uv+k*(textureLod(tRel,q,0.).b-.70);
  vec4 c=textureLod(tMan,q,clamp(log2(t*2300./(uLens.z*R.y*H))+blur,0.,6.));if(c.a<.004)return vec4(0);
  vec3 r=textureLod(tRel,q,0.).rgb,n=vec3((r.rg*2.-1.)*1.02,0.);n.z=sqrt(max(1.-dot(n.xy,n.xy),.02));
  vec3 lin=pow(c.rgb,vec3(2.2));
  float kd=clamp((dot(n,normalize(uKey.xyz))+.22)/1.22,0.,1.),rim=pow(1.-n.z,1.7),back=min(uSunE,1.8);
  vec3 cool=vec3(.16,.30,.46)*clamp(-n.x*.8+n.y*.2+.12,0.,1.);
  vec3 L=uKey.w*(vec3(1.32,1.18,1.06)*kd*kd+vec3(.115,.125,.15)+cool*.55)+vec3(.012,.013,.018);
  vec3 col=mix(lin*L,foto(min(lin,.97)*vec3(.97,.955,.94)),smoothstep(.45,1.,uKey.w)*.9)+uWarm*rim*back*(.04+lin*.8)*(1.-.72*min(uKey.w,1.))+uWarm*c.a*(1.-c.a)*back*1.1;
  // A manga termina na borda da foto. Ali a camiseta some no escuro, sem recorte reto.
  float a=c.a*(1.-smoothstep(.60,.80,uv.y)*(1.-smoothstep(1.,.90,uv.x)*smoothstep(0.,.06,uv.x)));
  return vec4(col*mix(.2,1.,smoothstep(1.,.78,uv.y))*a,a);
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
    vec3 col=j==0?vec3(1.,.93,.82)*(T.z*(.60+.40*q.y)+.02):
      mix(vec3(.05,.035,.03),uWarm*.42,clamp(uSunE*.6,0.,1.))*(T.z+.1)*(1.-float(j)*.07);
    acc+=(1.-acc.a)*a*vec4(col,1.);if(acc.a>.985)break;
  }
  return acc;
}
vec4 over(vec4 a,vec4 b){return a+b*(1.-a.a);}
vec4 air(vec3 p,vec3 d,float blur){
  vec4 A=word(0,p,d,blur),B=word(1,p,d,blur),M=man(p,d,blur),f=vec4(0);
  if(uTurn[0].w>.5)f=over(f,A);if(uTurn[1].w>.5)f=over(f,B);
  f=over(f,M);
  if(uTurn[0].w<=.5)f=over(f,A);if(uTurn[1].w<=.5)f=over(f,B);
  return f;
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
    if(leaf>0.)shut=fog(door(h,blur),t0*.5);
    if(leaf>=1.)return shut;
  }
  vec4 f=air(p,d,blur);return mix(f.rgb+sky(p,d)*(1.-f.a),shut,leaf);
}
vec3 ground(vec3 p,vec3 d,float t){
  vec3 h=p+d*t;float near=exp(-t*.13);
  float a=ns(h.xz*vec2(2.1,.7)),b=(ns(h.xz*vec2(13.,4.)+9.)-.5)*near;
  float swell=(ns(h.xz*vec2(.5,2.2)+3.)-.5)*.05*smoothstep(0.,3.,h.z);
  float wet=mix(.35,1.,smoothstep(.25,.75,mix(.6,a,near)));
  vec3 r=normalize(vec3(d.x+b*.018+swell,-d.y*(1.+b*.10+swell*2.)+.0015,d.z));
  float blur=1.6+2.2*(1.-wet);vec3 c;
  if(h.z<0.)c=look(h+vec3(0,.002,0),r,blur);
  else{
    // Fora do corredor o piso vira espelho d'água: o céu reflete a partir da câmera.
    r=normalize(vec3(r.x,max(r.y,.0004)+(ns(vec2(h.x*.9,h.z*.55))-.5)*.05*smoothstep(1.,14.,h.z)*exp(-h.z*.02),r.z));
    vec4 f=air(h+vec3(0,.002,0),r,blur);c=f.rgb+sky(p,r)*(1.-f.a);
  }
  c*=(.10+.90*pow(1.-clamp(-d.y,0.,1.),4.))*wet;
  c*=.80*(1.-.5*near*smoothstep(.985,1.,abs(fract(h.z/1.55)*2.-1.)));
  if(h.z<0.)c+=uWarm*spill(h)*(.05+b*.04)*exp(-abs(h.x)*.6);
  else c+=uSunE*uWarm*.010*exp(-h.z*.18)*(1.+b);
  return c+vec3(.0016,.002,.003);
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
  if(!shut&&tf<tw){
    c=ground(p,d,tf);
    if(p.z+d.z*tf>0.){vec4 f=air(p,d,0.);c=f.rgb+c*(1.-f.a);}
    if(hall)c=fog(c,tf);
  }else c=look(p,d,0.);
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
      a=smoothstep(-px,px,max(abs(h.x)-uDoor.x,max(uHall.y-h.y,h.y-uHall.z)));}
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
  poe("G",256,0,470);poe("T",768,0,470);poe("GABRIEL",1024,1,2000);poe("TEODORO",1024,2,2000);
  return c;
}
function parede(telas){
  const c=document.createElement("canvas");c.width=2048;c.height=640;
  const x=c.getContext("2d");x.textBaseline="top";x.font="600 17px ui-monospace,Menlo,Consolas,monospace";
  for(let i=0;i<8;i++){
    const X=i%4*512,Y=(i>>2)*320;x.fillStyle="#0b1420";x.fillRect(X,Y,512,320);
    if(i<4&&telas){x.drawImage(telas,i%2*512,(i>>1)*320,512,320,X,Y,512,320);continue}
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
  const texs=[homem,relevo,parede(telas),letras()].map((src,i)=>{
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    if(i===3)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,src);
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);
    return t;
  });
  const u=await pronto(gl,prog), vazio=gl.createVertexArray();
  return function desenhar(P,tempo,vao=0){
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
    gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(prog);gl.bindVertexArray(vazio);
    texs.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)});
    gl.uniform1i(u.tMan,0);gl.uniform1i(u.tRel,1);gl.uniform1i(u.tWall,2);gl.uniform1i(u.tText,3);
    gl.uniform2f(u.R,w,h);gl.uniform2fv(u.uDoor,P.porta);
    gl.uniform3fv(u.uCam,P.cam);gl.uniform3fv(u.uSky,P.ceu);gl.uniform3fv(u.uWarm,P.luz);
    gl.uniform4fv(u.uLens,P.lente);gl.uniform4fv(u.uHall,P.corredor);gl.uniform4fv(u.uSun,P.sol);
    gl.uniform4fv(u.uMan,P.homem);gl.uniform4fv(u.uKey,P.chave);gl.uniform4fv(u.uName,P.nome);gl.uniform4fv(u.uTurn,P.giro);
    gl.uniform1f(u.uSunE,P.brilho);gl.uniform1f(u.uTime,tempo);gl.uniform1f(u.uExp,P.exp);gl.uniform1f(u.uVao,vao);
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

// Decupagem. T vai de 0 (corredor apagado) a 1 (retrato e nome). S é a rolagem do nome
// até o perfil, Q o perfil até o sol tomar a tela. dia troca o poente pelo amanhecer do
// encerramento e recuo sobe a cena para caber o contato no celular.
export function plano({T=1,S=0,Q=0,tela=1.6,ponteiro=[0,0],tempo=0,dia=0,recuo=0}={}){
  const v=clamp((1.2-tela)/.6);
  const W=lerp(2.25,1.55,v),F=lerp(-1.5,-1.25,v),C=lerp(1.75,2.6,v);
  const foco=lerp(2.15,1.72,v),fim=lerp(1.62,1.15,v),s=vaivem(S);
  const avanco=vaivem(T/.90)*.74+suave(0,.92,T)*.26;
  const abre=vaivem((T-.32)/.34),luz=suave(.62,.92,T),nome=chega((T-.60)/.40),ve=suave(.585,.64,T);
  const clarao=1+1.1*Math.exp(-(((T-.60)/.09)**2));
  const H=lerp(2.80,2.62,v),base=F-lerp(.10,.16,v),mz=4.7;
  const cx=lerp(.92,0,v)*s*suave(.45,.75,T)+lerp(.22,0,v)*Q,cy=lerp(-.10,-.12,v)+lerp(.04,-.16,v)*s;
  const z=lerp(-21,fim,avanco)-lerp(.25,.45,v)*s-Q*.35;
  // O nome ocupa o que sobra entre a figura e a borda, em qualquer proporção de tela.
  const zG=5.3,zT=lerp(5.3,4.25,v),meia=(zG-fim)/foco*tela,miolo=.66;
  const lG=lerp(Math.min(2.5,meia*.965-miolo),meia*1.84,v),lT=lerp(lG,(zT-fim)/foco*tela*1.84,v);
  const giro=(1-nome)*1.42-s*1.2,sai=s*lerp(1.6,2.7,v);
  const yG=lerp(.52,1.46,v),yT=lerp(.52,-.52,v),pe=v>.5;
  return {
    cam:[cx+ponteiro[0]*.09*luz,cy+Math.sin(tempo*.6)*.004-ponteiro[1]*.045*luz,z],
    lente:[-ponteiro[0]*.011,(lerp(.055,.135,v)-recuo*.145)*suave(.45,1,T),foco,0],
    corredor:[W,F,C,lerp(-22,4,suave(0,.46,T))],
    porta:[W*abre*1.02,lerp(.34,1.05,suave(.22,.58,T))],
    sol:[0,lerp(.62,.72,v)+dia*.25-Q*.4,9.5,lerp(2.0,1.72,v)*(1+Q*.18)],
    homem:[0,base,mz,H],
    chave:[.62,.42,.72,luz*lerp(1,.8,v*s)*lerp(1,1.12,dia)],
    // Cada metade gira por uma dobradiça: Gabriel abre para a esquerda, Teodoro para a direita.
    nome:[(pe?lG/2:-miolo)-sai,yG,zG-s*1.4,lG, (pe?-lT/2:miolo)+sai,yT,zT-s*1.4,lT],
    giro:[giro,ve*(1-suave(.72,.98,S)),.78+dia*.2,0, giro,ve*(1-suave(.72,.98,S)),.82+dia*.2,pe?1:0],
    ceu:[lerp(.0030,.030,dia),lerp(.0075,.075,dia),lerp(.0150,.150,dia)],
    luz:[1,lerp(.33,.50,dia),lerp(.07,.20,dia)],
    brilho:lerp(.45,1,abre)*clarao,
    exp:lerp(.95,1.12,luz)
  };
}
