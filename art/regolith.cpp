// Build the lunar set and its no-GL projection. Run in a temporary folder.
// g++ -O3 -std=c++17 -fopenmp regolith.cpp -o bake && ./bake
// magick -size 2561x1153 -depth 8 rgb:rock.rgb -quality 79 regolith.webp
// magick -size 3000x680 -depth 8 rgba:surface.rgba -quality 81 shelf.webp
#include <algorithm>
#include <cstdint>
#include <cmath>
#include <cstdio>
#include <vector>
using namespace std;
constexpr int W=2561,H=1153,SW=3000,SH=680;
double sq(double x){return x*x;}
double sat(double x){return clamp(x,0.,1.);}
double ramp(double a,double b,double t){double x=sat((t-a)/(b-a));return x*x*(3-2*x);}
double rand01(unsigned x){x^=x>>16;x*=0x7feb352dU;x^=x>>15;x*=0x846ca68bU;x^=x>>16;return x/4294967296.;}
double n(double x,double z){
  int a=floor(x),b=floor(z);
  x=ramp(0,1,x-a);z=ramp(0,1,z-b);
  unsigned i=a+b*12959U;
  return (rand01(i)*(1-x)+rand01(i+1)*x)*(1-z)+(rand01(i+12959)*(1-x)+rand01(i+12960)*x)*z;
}
double craters(double x,double z,double scale){
  x/=scale;z/=scale;
  unsigned k=int(floor(x))+int(floor(z))*3307U;
  double r=.08+.28*rand01(k+89);
  double a=x-floor(x)-.36-.28*rand01(k),b=z-floor(z)-.36-.28*rand01(k+76);
  double d=(a*a+b*b)/(r*r);
  if(d>2.1)return 0.;
  return scale*r*((min(1.,d)-1.)*.27+.089*exp(-12.*sq(d-1))+.03*exp(-26*d));
}
double terrain(double x,double d){
  double a=x/d,z=log(d/6.);
  // Separate the near bench from a half-buried impact basin and its far rim.
  double bench=ramp(.72,.18,z+.19*n(3*a,11*z)+.124*ramp(.04,.4,-a));
  double key=exp(-sq((a+.13)*1.38));
  double h=-.238-.079*key+.082*ramp(.9,2.62,z)-.024*z;
  double rock=1.,p=0.,amp=.54,X=a*5+z*.42+10,Z=z*3+3;
  for(int i=0;i<10;i++){
    double r=1-abs(2*n(X,Z)-1);
    rock=r*r*min(1.,.29+1.97*rock);
    p+=rock*amp;
    double next=X*1.91+Z*.62;Z=Z*1.91-X*.62;X=next; amp*=.506;
  }
  double ridge=ramp(.6,1.88,z)*(.072+.054*(1.-key)+.041*n(a*7,z*2));
  h+=ridge*(.57+p)+.041*p;
  double crater=craters(x,d,1.25)+craters(x,d,.31)+craters(x,d,.086);
  double terrace=-.236+.018*a+.024*p-.71*sq(min(0.,z))-.09*sq(max(0.,z))-.074*ramp(.06,.61,-a)
    +.0023*n(x*20,d*20)+.0014*n(x*62,d*57)+.002*n(72*a+17*z,21*z);
  h=h*(1-bench)+bench*terrace+crater/d;
  // Level only the patch directly under both soles.
  h+=(-.218*6./d-h)*ramp(.48,.275,hypot(x,d-6));
  return h*d;
}
vector<float> relief(W*H);
vector<unsigned char> rock(W*H*3),image(SW*SH*4);
double at(int i,int j){return relief[clamp(i,0,W-1)+clamp(j,0,H-1)*W];}
double depth(double v){return 3.15*exp(4.65*v);}
double span(double u){return 3.15*(u-.5);}
double sample(double x,double z){
  int i=(x/z/3.15+.5)*(W-1),j=log(z/3.15)/4.65*(H-1);
  return at(i,j);
}
int main(){
  #pragma omp parallel for
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){
    double d=depth(j/double(H-1));
    relief[i+j*W]=terrain(span(i/double(W-1))*d,d);
  }
  FILE *out=fopen("relief.bin","wb");
  for(int j=0;j<H;j+=6)for(int i=0;i<W;i+=8){
    unsigned h=round(65535*sat(.5+at(i,j)/depth(j/double(H-1))));
    fputc(h&255,out);fputc(h>>8,out);
  }
  fclose(out);
  #pragma omp parallel for
  for(int j=0;j<H;j++)for(int i=0;i<W;i++){
    double d=depth(j/double(H-1)),x=span(i/double(W-1))*d,y=at(i,j);
    double dx=(at(i+1,j)-at(i-1,j))*(W-1)/(2*3.15*d);
    double dz=(at(i,j+1)-at(i,j-1))*(H-1)/(2*4.65*d)-dx*x/d;
    double length=sqrt(1+dx*dx+dz*dz);
    double sun=sat((.264+.428*dx-dz*.865)/length);
    double shadow=1,sky=0;
    for(double t=.0038*d;t<d*2.;t*=1.246){
      double b=(sample(x-.428*t,d+.865*t)-y)/t;
      shadow=min(shadow,ramp(.319,.16,b));
    }
    for(int k=2;k<=64;k*=2){
      double curve=(at(i+k,j)+at(i-k,j)-2*y)*.81+(at(i,j+k)+at(i,j-k)-2*y)*.23;
      sky+=clamp(curve*120/(k*d),-.23,.45);
    }
    double ao=clamp(.79-.46*sky,.19,1.12);
    double grain=rand01(i+j*W);
    double detail=.69+.16*n(x*9,d*8)+.28*grain+.23*n(x*38,d*42);
    double dust=.61+.31*n(x*.48,d*.49)+.22*n(x*1.9,d*3.3);
    double light=ao*pow(sun,.68)*(.073+.927*shadow)*detail*dust;
    double fill=ao*detail*(.48+.52/length)*dust;
    double haze=ramp(8,215,d),glow=exp(-sq((x/d+.17)*3.9));
    double color[]={14*fill+206*light,21*fill+165*light,32*fill+129*light};
    double mist[]={49+96*glow,54+47*glow,73+21*glow};
    for(int k=0;k<3;k++)rock[3*(i+j*W)+k]=clamp(color[k]*(1-.65*haze)+mist[k]*haze*.66,0.,255.);
  }
  // Project from the high resolution relief into the same frustum as WebGL.
  #pragma omp parallel for
  for(int i=0;i<SW;i++){
    int u=round(i*double(W-1)/(SW-1)),bottom=SH;
    for(int j=0;j<H;j++){
      double v=.5-at(u,j)/(.84*depth(double(j)/(H-1)));
      int top=j?clamp(int((v-.32)*1000),0,SH):SH;
      for(int t=top;t<bottom;t++){
        int p=4*(i+t*SW);
        for(int k=0;k<3;k++)image[p+k]=rock[3*(u+j*W)+k];
        image[p+3]=255;
      }
      bottom=min(bottom,top);
    }
  }
  out=fopen("rock.rgb","wb");fwrite(rock.data(),1,rock.size(),out);fclose(out);
  out=fopen("surface.rgba","wb");fwrite(image.data(),1,image.size(),out);fclose(out);
}
