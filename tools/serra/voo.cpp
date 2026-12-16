// Render offline. Coordenadas em quilômetros. O plano do sensor permanece vertical
// enquanto o deslocamento de lente mantém a curva da estrada no enquadramento.
#include <cmath>
#include <cstdio>
#include <vector>
#include <algorithm>
#include <cstdint>
#include <cstdlib>
using namespace std;
using byte_t=unsigned char;
struct Color {
    float r,g,b;
    Color operator+(Color c)const{return {r+c.r,g+c.g,b+c.b};}
    Color operator*(float f)const{return {r*f,g*f,b*f};}
};
float sat(float a){return clamp(a,0.f,1.f);}
float square(float a){return a*a;}
float fade(float t){t=sat(t);return t*t*(3-2*t);}
float lerp1(float a,float b,float t){return a+(b-a)*t;}
float rand2(int x,int z){
    uint32_t s=(uint32_t)x*1597334677u+(uint32_t)z*3812015801u;
    s^=s>>16;s*=0x7feb352dU;s^=s>>15;s*=0x846ca68bU;s^=s>>16;
    return float(s>>8)*(1.f/16777216.f);
}
float noise(float x,float z){
    int ix=floorf(x),iz=floorf(z);
    float u=fade(x-ix),v=fade(z-iz);
    return lerp1(lerp1(rand2(ix,iz),rand2(ix+1,iz),u),lerp1(rand2(ix,iz+1),rand2(ix+1,iz+1),u),v);
}
float ridge(float x,float z){
    float value=0,amplitude=.51f,weight=1;
    for(int i=0;i<9;i++){
        float rock=1-fabsf(2*noise(x,z)-1);
        value+=weight*amplitude*rock;
        weight=.55f+.45f*rock;
        amplitude*=.53f;
        float next=1.81f*x+1.03f*z;
        z=1.81f*z-1.03f*x+23.1f;x=next+7.73f;
    }
    return value;
}
float track(float z){return .74f*sinf(z*1.13f)+1.14f*sinf(.52f*z-.5f)+.15f*sinf(2.51f*z);}
const int NX=4096,NZ=6656;
const float K=96.f;
struct Point {float h=0,exposure=0,light=0;};
vector<Point> land(NX*NZ);
float road[NZ],center[NZ];
byte_t sky[1800*900*3];
void terrain(){
    #pragma omp parallel for schedule(static)
    for(int j=0;j<NZ;j++){
        float z=j/K-2;
        center[j]=track(z);road[j]=.06f+.035f*sinf(z*1.8f);
        for(int i=0;i<NX;i++){
            float x=(i-NX/2)/K,d=fabsf(x-center[j]);
            float u=x+.78f*(noise(x*.53f,z*.64f)-.5f),v=z+.82f*noise(x*.67f,z*.69f);
            float base=ridge(.47f*u+12,.42f*v+3.63f);
            float a=fade((d-.01f)/1.4f);
            float hills=.23f+2.75f*noise(.17f*x+7.4f,.17f*z+4.2f);
            float slope=sat(.21f*d+.02f)*hills+a*.7f;
            float h=slope*(.14f+.97f*base)*(.78f+.22f*fade(d-1));
            h+=.012f*rand2(i,j)+.08f*noise(x*3,z*3);
            land[j*NX+i].h=road[j]+h*fade(d*2.8f)+fade((z-32)/8)*.85f*base;
        }
    }
    #pragma omp parallel for schedule(static)
    for(int j=10;j<NZ-10;j++)for(int i=10;i<NX-10;i++){
        Point& p=land[j*NX+i];int n=j*NX+i;
        float x=(i-NX/2)/K,z=j/K-2,d=fabsf(x-center[j]);
        float dx=(land[n-1].h-land[n+1].h)*K*.5f,dz=(land[n-NX].h-land[n+NX].h)*K*.5f;
        float l=sat((.41f+dx*.74f+dz*.56f)/sqrtf(1+dx*dx+dz*dz));
        float wide=sat(.32f+(p.h-land[n+5*NX+6].h)*3.8f);
        p.exposure=(.05f+.95f*l)*(.27f+.73f*wide)*(.86f+.14f*rand2(i+6,j));
        // Pequenos núcleos de luz nos pontos baixos do vale.
        float town=fade((noise(x*2.3f,z*1.9f)-.67f)*6)*sat(1-p.h*2);
        p.light=town*powf(rand2(i,j),14)*.27f;
        p.light+=.11f*expf(-d*6)*powf(rand2(j,i),14);
    }
}
Color clouds(float a,float b){
    float tx=clamp((a*.48f+.5f)*1799,0.f,1798.f),ty=clamp((.875f-b*.95f)*899,0.f,898.f);
    int x=int(tx),y=int(ty);
    auto pixel=[](int i,int j){
        const byte_t* q=sky+3*(i+1800*j);
        return Color{float(q[0]),float(q[1]),float(q[2])};};
    tx-=x;ty-=y;
    return (pixel(x,y)*(1-tx)+pixel(x+1,y)*tx)*(1-ty)+(pixel(x,y+1)*(1-tx)+pixel(x+1,y+1)*tx)*ty;
}
int main(int argc,char**argv){
    if(argc!=7&&argc!=8)return 1;
    auto fp=fopen(argv[1],"rb");if(!fp||fread(sky,1,sizeof sky,fp)!=sizeof sky)return 2;fclose(fp);
    int w=atoi(argv[2]),h=atoi(argv[3]),count=atoi(argv[4]),pro=atoi(argv[5]),stride=atoi(argv[6]);
    if(w<=0||h<=0||count<2||stride<1)return 3;
    vector<byte_t> out(w*h*3);
    const bool live=argc==8;
    vector<byte_t> glyph;
    if(live){
        glyph.resize(2048*512);
        auto type=fopen(argv[7],"rb");
        if(!type||fread(glyph.data(),1,glyph.size(),type)!=glyph.size())return 4;
        fclose(type);
    }
    terrain();
    for(int f=0;f<count;f+=stride){
        float t=float(f)/(count-1);
        const float local=t;
        // Na vinheta, duas tomadas mais curtas. As letras passam por trás das cristas.
        if(live)t=pro?.06f+.61f*t:.19f+.40f*t;
        const float rise=fade(local*3.7f);
        float size=pro?(.55f+.20f*local):(.185f+.08f*local+.45f*fade((local-.77f)*4.5f));
        float midY=(pro?.375f:.45f)+.1f*(1-rise);
        float ratio=pro?5.75f:1.06f;
        float pace=t+.15f*sinf(3.141593f*(t-.3f))+.12f;
        float zc=pro?11+13*t:6.8f+12.2f*pace;
        float xc=pro?(-4.4f+7*t+.72f*sinf(t*6)):(track(zc+.045f)*.984f);
        float yc=pro?2.87f+.57f*cosf(t*5):.41f+1.45f*(1-fade(t*3.2f))+2.86f*fade((t-.6f)*2.5f)+.08f*sinf(t*11);
        float yaw=pro?.6f-.92f*t:atanf((track(zc+1.24f)-xc)*.72f)*(.64f+.25f*fade(t*3))*(1-.94f*fade((t-.59f)*3.1f));
        float tilt=pro?-.041f*sinf(6*t):-.070f*sinf(t*10)*sinf(3.14159f*t);
        float horizon=pro?.23f+.18f*t:.265f+.16f*fade(t*3.3f)+.09f*fade((t-.71f)*4);
        float focus=h*(.98f+.13f*fade((t-.64f)*3.3f));
        float daylight=pro?.77f+.21f*t:.42f+.49f*fade((t-.4f)*1.66f);
        #pragma omp parallel for schedule(static)
        for(int i=0;i<w;i++){
            float u=(i-w*.5f)/focus,dx=sinf(yaw)+u*cosf(yaw),dz=cosf(yaw)-u*sinf(yaw);
            float horizonY=h*horizon+(i-w*.5f)*tilt;
            int y=h-1;
            auto draw=[&](int j,Color c,float depth){
                if(live){
                    float U=.5f+(i-w*.5f)/(size*w);
                    float V=.5f+(j-h*midY)*ratio/(size*w);
                    if(U>=0&&V>=0&&U<1&&V<1){
                        float ink=glyph[int(511*V)*2048+int(2047*U)]/255.f;
                        float mask=fade((depth-(pro?4.2f:1.4f))*1.85f);
                        float opacity=mask*ink*rise*(pro?fade((1-local)*7.f):1);
                        Color fill=pro?Color{248,248,239}:Color{255,128,52};
                        c=c*(1-opacity)+fill*(opacity*(1-.2f*V));
                    }
                }
                float vignette=1-.24f*square((i-.5f*w)/(.5f*w))-.17f*square((j-.5f*h)/(.5f*h));
                float gain=vignette*(.97f+.03f*rand2(i,j));
                byte_t* outp=&out[3*(i+j*w)];
                outp[0]=clamp(c.r*gain,0.f,255.f);outp[1]=clamp(c.g*gain,0.f,255.f);outp[2]=clamp(c.b*gain,0.f,255.f);
            };
            for(float d=.09f;d<52&&y>=0;d+=min(.044f,.0052f+.0015f*d)){
                float x=xc+dx*d,z=zc+dz*d;
                float tx=x*K+NX/2,tz=(z+2)*K;
                int ix=int(tx),iz=int(tz);
                if(ix<11||ix>=NX-11||iz<11||iz>=NZ-11)break;
                const Point* a=&land[iz*NX+ix];
                float fx=tx-ix,fz=tz-iz;
                auto mix4=[&](float Point::*key){
                    return lerp1(lerp1(a[0].*key,a[1].*key,fx),lerp1(a[NX].*key,a[NX+1].*key,fx),fz);
                };
                float alt=mix4(&Point::h);
                int top=max(0,int(ceilf(horizonY+focus*(yc-alt)/d)));
                if(top>y)continue;
                float dist=fabsf(x-lerp1(center[iz],center[iz+1],fz));
                float mist=expf(-1.55f*alt)*(.27f+.68f*noise(x*.5f,z*.47f-.25f*t));
                float fog=1-expf(-d*(.073f+.17f*mist));
                float sun=expf(-3.6f*fabsf(u+yaw*.54f))*daylight;
                float bounce=mix4(&Point::exposure)*(.57f+.42f*alt);
                Color rock=Color{3,10,17}+Color{32,75,97}*bounce+Color{61,24,4}*(sun*bounce);
                float high=fade((d-6)*.044f);
                Color air=Color{18,60,87}*(.8f+.25f*daylight+.21f*mist)+Color{189,73,22}*(high*sun)+Color{37,37,40}*high;
                Color c=rock*(1-fog)+air*fog;
                float wisp=fade((noise(.7f*x,.76f*z+.7f*t)+.4f*noise(2*x,2*z+.4f*t)+.25f*noise(7*x,6*z+.7f*t)-.50f)*1.42f);
                float mistBand=expf(-square((alt-.41f-.28f*wisp)*2.7f))*fade(d*.55f);
                c=c+Color{51,91,112}*(mistBand*wisp*.29f*(1-high));
                if(dist<1.6f&&z<34){
                    float speed=pro?-.16f:1;
                    float streak=1+.21f*cosf(z*10-38*t*speed);
                    float r=dist*.89f,soft=.002f+d/focus*.68f;
                    float light=mix4(&Point::light)+streak*(2.2f*expf(-square((r-.012f)/(.005f+soft)))*(.01f/(.008f+soft))+.8f*expf(-r*19)+.25f*expf(-r*4));
                    c=c+Color{252,114,28}*(light*expf(-.11f*d))+Color{0,46,67}*(sat(light-1.25f)*expf(-.1f*d));
                }
                for(;y>=top;--y)draw(y,c,d);
            }
            for(;y>=0;y--){
                float a=atanf(u)+yaw*.54f,b=(horizonY-y)/focus;
                Color skyColor=clouds(a-.02f*t,b);
                draw(y,skyColor*(.55f+.54f*daylight)+Color{13,27,42}*((1-daylight)*.54f),52);
            }
        }
        fwrite(out.data(),1,out.size(),stdout);
    }
}
