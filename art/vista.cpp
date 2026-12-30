// Offline panorama and title shot. Build with tools/vista.mjs.
// No browser dependencies or downloads. All colours in display units.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>
using namespace std;
using U = uint32_t;
constexpr double pi=3.141592653589793;
double sat(double x){return clamp(x,0.,1.);}
double sq(double t){return t*t;}
double smooth(double x){x=sat(x);return x*x*(3-2*x);}
struct V{
  double r,g,b;
  V operator+(V q) const{return {r+q.r,g+q.g,b+q.b};}
  V operator*(double t) const{return {r*t,g*t,b*t};}
  V operator*(V t) const{return {r*t.r,g*t.g,b*t.b};}
};
template<class T>T mix(T a,T b,double t){return a*(1-t)+b*t;}
double rnd(U x){
  x^=x>>16;x*=0x7feb352d;x^=x>>15;x*=0x846ca68b;x^=x>>16;
  return x/4294967296.;
}
double N(double x,double y){
  U a=int(floor(x)),b=int(floor(y)),k=a+93197*b;
  double s=smooth(x-floor(x)),t=smooth(y-floor(y));
  return mix(mix(rnd(k),rnd(k+1),s),mix(rnd(k+93197),rnd(k+93198),s),t);
}
double fb(double x,double y,int oct=8,double decay=.55){
  double sum=0,amp=1-decay;
  for(int n=0;n<oct;n++){
    sum+=N(x,y)*amp;amp*=decay;
    double X=x*1.671+y*1.21;
    y=y*1.671-x*1.21+41;x=X;
  }
  return sum;
}
struct Map{
  int w,h;
  vector<unsigned char> p;
  Map(const char *name,int x,int y):w(x),h(y),p(w*h*4){
    FILE *f=fopen(name,"rb");
    if(!f||fread(p.data(),1,p.size(),f)!=p.size())exit(1);
    fclose(f);
  }
  int idx(double x,double y)const{return 4*(int((x-floor(x))*w)%w+clamp(int(y*h),0,h-1)*w);}
  V at(double x,double y)const{int k=idx(x,y);return {double(p[k]),double(p[k+1]),double(p[k+2])};}
};
Map stars("milky-way",3200,1600),jove("jupiter",2048,1024),rock("moon",1536,768),rings("rings",2048,125);
V galaxy(double u,double v){
  // Reorient the equatorial band and add two scales of filamentary dust.
  double a=u*2*pi,x=cos(a)*4+11,y=sin(a)*4+v*13;
  double d=(v-.5)*9+.86*sin(a*3+.5)+.3*cos(a*7);
  double n=fb(x*1.4,y*1.5),m=fb(x+9*n,y*.67+1.9*n,9,.61);
  double h=fb(x*4+6*m,y*3-3*n,9,.64);
  double gas=exp(-sq(d+1.8*(n-.5))*.81)*pow(m*2,4.5);
  double dark=exp(-sq(d*2-3*n+1.4))*sat(2.55*h-.7);
  V base=stars.at(u+.148,v+.085*sin(3*a+.5)*sin(pi*v));
  V hue=mix(V{12,40,76},V{116,55,29},smooth(.43+.44*sin(5*a-12*v)+.41*cos(10*a)));
  V sky=V{2,5,12}+base*V{.84,.96,1.26}*(.85+1.35*max(0.,(base.r-18)/120));
  return (sky+hue*(gas*h*h*2.1))*(1-.87*dark);
}
V sun(double x,double y,double spread){
  double r=hypot(x,y),a=atan2(y,x);
  double rays=(.1+.9*sq(N(102*a,4)))*(.25+.75*N(27*a,7));
  return V{255,94,28}*(spread/(1+sq(r*7))+1.44/(1+sq(r*29)))+
    V{255,185,102}*((3+4*rays)/(1+sq(r*73))+.34*exp(-abs(y)*410-abs(x)*4))+
    V{255,240,205}*(3*exp(-sq(r*128))+.69*exp(-abs(y)*1150-abs(x)*7));
}
V planet(V sky,double X,double Y,double R,double angle,bool lunar=false){
  double x=(X*cos(angle)-Y*sin(angle))/R,y=(X*sin(angle)+Y*cos(angle))/R;
  double b=lunar?1:.937;
  double d=hypot(x,y/b),z=sqrt(max(0.,1-d*d));
  double light=-.995*x-.12*y-.36*z;
  double rim=exp(-abs(d-1)*40);
  V air{255,175,96};
  if(d<=1){
    double lon=.63+atan2(x,z)/(2*pi),lat=.5+asin(clamp(y/b,-1.,1.))/pi;
    V base=(lunar?rock:jove).at(lon,lat);
    double k=.52+.55*N(x*487,y*654)+.19*N(x*37,y*72);
    if(!lunar){
      double f=fb(lon*43,lat*64,6);
      base=jove.at(lon,lat+(f-.5)*.017);
      base=mix(V{19,49,71},V{255,197,136},sat((base.g-64)/153+.2*(f-.5)));
      base=base*(.83+.22*fb(x*8,y*100,6)+.09*N(x*8,y*920));
      double ringShadow=smooth((y-z*.216+.36)*40)*smooth((.042-y+z*.216)*50);
      base=base*(1-ringShadow*.63);
    }else base=base*k;
    V lit=base*(pow(sat((light+.14)*1.06),.68)*1.29);
    V dim=base*V{.035,.07,.124}+V{1,3,7};
    sky=dim+lit+V{19,57,93}*(pow(1-z,4)*sat(.2-light));
  }
  sky=sky+air*(rim*max(.0,light)*.63+exp(-abs(d-1)*210)*1.8*max(.025,light));
  if(lunar)return sky;
  double yRing=y/.218,r=hypot(x,yRing);
  if(r>=1.09&&r<2.25&&(d>1||yRing*.976>z)){
    double t=(r-1.09)/1.16;
    double alpha=rings.p[rings.idx(t,.55)+3]/255.;
    double shade=1-smooth(x*12)*smooth((1-hypot(y-.12*x,.97*yRing-.36*x))*7)*.92;
    double dust=.67+.38*N(1224*r,0)+.25*N(290*r,0);
    V particles=rings.at(t,.55)*mix(V{1.8,1.46,1.22},V{.74,.89,1.18},smooth(.4+.4*x));
    sky=mix(sky,particles*(shade*dust),sat(alpha*1.42));
  }
  return sky;
}
double ridge(double x,double z){
  double valley=1-.82*exp(-sq((x/z+.30)*4));
  double v=fb(x*1.36+13,z*2.5,9,.57);
  double stone=abs(fb(x*5+8,z*12,7,.61)-.48);
  double cliff=pow(sat((v-.28)*2.15),2.2)*.22*valley;
  double crag=pow(sat((fb(x*3.7,z*5.9,10,.56)-.23)*1.8),3)*.091;
  double near=smooth((1.46-z)*4);
  return .196+.068*v+.037*stone+crag+.086*near*smooth((z-.2)*6) + cliff*smooth((z-1.4)*2.6)+.039*(z-1);
}
V title(double u,double v){
  double x=(u-.5)*16/9,y=v-.5;
  V c=galaxy(.358+x*.23,.51+y*.38);
  c=c+V{22,57,90}*exp(-sq((v-.62-.1*x)*3));
  c=planet(c,x-.488,y+.092,.28,.42);
  c=planet(c,x-.052,y+.267,.036,.14,true);
  c=planet(c,x-.831,y-.067,.054,.17,true);
  c=c+V{184,88,46}*exp(-sq((v-.769)*14)-sq((x-.20)*2.3));
  return c+sun(x-.178,y-.107,.49);
}
void render(int w,int h,bool hero){
  vector<unsigned char> img(w*h*4);
  auto set=[&](int i,int j,V c){
    double grain=(rnd(j*w+i)-.5)*2.6;
    auto film=[&](double t){return uint8_t(clamp((t<190?t:190+65*(1-exp(-(t-190)/65)))+grain,0.,255.));};
    int f=(j*w+i)*4;img[f]=film(c.r);img[f+1]=film(c.g);img[f+2]=film(c.b);img[f+3]=255;
  };
  #pragma omp parallel for schedule(dynamic,8)
  for(int i=0;i<w;i++){
    double u=(i+.5)/w;
    int top=h;
    if(hero){
      // Scan the height field front to back along each camera ray.
      double X=(u-.5)*16/9-.44;
      for(double z=.16;z<8;z*=1.00134){
        double x=X*z,H=ridge(x,z);
        int j=max(0,int(h*(.695+(.44-H)/z)));
        if(j>=top)continue;
        double e=.001*z;
        double nx=(ridge(x-e,z)-H)/e,nz=(ridge(x,z-e)-H)/e;
        double diffuse=sat((.26-.62*nx+.73*nz)/sqrt(1+nx*nx+nz*nz));
        double warm=exp(-sq((X+.26)*2.3));
        double density=1-exp(-.44*max(0.,z-1.35));
        double grain=.53+.8*N(x*1280,z*1870);
        V terrain=V{4,6,10}+V{18,26,38}*(grain*(.2+sat(1+nx+.1*nz))*.66)+
          mix(V{93,127,164},V{237,160,93},warm)*((.12*diffuse+pow(diffuse,2.5))*grain);
        V fog=mix(V{23,46,77},V{211,119,69},warm);
        V c=mix(terrain,fog,density);
        while(top>j)set(i,--top,c);
      }
    }
    for(int j=0;j<top;j++){
      double v=(j+.5)/h;
      set(i,j,hero?title(u,v):galaxy(u,v));
    }
  }
  FILE *file=fopen(hero?"vista":"cosmos","wb");fwrite(img.data(),1,img.size(),file);fclose(file);
}
#ifndef VISTA_LIBRARY
int main(int argc,char**argv){
  render(2560,1440,true);
  if(argc==1)render(3200,1600,false);
}
#endif
