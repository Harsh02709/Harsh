// Moonrise. Fixed lens, 8 second exposure cycle. See films.md for inputs.
#include <cstdio>
#include <cmath>
#include <algorithm>
using namespace std;
constexpr int W=1920,H=1080,N=512,M=1536;
const float pi=3.14159265f;
unsigned char moon[M*M/2],wing[N*N*4],out[H][W][3];
struct RGB {
 float r,g,b;
 RGB operator+(RGB v)const{return {r+v.r,g+v.g,b+v.b};}
 RGB operator*(float a)const{return {r*a,g*a,b*a};}
};
RGB field[H][W];
float sat(float a){return clamp(a,0.f,1.f);}
float mixf(float a,float b,float x){return a+(b-a)*x;}
RGB mix(RGB a,RGB b,float x){return a*(1-x)+b*x;}
float smooth(float x){x=sat(x);return x*x*(3-2*x);}
float hash(int x,int y){
 unsigned n=unsigned(x)*1597334677u+unsigned(y)*3812015801u;
 n=(n^(n>>16))*2246822519u;n=(n^(n>>13))*3266489917u;
 return (n^(n>>16))*(1.f/4294967296.f);
}
float noise(float x,float y){
 int i=floor(x),j=floor(y);
 x=smooth(x-i);y=smooth(y-j);
 return mixf(mixf(hash(i,j),hash(i+1,j),x),mixf(hash(i,j+1),hash(i+1,j+1),x),y);
}
float fog(float x,float y,int n=8){
 float r=0,g=.53;
 for(int i=0;i<n;i++){
   r+=noise(x,y)*g;
   float v=1.65*x+1.26*y;y=1.65*y-1.26*x;x=v;g*=.49;
 }
 return r;
}
float mapAt(float x,float y){
 int i=floor(x),j=clamp(int(y),0,M/2-2);
 auto p=moon+j*M;
 int a=(i+M)%M,b=(i+1+M)%M;
 return mixf(mixf(p[a],p[b],x-i),mixf(p[a+M],p[b+M],x-i),y-j)/255.f;
}
float sq(float n){return n*n;}
constexpr float cx=.716,cy=.402,R=.329,water=.751;
RGB sky(float x,float y){
 float u=(x-cx)*W/H,v=y-cy,d=sqrt(u*u+v*v),delta=d-R;
 float h=exp(-abs(water-y)*6.f);
 float w=fog(x*3+10,y*4);
 float c=fog(x*6+w*2,y*9+2*w);
 float dust=fog(16*x+4*c,20*y+4*w);
 float cloud=pow(sat((c-.16f)*1.53f),3.f)*(.51f+.75f*dust);
 RGB col={3,7,15};
 col=col+RGB{7,29,50}*(h+w*.34f)+RGB{15,55,81}*(exp(-sq(d)*3.f)*(.4f+1.55f*cloud));
 col=col+RGB{42,85,110}*(cloud*(.08f+.65f*exp(-abs(v+u*.48f)*5.f)));
 for(int i=0;i<3;i++){
   float grid=7*(1<<i),xx=x*W/grid,yy=y*H/grid;
   int a=int(xx),b=int(yy);
   if(hash(a+37,b)>.85){
     float l=hash(b,a);
     float q=(sq(xx-a-hash(a,b))+sq(yy-b-hash(b+48,a)))*sq(grid);
     col=col+RGB{215,230,239}*((.08f+.85f*l*l*l)*exp(-q/(.25f+.53f*i)));
   }
 }
 RGB beam={116,168,182};
 float lighting=sat(.51f-.9f*u+v);
 col=col+beam*(lighting*(.36f*exp(-abs(delta)*13.f)+.48f*exp(-abs(delta)*116.f)));
 if(delta<0){
   float X=u/R,Y=v/R,Z=sqrt(max(0.f,1-X*X-Y*Y));
   float a=M*(.504f+atan2(X,Z)/(2*pi)),b=M*(.25f+asin(Y)/(2*pi));
   float tex=mapAt(a,b);
   float normal=mapAt(a-.8f,b+.57f)-mapAt(a+.8f,b-.57f);
   float light=sat(-.794f*X-.24f*Y+.548f*Z+.53f*normal);
   float rock=clamp((tex-.14f)*1.99f+normal*.72f+(dust-.5f)*.08f,.04f,1.f);
   RGB fill=RGB{4,11,22}+RGB{15,35,50}*(rock+.35f*v);
   RGB globe=fill+RGB{208,210,197}*(pow(light,.66f)*rock)+beam*(.23f*exp(delta*28.f));
   globe=globe+RGB{110,134,146}*(lighting*exp(420.f*delta));
   col=mix(col,globe,smooth(-delta*H));
 }
 // High cirrus crosses the terminator. Lower banks catch the last amber light.
 float layer=smooth((y-.38f)*3.75f)*(.23f+cloud*1.2f);
 float flare=exp(-abs(u+.26f)*4.f-abs(y-.684f)*19.f);
 col=mix(col,RGB{39,81,116}+RGB{86,114,122}*(c*.85f),sat(layer));
 col=col+RGB{255,119,48}*(flare*(.51f+.88f*cloud));
 // A single tilted orbit drawn in warm, finely scattered dust.
 for(int i=0;i<3;i++){
   float q=(v+.35f*u-.037f)*3.25f,r=sqrt(sq(u-.11f*v)+q*q);
   float z=abs(r-.645f-.007f*i);
   if(q>0||delta>=0)col=col+RGB{250,167,84}*((i?.2f:1.f)*(exp(-z*508.f)*.69f+.075f*exp(-z*54.f))*(.46f+dust));
 }
 for(int i=0;i<5;i++){
   float side=abs(x-.66f);
   float slope=pow(sat((side-.035f)*2.3f),1.2f);
   float stone=abs(fog(6*x+i*10,1+i*4,10)-.42f);
   float ridge=.669f+i*.021f-(.35f+stone)*(.135f+.39f*slope)*(.75f+.25f*cos(22*x+i));
   ridge+=.06f*exp(-sq((x-.65f)*6));
   if(y>ridge){
     float z=(y-ridge)*24;
     float rock=fog(x*183-y*47,y*27+7*i)+.13f*(fog(x*58+77*i,y*14)-.5f);
     float snow=sat((rock-.45f)*5.5f)*exp(-z*1.9f)*2.0f;
     RGB peak=RGB{3,7,13}+RGB{40,65,77}*(exp(-.55f*i)*(.61f+rock+snow))+RGB{88,51,32}*(flare*exp(-.4f*i));
     col=mix(peak,col,.19f*exp(-.57f*i)+.15f*h);
   }
 }
 return col;
}
int main(int argc,char**argv){
 if(argc!=3)return 1;
 FILE* map=fopen(argv[1],"rb"),*frames=fopen(argv[2],"rb");
 if(!map||!frames||fread(moon,1,sizeof(moon),map)!=sizeof(moon))return 2;
 #pragma omp parallel for schedule(dynamic)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++)field[j][i]=sky(i/float(W),j/float(H));
 for(int frame=0;frame<192;frame++){
   if(fread(wing,1,sizeof(wing),frames)!=sizeof(wing))return 3;
   float t=frame*pi/96.f,cs=cos(t),sn=sin(t);
   // A small blue butterfly follows the lunar limb, well behind the titles.
   float mx=cx+.112f*cos(t+.32f),my=.43f+.124f*sn+.028f*sin(t*3),width=.109f+.022f*cs;
   float roll=.46f*sin(t+.4f),co=cos(roll),si=sin(roll);
   #pragma omp parallel for
   for(int j=0;j<H;j++)for(int i=0;i<W;i++){
     float x=float(i)/W,y=float(j)/H,dx=(x-mx)*W/H,dy=y-my;
     RGB c=field[j][i];
     if(y>=water){
       float d=y-water;
       float wave=noise(x*105+1.1f*cs,900*y+sn*2)+.48f*noise(46*x-sn,386*y+cs*1.7f)-.74f;
       int k=clamp(int(H*(water-d*1.61f+(d+.02f)*wave*1.27f)),0,H-1);
       c=field[k][i]*(.65f+.27f*wave);
       c=c+RGB{224,139,67}*(exp(-sq((x-.59f)*12.f))*sat(wave*2-.57f)*exp(-d*9.f));
     }
     float fire=exp(-sqrt(dx*dx+dy*dy)*37.f);
     c=c+RGB{4,84,185}*fire;
     float haze=noise(x*14+cs*.5f,35*y+sn*.45f)*noise(x*22+sn,50*y);
     c=c+RGB{39,64,71}*(haze*exp(-abs(y-water)*18.f));
     // Scattered moving flecks in three focal planes
     for(int l=0;l<3;l++){
       float xx=x*W/(33+33*l)+.29f*cs,yy=y*H/(33+33*l)+.32f*sn;
       int a=int(xx),b=int(yy);
       float q=hash(a*13,b+29);
       if(q<.58f)continue;
       float r=sq(xx-a-.5f-.4f*sin(t+q*70))+sq(yy-b-.5f-.4f*cos(t+q*25));
       if(r<.04f)c=c+RGB{255,147,58}*((.14f+.86f*sq(cos(q*128+t)))*(exp(-r*2280.f)+.16f*exp(-r*106.f))*(.43f+fire*2.4f));
     }
     float sx=(.5f+(dx*co-dy*si)/width)*N,sy=(.5f+(dy*co+dx*si)/width)*N;
     if(sx>=3&&sy>=3&&sx<N-3&&sy<N-3){
       RGB wingLight={0,0,0};
       float opacity=0;
       for(int a=-2;a<=2;a++)for(int b=-2;b<=2;b++){
         auto p=wing+((int(sy)+a)*N+int(sx)+b)*4;
         float alpha=p[3]/(255.f*25);
         wingLight=wingLight+RGB{.58f*p[2],.83f*p[1]+.11f*p[0],1.17f*p[0]}*alpha;
         opacity+=alpha;
       }
       c=c*(1-opacity)+wingLight;
     }
     float vignette=1-.32f*sat(1.8f*(sq(x-.60f)+sq(y-.43f)));
     float grain=(hash(i,j)-.5f)*3;
     int a=0;
     for(float v:{c.r,c.g,c.b})out[j][i][a++]=clamp(v*vignette+grain,0.f,255.f);
   }
   fwrite(out,1,sizeof(out),stdout);
 }
}
