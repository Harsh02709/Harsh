// First Light | A solar limb seen through the dust plane of a ringed moon.
// g++ -O3 -fopenmp -std=c++17 art/corona.cpp -o /tmp/corona
// /tmp/corona | ffmpeg -v error -f rawvideo -pix_fmt rgb24 -s 1536x1536 -i - -frames:v 1 -quality 90 public/folio/corona.webp
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <random>
namespace {
constexpr int size=1536;
constexpr double pi=3.141592653589793;
unsigned char image[size][size][3];
double field[256][256];
double sat(double v){return std::clamp(v,0.,1.);}
double curve(double v){v=sat(v);return v*v*(3-2*v);}
double mix(double a,double b,double t){return a+(b-a)*t;}
double noise(double u,double v){
  int a=floor(u),b=floor(v);
  auto row=[&](int k){return mix(field[k&255][a&255],field[k&255][(a+1)&255],curve(u-a));};
  return mix(row(b),row(b+1),curve(v-b));
}
double fbm(double x,double y,int n=6){
  double sum=0,w=.51;
  for(int i=0;i<n;i++){
    sum+=w*noise(x,y);
    x=x*2.03+9.7;y=y*2.05+3.1;w*=.52;
  }
  return sum;
}
struct RGB {
  double r,g,b;
  RGB operator+(RGB c) const{return {r+c.r,g+c.g,b+c.b};}
  RGB operator*(double k) const{return {r*k,g*k,b*k};}
};
RGB radiance(double x,double y){
  const double r=hypot(x,y),d=r-1,theta=atan2(y,x);
  const double light=-x*.782-y*.623,phase=light/std::max(.001,r);
  const double edge=exp(-std::abs(d)*114);
  const double sun=hypot(x+.782,y+.623);
  const double frost=curve(.21-phase*1.5+.33*sin(4*theta));
  const RGB amber{1.,.45,.145},ice{.13,.65,1.},white{1.,.88,.67};
  const RGB color=amber*(1-frost)+ice*frost;
  RGB c{0,0,0};
  if(d>-.03){
    // Sample in polar coordinates so the plasma rises along magnetic
    // streamers. The cool limb crosses the opposite side of the disc.
    const double h=std::max(d,0.);
    const double a=theta*12;
    const double swirl=fbm(x*4,y*4);
    const double curl=fbm(a+swirl*2,h*11+swirl*.9);
    const double v=a+(.37+1.4*h)*(curl-.48)+.65*sin(h*3+theta*4)*h;
    const double stream=fbm(v*7,h*7);
    const double dust=fbm(v*37,h*24);
    const double rays=fbm(v*.87,h*.4);
    const double hot=pow(.5+.499*phase,5);
    const double power=(.19+.92*hot+.34*frost)*(.18+2.3*rays*rays);
    const double filaments=exp(3.5*(stream-.5)+1.6*(dust-.5)+1.2*(curl-.5));
    const double glow=.29*exp(-h*3.7)+.68*exp(-h*16)+1.35*exp(-h*69);
    c=c+color*(power*filaments*glow*curve(1+d*260));
    // Thin flares that loop back onto the photosphere.
    if(h<.22&&d>0){
      double loops=0;
      for(int j=0;j<4;j++){
        double u=theta*(19+j*5)/pi+j*13.911+.065*curl+.03*stream;
        double k=floor(u);
        double t=u-k;
        double strength=noise(k*13.72,j*8.9);
        double band=h-(.012+.129*pow(strength,4))*pow(sin(pi*t),.78)*(.5+curl);
        loops+=pow(strength,3)*exp(-std::abs(band)*380)*dust;
      }
      c=c+color*(loops*1.65);
    }
    c=c+color*((.46+2.6*hot+.87*frost)*edge*(.72+stream));
    c=c+white*((.19+hot+frost*.37)*exp(-std::abs(d)*390));
  }
  if(d<0)c=c+color*((.03+.3*pow(.5+.5*phase,7))*exp(d*8)+.19*exp(d*58));
  // Low sun behind the limb, and a much colder patch of forward scatter.
  c=c+RGB{1,.49,.18}*(.020/(.009+sun*sun)*exp(-sun*1.5));
  c=c+white*(.06/(.00025+sun*sun)*exp(-sun*32));
  c=c+RGB{.2,.5,.94}*(.16*exp(-hypot(x-.61,y-.8)*5));
  return c;
}
}
int main(){
  std::mt19937 rng(2709);
  for(auto &row:field)for(auto &v:row)v=std::generate_canonical<double,20>(rng);
  #pragma omp parallel for schedule(dynamic)
  for(int j=0;j<size;j++)for(int i=0;i<size;i++){
    double x=(i+.5-size*.5)/(size*.21875),y=(j+.5-size*.5)/(size*.21875);
    auto c=radiance(x,y);
    const double falloff=curve((2.27-hypot(x,y))*1.9);
    double light[]={c.r,c.g,c.b};
    for(int k=0;k<3;k++)image[j][i][k]=255*falloff*pow(1-exp(-light[k]),.78)+.5;
  }
  fwrite(image,1,sizeof image,stdout);
}
