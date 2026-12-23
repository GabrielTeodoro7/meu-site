// Luz do quarto por traçado de caminhos, vértice a vértice, em quatro camadas. gcc -O3 -march=native -ffast-math -fopenmp
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <stdint.h>
typedef struct{float x,y,z;}V;
static inline V v3(float a,float b,float c){V r={a,b,c};return r;}
static inline V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V sub(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float k){return v3(a.x*k,a.y*k,a.z*k);} static inline V mv(V a,V b){return v3(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V cross(V a,V b){return v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline V nor(V a){return mul(a,1.f/(sqrtf(dot(a,a))+1e-12f));}
static uint32_t nv,nt;static float*F;static uint32_t*I;
typedef struct{V a,e1,e2,n,alb;}T;static T*tr;
typedef struct{float lo[3],hi[3];int e,d,ini,q;}N;static N*no;static int nn=0;static int*ord;static float(*cx)[3];
static void caixa(int i,float*lo,float*hi){V p[3]={tr[i].a,add(tr[i].a,tr[i].e1),add(tr[i].a,tr[i].e2)};for(int k=0;k<3;k++){float f[3]={p[k].x,p[k].y,p[k].z};for(int j=0;j<3;j++){if(f[j]<lo[j])lo[j]=f[j];if(f[j]>hi[j])hi[j]=f[j];}}}
static int monta(int a,int b){int me=nn++;N*n=&no[me];for(int j=0;j<3;j++){n->lo[j]=1e9;n->hi[j]=-1e9;}float cl[3]={1e9,1e9,1e9},ch[3]={-1e9,-1e9,-1e9};
 for(int i=a;i<b;i++){caixa(ord[i],n->lo,n->hi);for(int j=0;j<3;j++){float c=cx[ord[i]][j];if(c<cl[j])cl[j]=c;if(c>ch[j])ch[j]=c;}}
 n->ini=a;n->q=b-a;n->e=n->d=-1;if(b-a<=4)return me;
 float melhor=1e30;int me_e=-1,me_b=0;for(int e=0;e<3;e++){if(ch[e]-cl[e]<1e-6)continue;enum{B=16};struct{float lo[3],hi[3];int q;}c[B];for(int k=0;k<B;k++){c[k].q=0;for(int j=0;j<3;j++){c[k].lo[j]=1e9;c[k].hi[j]=-1e9;}}
  float k1=B*.9999f/(ch[e]-cl[e]);for(int i=a;i<b;i++){int k=(int)((cx[ord[i]][e]-cl[e])*k1);c[k].q++;caixa(ord[i],c[k].lo,c[k].hi);}
  for(int s=1;s<B;s++){float l0[3]={1e9,1e9,1e9},h0[3]={-1e9,-1e9,-1e9},l1[3]={1e9,1e9,1e9},h1[3]={-1e9,-1e9,-1e9};int q0=0,q1=0;for(int k=0;k<B;k++){float*l=k<s?l0:l1,*h=k<s?h0:h1;if(k<s)q0+=c[k].q;else q1+=c[k].q;for(int j=0;j<3;j++){if(c[k].lo[j]<l[j])l[j]=c[k].lo[j];if(c[k].hi[j]>h[j])h[j]=c[k].hi[j];}}
   if(!q0||!q1)continue;
#define AR(l,h) ((h[0]-l[0])*(h[1]-l[1])+(h[1]-l[1])*(h[2]-l[2])+(h[2]-l[2])*(h[0]-l[0]))
   float cu=AR(l0,h0)*q0+AR(l1,h1)*q1;if(cu<melhor){melhor=cu;me_e=e;me_b=s;}}}
 if(me_e<0)return me;float k1=16*.9999f/(ch[me_e]-cl[me_e]);int i=a,j=b-1;while(i<=j){if((int)((cx[ord[i]][me_e]-cl[me_e])*k1)<me_b)i++;else{int t=ord[i];ord[i]=ord[j];ord[j--]=t;}}
 if(i==a||i==b)return me;int e=monta(a,i),d=monta(i,b);no[me].e=e;no[me].d=d;return me;}
static int raio(V o,V d,float tmax,float*tt,int qualquer){float iv[3]={1/d.x,1/d.y,1/d.z},oo[3]={o.x,o.y,o.z};int p[64],s=0,r=-1;p[s++]=0;float t=tmax;
 while(s){N*n=&no[p[--s]];float a=1e-4f,b=t;for(int j=0;j<3;j++){float x=(n->lo[j]-oo[j])*iv[j],y=(n->hi[j]-oo[j])*iv[j];if(x>y){float q=x;x=y;y=q;}if(x>a)a=x;if(y<b)b=y;}if(a>b)continue;
  if(n->e>=0){p[s++]=n->e;p[s++]=n->d;continue;}
  for(int k=n->ini;k<n->ini+n->q;k++){T*q=&tr[ord[k]];V h=cross(d,q->e2);float de=dot(q->e1,h);if(fabsf(de)<1e-12f)continue;float f=1/de;V z=sub(o,q->a);float u=f*dot(z,h);if(u<0||u>1)continue;V w=cross(z,q->e1);float v=f*dot(d,w);if(v<0||u+v>1)continue;float x=f*dot(q->e2,w);if(x>1e-4f&&x<t){t=x;r=ord[k];if(qualquer)return r;}}}
 *tt=t;return r;}
typedef struct{uint64_t s;}R;static inline float al(R*r){r->s=r->s*6364136223846793005ULL+1442695040888963407ULL;uint32_t x=((r->s>>18)^r->s)>>27,q=r->s>>59;x=(x>>q)|(x<<((-q)&31));return (x>>8)*(1.f/16777216.f);}
enum{C=4};typedef struct{V a,e1,e2,n,L;float ar,ac;}E;static E*em[C];static int ne[C];static float soma[C];
static const float FORCA[C]={1,1,1,1};
static const V SOL={.7694f,-.2308f,-.5963f};
/* O mesmo desenho do vitral que a página pinta: u de -1 a 1, v de 0 a 1 para cima. */
static int vitral(float u,float v,V*c){
 if(v<0||v>1||u<-1||u>1)return 0;float t=v>.62f?(v-.62f)/.38f:0;if(fabsf(u)>sqrtf(fmaxf(0,1-t*t)))return 0;
 float x=u*.46f,y=(v-.56f)*1.46f,d=sqrtf(x*x+y*y),a=atan2f(y,x)/6.2831853f+.5f;
 if((fabsf(x)<.050f&&y>-.50f&&y<.40f)||(fabsf(y-.10f)<.045f&&fabsf(x)<.24f)){*c=v3(1.f,.62f,.16f);return 1;}
 if(fabsf(d-.335f)<.040f){*c=v3(.95f,.10f,.12f);return 1;}
 float s=a*12;int k=(int)s;if(fabsf(s-floorf(s+.5f))*d<.022f||fabsf(fabsf(d-.335f)-.044f)<.007f){*c=v3(.01f,.01f,.012f);return 1;}
 static const V P[4]={{.05f,.16f,.95f},{.42f,.08f,.85f},{.04f,.55f,.70f},{.12f,.22f,.98f}};static const V Q[3]={{.10f,.32f,1.f},{.62f,.12f,.75f},{.08f,.62f,.62f}};
 *c=d>.335f?P[k&3]:Q[k%3];return 1;}
static void luzes(V p,V n,R*r,V*o){
 for(int c=0;c<C;c++){if(ne[c]){float x=al(r)*soma[c];int a=0,b=ne[c]-1;while(a<b){int m=(a+b)/2;if(em[c][m].ac<x)a=m+1;else b=m;}E*e=&em[c][a];float u=al(r),v=al(r);if(u+v>1){u=1-u;v=1-v;}V q=add(e->a,add(mul(e->e1,u),mul(e->e2,v))),d=sub(q,p);float d2=dot(d,d),l=sqrtf(d2);d=mul(d,1/l);float cs=dot(n,d),cl=fabsf(dot(e->n,d));
   if(cs>0&&d2>1e-6f){float w=(e->L.x+e->L.y+e->L.z)*e->ar/soma[c];float g=cs*cl/fmaxf(d2,2e-3f)*e->ar/w,t;if(raio(p,d,l*.998f-1e-3f,&t,1)<0){V k=mul(e->L,g/3.14159265f*FORCA[c]);float m=fmaxf(k.x,fmaxf(k.y,k.z)),lim=c==2?2.5f:14.f;if(m>lim)k=mul(k,lim/m);o[c]=add(o[c],k);}}}}
 /* Lâmpada: um pano de luz quente alto, do lado de quem olha. */
 {V q=v3(.3f+(al(r)-.5f)*2.2f,-1.5f+(al(r)-.5f)*1.6f,3.3f),d=sub(q,p);float d2=dot(d,d),l=sqrtf(d2);d=mul(d,1/l);float cs=dot(n,d),cl=dot(v3(0,-.45f,.893f),d);if(cs>0&&cl>0){float t;if(raio(p,d,l-.01f,&t,1)<0)o[0]=add(o[0],mul(v3(1.f,.80f,.60f),3.4f*cs*cl/d2*3.52f/3.14159265f));}}
 /* Sol pelo vitral. */
 {V s=nor(add(SOL,v3((al(r)-.5f)*.016f,(al(r)-.5f)*.016f,(al(r)-.5f)*.016f)));float cs=-dot(n,s);if(cs>0){float t=(p.x+2.17f)/s.x,y=p.y-s.y*t,z=p.z-s.z*t;V c;if(t>0&&vitral((y-.10f)/.46f,(z-.82f)/1.46f,&c)){float q;if(raio(p,mul(s,-1),t,&q,1)<0)o[2]=add(o[2],mul(c,cs*4.2f));}}}
}
static void ponto(V p,V n,int S,uint64_t sem,V*saida){R r={sem*2654435761ULL+99991};al(&r);V tot[C];memset(tot,0,sizeof tot);
 for(int s=0;s<S;s++){V o=p,nn_=n,th=v3(1,1,1);luzes(o,nn_,&r,tot);
  for(int k=0;k<4;k++){float a=6.2831853f*al(&r),u=al(&r),q=sqrtf(u);V t=fabsf(nn_.x)>.5f?v3(0,1,0):v3(1,0,0),b=nor(cross(nn_,t));t=cross(b,nn_);V d=add(add(mul(t,cosf(a)*q),mul(b,sinf(a)*q)),mul(nn_,sqrtf(1-u)));float h;int i=raio(o,d,60,&h,0);
   if(i<0){tot[0]=add(tot[0],mv(th,v3(.030f,.040f,.066f)));break;}
   T*x=&tr[i];o=add(o,mul(d,h));nn_=dot(x->n,d)>0?mul(x->n,-1):x->n;o=add(o,mul(nn_,2e-3f));th=mv(th,x->alb);
   V l[C];memset(l,0,sizeof l);luzes(o,nn_,&r,l);for(int c=0;c<C;c++)tot[c]=add(tot[c],mv(th,l[c]));
   float m=fmaxf(th.x,fmaxf(th.y,th.z));if(k>1){if(al(&r)>m)break;th=mul(th,1/m);}}}
 for(int c=0;c<C;c++)saida[c]=mul(tot[c],1.f/S);}
int main(int ac,char**av){int S=atoi(av[1]);FILE*f=fopen("malha.bin","rb");uint32_t h[2];if(fread(h,4,2,f)!=2)return 1;nv=h[0];nt=h[1];F=malloc(nv*48);I=malloc(nt*12);if(fread(F,48,nv,f)!=nv||fread(I,12,nt,f)!=nt)return 1;fclose(f);
 tr=malloc(nt*sizeof(T));ord=malloc(nt*4);cx=malloc(nt*12);no=malloc(nt*2*sizeof(N));for(int c=0;c<C;c++)em[c]=malloc(nt*sizeof(E));
 float*pux=calloc(nv,16);
 for(uint32_t i=0;i<nt;i++){float*a=F+I[i*3]*12,*b=F+I[i*3+1]*12,*c=F+I[i*3+2]*12;V A=v3(a[0],a[1],a[2]),B=v3(b[0],b[1],b[2]),D=v3(c[0],c[1],c[2]);tr[i].a=A;tr[i].e1=sub(B,A);tr[i].e2=sub(D,A);V n=cross(tr[i].e1,tr[i].e2);float ar=sqrtf(dot(n,n))*.5f;tr[i].n=nor(n);ord[i]=i;
  tr[i].alb=a[9]>0?v3(.05f,.05f,.05f):mul(add(add(v3(a[6],a[7],a[8]),v3(b[6],b[7],b[8])),v3(c[6],c[7],c[8])),.3333f);cx[i][0]=(a[0]+b[0]+c[0])/3;cx[i][1]=(a[1]+b[1]+c[1])/3;cx[i][2]=(a[2]+b[2]+c[2])/3;
  for(int k=0;k<3;k++){float*q=pux+I[i*3+k]*4;q[0]+=cx[i][0]*ar;q[1]+=cx[i][1]*ar;q[2]+=cx[i][2]*ar;q[3]+=ar;}
  if(a[9]>.12f&&ar>1e-10f){int o=(int)a[10];float k=a[9]*(a[11]==2?(o==2?1.6f:2.1f):(o==3?9.f:o==2?30.f:13.f));if(a[7]>.9f&&a[6]<.1f)k*=.32f;E e={A,tr[i].e1,tr[i].e2,tr[i].n,v3(a[6]*k,a[7]*k,a[8]*k),ar,0};if(o>=0&&o<C){soma[o]+=(e.L.x+e.L.y+e.L.z)*ar;e.ac=soma[o];em[o][ne[o]++]=e;}}}
 monta(0,nt);fprintf(stderr,"bvh %d nós, emissores %d %d %d %d\n",nn,ne[0],ne[1],ne[2],ne[3]);
 V*out=malloc(nv*C*sizeof(V));
#pragma omp parallel for schedule(dynamic,64)
 for(uint32_t i=0;i<nv;i++){float*a=F+i*12,*q=pux+i*4;V p=v3(a[0],a[1],a[2]),n=nor(v3(a[3],a[4],a[5]));if(q[3]>0){V m=sub(v3(q[0]/q[3],q[1]/q[3],q[2]/q[3]),p);float l=sqrtf(dot(m,m));if(l>1e-6f)p=add(p,mul(m,fminf(.18f,.010f/l)));}ponto(add(p,mul(n,3e-3f)),n,S,i,out+i*C);}
 f=fopen("luz.bin","wb");fwrite(out,sizeof(V),nv*C,f);fclose(f);
 /* Sondas para o boneco: seis direções em cada parada. */
 if(ac>2){FILE*g=fopen(av[2],"r");float x,y,z;printf("[");int pr=1;while(g&&fscanf(g,"%f %f %f",&x,&y,&z)==3){printf(pr?"[":",[");pr=0;V D[6]={{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1}};V o[6][C];
#pragma omp parallel for
   for(int k=0;k<6;k++)ponto(v3(x,y,z),D[k],S*24,k*7919+17,o[k]);
   for(int c=0;c<C;c++)for(int k=0;k<6;k++)printf("%s%.3f,%.3f,%.3f",c||k?",":"",o[k][c].x,o[k][c].y,o[k][c].z);printf("]");}printf("]\n");}
 return 0;}
