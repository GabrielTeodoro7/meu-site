// Geometria montada na hora, sem biblioteca nem arquivo de modelo. Matrizes em ordem de coluna, z para cima.
export const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let l=0;l<4;l++)o[c*4+l]=a[l]*b[c*4]+a[4+l]*b[c*4+1]+a[8+l]*b[c*4+2]+a[12+l]*b[c*4+3];return o};
export const ID=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
export function pose([x=0,y=0,z=0]=[],[a=0,b=0,c=0]=[],s=1){
  const [cx,sx,cy,sy,cz,sz]=[Math.cos(a),Math.sin(a),Math.cos(b),Math.sin(b),Math.cos(c),Math.sin(c)];
  return new Float32Array([s*cz*cy,s*sz*cy,-s*sy,0, s*(cz*sy*sx-sz*cx),s*(sz*sy*sx+cz*cx),s*cy*sx,0, s*(cz*sy*cx+sz*sx),s*(sz*sy*cx-cz*sx),s*cy*cx,0, x,y,z,1]);
}
export const sub=(a,b)=>a.map((v,i)=>v-b[i]),som=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),pt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const vet=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],uni=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
export function camera(olho,alvo,fov,tela,desvio=[0,0],n=.05,l=60){
  const f=uni(sub(alvo,olho)),d=uni(vet(f,[0,0,1])),u=vet(d,f),k=1/Math.tan(fov/2);
  const V=new Float32Array([d[0],u[0],-f[0],0,d[1],u[1],-f[1],0,d[2],u[2],-f[2],0,-pt(d,olho),-pt(u,olho),pt(f,olho),1]);
  return mul(new Float32Array([k/tela,0,0,0, 0,k,0,0, -desvio[0],-desvio[1],(l+n)/(n-l),-1, 0,0,2*l*n/(n-l),0]),V);
}

export class Malha{
  constructor(){this.p=[];this.n=[];this.c=[];this.i=[];this.tipo=0;this.base=null}
  // Desenha dentro de outro referencial: a casa na rua, a janela na parede.
  em(M,fn){const b=this.base;this.base=b?mul(b,M):M;fn();this.base=b}
  ponto(p,n,m,osso=0,tipo=this.tipo,uv=null){
    if(this.base){p=ap(this.base,p);n=gira(this.base,n)}
    this.p.push(...p);this.n.push(...n);
    const [hex,ru,me,luz=0]=m,h=parseInt(hex,16);
    this.c.push(uv?uv[0]*255:h>>16,uv?uv[1]*255:h>>8&255,h&255,255,ru*255,me*255,luz*255,osso+tipo*8);
    return this.p.length/3-1;
  }
  caixa(p,s,rot,m,osso){
    const R=pose(p,rot);
    for(let e=0;e<3;e++)for(const l of [-1,1]){
      const b=this.p.length/3,n=[0,0,0];n[e]=l;
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const q=[0,0,0];q[e]=l*s[e]/2;q[(e+1)%3]=u*s[(e+1)%3]/2;q[(e+2)%3]=v*s[(e+2)%3]/2;this.ponto(ap(R,q),gira(R,n),m,osso)}
      l>0?this.i.push(b,b+1,b+2,b,b+2,b+3):this.i.push(b,b+2,b+1,b,b+3,b+2);
    }
  }
  tubo(ps,rs,m,osso,n){
    let eixo=[1,0,0];const b=this.p.length/3;
    ps.forEach((p,j)=>{
      const d=uni(sub(ps[Math.min(j+1,ps.length-1)],ps[Math.max(j-1,0)]));
      if(Math.abs(pt(eixo,d))>.99)eixo=uni(vet(d,Math.abs(d[2])<.9?[0,0,1]:[0,1,0]));
      const y=uni(vet(d,eixo));eixo=uni(vet(y,d));
      for(let i=0;i<=n;i++){const a=2*Math.PI*i/n,q=som(eixo.map(v=>v*Math.cos(a)),y,Math.sin(a));this.ponto(som(p,q,rs[j]),q,m,osso)}
    });
    for(let j=0;j<ps.length-1;j++)for(let i=0;i<n;i++){const a=b+j*(n+1)+i;this.i.push(a,a+1,a+n+2,a,a+n+2,a+n+1)}
    for(const j of [0,ps.length-1]){
      const d=uni(sub(ps[j],ps[j?j-1:1])),k=this.ponto(ps[j],d,m,osso),M=this.base,D=M?gira(M,d):d;
      // A borda já está no referencial final.
      this.base=null;for(let i=0;i<n;i++){const o=(b+j*(n+1)+i)*3,a=this.ponto(this.p.slice(o,o+3),D,m,osso),c=this.ponto(this.p.slice(o+3,o+6),D,m,osso);j?this.i.push(k,a,c):this.i.push(k,c,a)}this.base=M;
    }
  }
  // Perfil [raio, y] girado em torno do eixo y.
  torno(perfil,m,osso,n,tipo=0){
    for(let k=0;k<perfil.length-1;k++){
      const [r0,y0]=perfil[k],[r1,y1]=perfil[k+1],b=this.p.length/3,d=uni([y1-y0,-(r1-r0),0]);
      for(let i=0;i<=n;i++){const a=2*Math.PI*i/n,c=Math.cos(a),s=Math.sin(a),N=[d[0]*c,d[1],d[0]*s];
        this.ponto([r0*c,y0,r0*s],N,m,osso,tipo);this.ponto([r1*c,y1,r1*s],N,m,osso,tipo)}
      for(let i=0;i<n;i++){const a=b+i*2;this.i.push(a,a+1,a+3,a,a+3,a+2)}
    }
  }
  // Setor de anel com cantos chanfrados: pinça e pastilhas.
  setor(r0,r1,a0,a1,y0,y1,ch,m,osso,n=28){
    const niveis=[[y0,ch],[y0+ch*.35,ch*.35],[y0+ch,0],[y1-ch,0],[y1-ch*.35,ch*.35],[y1,ch]];
    const volta=(y,e)=>{const l=[],da=e/r1;for(let i=0;i<=n;i++){const a=a0+da+(a1-a0-2*da)*i/n;l.push([Math.cos(a)*(r1-e),y,Math.sin(a)*(r1-e)])}
      for(let i=n;i>=0;i--){const a=a0+da+(a1-a0-2*da)*i/n;l.push([Math.cos(a)*(r0+e),y,Math.sin(a)*(r0+e)])}return l};
    const v=niveis.map(q=>volta(...q)),q=v[0].length;
    for(let k=0;k<v.length-1;k++)for(let i=0;i<q;i++){
      const j=(i+1)%q,A=v[k][i],B=v[k][j],C=v[k+1][j],D=v[k+1][i];let N=vet(sub(B,A),sub(D,A));if(Math.hypot(...N)<1e-9)N=vet(sub(C,B),sub(D,B));N=uni(N).map(x=>-x);
      const b=this.p.length/3;for(const x of [A,B,C,D])this.ponto(x,N,m,osso);this.i.push(b,b+2,b+1,b,b+3,b+2);
    }
    for(const [l,s] of [[v[0],-1],[v[5],1]]){const b=this.p.length/3,h=q/2;for(const x of l)this.ponto(x,[0,s,0],m,osso);
      for(let i=0;i<h-1;i++){const a=b+i,c=b+q-1-i;s<0?this.i.push(a,a+1,c,a+1,c-1,c):this.i.push(a,c,a+1,a+1,c,c-1)}}
  }
  letra(p,w,h,rot,m){
    const R=pose(p,rot),b=this.p.length/3;
    for(const [x,z,u,v] of [[-w/2,-h/2,0,1],[w/2,-h/2,1,1],[w/2,h/2,1,0],[-w/2,h/2,0,0]])this.ponto(ap(R,[x,0,z]),gira(R,[0,-1,0]),m,0,1,[u,v]);
    this.i.push(b,b+1,b+2,b,b+2,b+3);
  }
  face(ps,m,osso,tipo,uvs){
    const b=this.p.length/3,n=uni(vet(sub(ps[1],ps[0]),sub(ps[2],ps[0])));
    ps.forEach((p,k)=>this.ponto(p,n,m,osso,tipo,uvs?.[k]));
    for(let k=1;k<ps.length-1;k++)this.i.push(b,b+k,b+k+1);
  }
  // Contorno com espessura e chanfro. O lado de fora fica à esquerda de quem percorre o contorno.
  chapa({cs,tri},{k=1,x=0,esp=.3,ch=.03,frente,lado=frente,fundo=false,tipo=this.tipo}){
    const y0=-esp/2,y1=esp/2,ini=this.p.length/3;
    for(const c of cs){
      const q=c.length,N=c.map((p,i)=>{const o=c[(i+1)%q];return uni([-(o[1]-p[1]),o[0]-p[0]])});
      c.forEach((p,i)=>{const a=N[(i+q-1)%q],b=N[i],e=Math.min(1.1,1/Math.max(.2,1+pt([...a,0],[...b,0])));
        this.ponto([x+p[0]*k-(a[0]+b[0])*e*ch,y0,p[1]*k-(a[1]+b[1])*e*ch],[0,-1,0],frente,0,tipo)});
    }
    for(let t=0;t<tri.length;t+=3)this.i.push(ini+tri[t],ini+tri[t+2],ini+tri[t+1]);
    let o=0;
    for(const c of cs){
      const q=c.length,N=c.map((p,i)=>{const d=c[(i+1)%q];return uni([-(d[1]-p[1]),d[0]-p[0]])});
      const liso=(i,j)=>{const a=N[(i+q)%q],b=N[(j+q)%q];return a[0]*b[0]+a[1]*b[1]>.8?uni([a[0]+b[0],a[1]+b[1]]):null};
      for(let i=0;i<q;i++){
        const j=(i+1)%q,na=liso(i-1,i)??N[i],nb=liso(i,i+1)??N[i],A=c[i],B=c[j],b=this.p.length/3;
        const fa=this.p.slice((ini+o+i)*3,(ini+o+i)*3+3),fb=this.p.slice((ini+o+j)*3,(ini+o+j)*3+3),guarda=this.base;
        const ch1=n=>uni([n[0],-1,n[1]]);
        // As bordas da frente já estão no referencial final.
        this.base=null;this.ponto(fa,guarda?gira(guarda,ch1(na)):ch1(na),lado);this.ponto(fb,guarda?gira(guarda,ch1(nb)):ch1(nb),lado);this.base=guarda;
        this.ponto([x+B[0]*k,y0+ch,B[1]*k],ch1(nb),lado);this.ponto([x+A[0]*k,y0+ch,A[1]*k],ch1(na),lado);
        this.ponto([x+A[0]*k,y0+ch,A[1]*k],[na[0],0,na[1]],lado);this.ponto([x+B[0]*k,y0+ch,B[1]*k],[nb[0],0,nb[1]],lado);
        this.ponto([x+B[0]*k,y1,B[1]*k],[nb[0],0,nb[1]],lado);this.ponto([x+A[0]*k,y1,A[1]*k],[na[0],0,na[1]],lado);
        this.i.push(b,b+1,b+2,b,b+2,b+3,b+4,b+5,b+6,b+4,b+6,b+7);
      }
      o+=q;
    }
    if(fundo){const f=this.p.length/3;for(const c of cs)for(const p of c)this.ponto([x+p[0]*k,y1,p[1]*k],[0,1,0],lado);for(let t=0;t<tri.length;t+=3)this.i.push(f+tri[t],f+tri[t+1],f+tri[t+2])}
  }
  gpu(gl){
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const buf=(alvo,d)=>{gl.bindBuffer(alvo,gl.createBuffer());gl.bufferData(alvo,d,gl.STATIC_DRAW)};
    buf(gl.ARRAY_BUFFER,new Float32Array(this.p));gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
    const n=new Int8Array(this.n.length);for(let i=0;i<n.length;i++)n[i]=this.n[i]*127;buf(gl.ARRAY_BUFFER,n);gl.vertexAttribPointer(1,3,gl.BYTE,true,0,0);
    buf(gl.ARRAY_BUFFER,new Uint8Array(this.c));gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,8,0);gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,8,4);
    for(let i=0;i<4;i++)gl.enableVertexAttribArray(i);
    buf(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(this.i));gl.bindVertexArray(null);
    return {vao,n:this.i.length};
  }
}
export const ap=(M,p)=>[0,1,2].map(i=>M[i]*p[0]+M[4+i]*p[1]+M[8+i]*p[2]+M[12+i]);
export const gira=(M,p)=>[0,1,2].map(i=>M[i]*p[0]+M[4+i]*p[1]+M[8+i]*p[2]);

/* Letras: contornos de glifos.js em triângulos, por corte de orelhas. */
const area=c=>c.reduce((s,p,i)=>{const o=c[(i+1)%c.length];return s+p[0]*o[1]-o[0]*p[1]},0)/2;
const lado3=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const dentro=(p,c)=>{let d=false;for(let i=0,j=c.length-1;i<c.length;j=i++)if((c[i][1]>p[1])!==(c[j][1]>p[1])&&p[0]<(c[j][0]-c[i][0])*(p[1]-c[i][1])/(c[j][1]-c[i][1])+c[i][0])d=!d;return d};
const cruza=(a,b,c,d)=>lado3(a,b,c)*lado3(a,b,d)<-1e-12&&lado3(c,d,a)*lado3(c,d,b)<-1e-12;
export function triangular(cs){
  const P=cs.flat(),ini=[];cs.reduce((s,c)=>(ini.push(s),s+c.length),0);
  const tri=[],fora=cs.map((c,i)=>i).filter(i=>area(cs[i])<0),furos=cs.map((c,i)=>i).filter(i=>area(cs[i])>=0);
  for(const f of fora){
    let volta=cs[f].map((_,i)=>ini[f]+i);
    const meus=furos.filter(h=>dentro(cs[h][0],cs[f])).sort((a,b)=>Math.max(...cs[b].map(p=>p[0]))-Math.max(...cs[a].map(p=>p[0])));
    for(const h of meus){
      // Ponte até o furo pelo par visível mais próximo.
      const F=cs[h].map((_,i)=>ini[h]+i),bordas=[...volta.map((v,i)=>[v,volta[(i+1)%volta.length]]),...meus.flatMap(q=>cs[q].map((_,i)=>[ini[q]+i,ini[q]+(i+1)%cs[q].length]))];
      let melhor=null;
      for(let i=0;i<volta.length;i++)for(let j=0;j<F.length;j++){
        const a=P[volta[i]],b=P[F[j]],d=(a[0]-b[0])**2+(a[1]-b[1])**2;
        if((!melhor||d<melhor[0])&&!bordas.some(([u,v])=>cruza(a,b,P[u],P[v])))melhor=[d,i,j];
      }
      const [,i,j]=melhor;volta=[...volta.slice(0,i+1),...F.slice(j),...F.slice(0,j+1),...volta.slice(i)];
    }
    let guarda=4000;
    while(volta.length>3&&guarda--){
      let achou=false;
      for(let i=0;i<volta.length;i++){
        const n=volta.length,ia=volta[(i+n-1)%n],ib=volta[i],ic=volta[(i+1)%n],a=P[ia],b=P[ib],c=P[ic];
        if(lado3(a,b,c)>=-1e-12)continue;
        if(volta.some(v=>v!==ia&&v!==ib&&v!==ic&&P[v]!==a&&P[v]!==b&&P[v]!==c&&lado3(a,b,P[v])<=0&&lado3(b,c,P[v])<=0&&lado3(c,a,P[v])<=0))continue;
        tri.push(ia,ib,ic);volta.splice(i,1);achou=true;break;
      }
      if(!achou)volta.splice(volta.findIndex((v,i)=>Math.abs(lado3(P[volta[(i+volta.length-1)%volta.length]],P[v],P[volta[(i+1)%volta.length]]))<1e-9)+1||1,1);
    }
    if(volta.length===3)tri.push(...volta);
  }
  return {cs,tri};
}
const lidos=new Map();
// Lê "avanço;x y x y…;…" uma vez por letra.
export function glifo(fonte,ch){
  const chave=fonte[ch];if(!lidos.has(chave)){
    const [av,...c]=chave.split(";");
    const cs=c.map(t=>{const v=t.split(" ").map(n=>n/1000);return v.flatMap((_,i)=>i%2?[]:[[v[i],v[i+1]]])});
    // Cada fonte percorre o contorno num sentido. Aqui a volta de fora é sempre horária.
    if(area(cs.reduce((m,c)=>Math.abs(area(c))>Math.abs(area(m))?c:m))>0)cs.forEach(c=>c.reverse());
    lidos.set(chave,{av:av/1000,...triangular(cs)});
  }
  return lidos.get(chave);
}
export const largura=(fonte,t,folga=0)=>[...t].reduce((s,c)=>s+(c===" "?.28:glifo(fonte,c).av)+folga,-folga);
// Traçado simples de SVG (M H V L e minúsculas) em contorno, com a altura valendo 1.
export function contorno(d,alt){
  let x=0,y=0;const ps=[];
  for(const [,c,r] of d.matchAll(/([MHVLhvl])([^MHVLhvlz]*)/g)){
    const v=(r.match(/-?[\d.]+/g)??[]).map(Number);
    if(c==="H")ps.push([x=v[0],y]);else if(c==="h")ps.push([x+=v[0],y]);else if(c==="V")ps.push([x,y=v[0]]);else if(c==="v")ps.push([x,y+=v[0]]);
    else for(let i=0;i<v.length;i+=2){if(c==="l"){x+=v[i];y+=v[i+1]}else{x=v[i];y=v[i+1]}ps.push([x,y])}
  }
  const c=ps.map(([a,b])=>[a/alt,1-b/alt]);if(area(c)>0)c.reverse();return triangular([c]);
}
