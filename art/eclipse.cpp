// The Crossing. Locked camera, with wind moving a volume of lit fog,
// circling birds and suspended ash in front of the portfolio matte.
// Input is one 1664 x 936 RGB24 frame. Output is ten seconds at 24 fps.
// See art/films.md for the two pipes and the runtime media budget.
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <random>

namespace {
constexpr int W=1664,H=936,frames=240,grid=4;
constexpr float tau=6.28318530718f;
using byte=unsigned char;
using RGB=byte[3];
RGB plate[H][W], image[H][W];
float lattice[32][32][32],fog[H/grid+1][W/grid+1];
std::mt19937 rng(37);
float random01(){return std::generate_canonical<float,20>(rng);}
float sat(float n){return std::clamp(n,0.f,1.f);}
float mix(float a,float b,float t){return a+(b-a)*t;}
float curve(float t){return t*t*(3-2*t);}
float smooth(float a,float b,float x){return curve(sat((x-a)/(b-a)));}
float noise(float x,float y,float z){
  int a=floorf(x), b=floorf(y), c=floorf(z);
  float u=curve(x-a),v=curve(y-b),w=curve(z-c);
  auto plane=[&](int j){
    auto row=[&](int i){
      auto r=lattice[j&31][i&31];
      return mix(r[a&7],r[(a+1)&7],u);
    };
    return mix(row(b),row(b+1),v);
  };
  return mix(plane(c),plane(c+1),w);
}
void atmosphere(float phase){
  const float t=phase*tau;
  // March six depth slices. Each layer moves by one full noise period
  // during the shot, with increasing angular speed towards the lens.
  #pragma omp parallel for
  for(int j=0;j<=H/grid;j++)for(int i=0;i<=W/grid;i++){
    float x=i*grid,y=j*grid,depth=0;
    for(int k=0;k<6;k++){
      float scale=.021f-.0025f*k;
      float u=x*scale-8*phase,v=y*scale*1.95f+.38f*sinf(t+k*.72f+x*.008f);
      float w=k*.56f+.42f*cosf(t);
      float density=.60f*noise(u,v,w)+.29f*noise(u*2,v*2,w*2)+.11f*noise(4*u,4*v,4*w);
      depth+=std::max(0.f,density-.425f);
    }
    fog[j][i]=1-expf(-depth*1.6f);
  }
  const float pulse=.55f+.30f*sinf(t)+.15f*sinf(3*t);
  #pragma omp parallel for
  for(int y=0;y<H;y++) for(int x=0;x<W;x++){
    int i=x/grid,j=y/grid;
    float u=float(x%grid)/grid,v=float(y%grid)/grid;
    float mist=mix(mix(fog[j][i],fog[j][i+1],u),mix(fog[j+1][i],fog[j+1][i+1],u),v);
    float dx=(x-881)*.005f,dy=(y-410)*.005f;
    float light=1/(1+dx*dx+dy*dy);
    float haze=smooth(450,720,y)*smooth(940,735,y)*smooth(190,825,x);
    // Keep the ledge and the figure sharply silhouetted against the bank.
    haze*=1-.96f*smooth(1120,1240,x)*smooth(465,690,y);
    float rays=(mist-.36f)*light*.19f;
    float veil=mist*haze*.32f;
    float glow=(pulse-.34f)*light*37+rays*260;
    for(int c=0;c<3;c++){
      float base=plate[y][x][c];
      float value=mix(base,190-32*c,veil)+glow*(1-.24f*c)*(.46f+base*.003f);
      image[y][x][c]=std::clamp(value+.5f,0.f,255.f);
    }
  }
}
void mark(float x,float y,float radius,float opacity,bool ember){
  float rr=radius*radius;
  for(int j=std::max(0,int(y-radius));j<=std::min(H-1,int(y+radius));j++)
  for(int i=std::max(0,int(x-radius));i<=std::min(W-1,int(x+radius));i++){
    float d=sat(1-((x-i)*(x-i)+(y-j)*(y-j))/rr);
    if(!d)continue;
    for(int c=0;c<3;c++){
      auto& p=image[j][i][c];
      p=byte(mix(p,ember?255-c*93:26-c*5,d*opacity));
    }
  }
}
struct Cinder {
  float x=random01(), y=random01(),z=.3f+random01()*2.6f, seed=random01()*tau;
  void draw(float time)const{
    float age=time+x-floorf(time+x),t=tau*age+seed;
    float opacity=sinf(age*tau*.5f)*(.5f+.45f*sinf(2*t+seed));
    float scale=1/(z+.125f*cosf(t));
    float px=(age-.5f)*340*scale+y*W,py=956-560*x-210*age*scale+scale*21*cosf(t*2);
    float radius=1.07f+.62f*scale;
    mark(px,py,radius*3,.11f*opacity,true);
    mark(px,py,radius,opacity*.89f,true);
  }
} embers[138];
void passage(float time){
  // Shallow bank with two articulated wing segments per side.
  for(int i=0;i<13;i++){
    float age=(time+i*.022f);age-=floorf(age);
    float t=age*tau,bank=.35f*sinf(t+i),beat=sinf(t*(22+i%6)+i);
    float z=1.4f+.24f*cosf(t)+i*.055f;
    float x=970+(age-.55f)*720/z, y=544+(sinf(i*51.f)*39-60*age+21*sinf(t)+i*4)/z;
    float shade=.69f*smooth(0,.23f,age)*smooth(1,.72f,age);
    float span=(10+i%5)/z;
    for(int side:{-1,1})for(int n=0;n<18;n++){
      float u=n/18.f;
      float v=bank*side*u-beat*u*.53f-.19f*sinf(tau*.5f*u)+u*u*.10f;
      mark(x+side*span*u,y+span*v,1.38f-.60f*u,shade,false);
    }
  }
  for(auto& c:embers)c.draw(time);
}
}
int main(){
  if(fread(plate,1,sizeof plate,stdin)!=sizeof plate)return 1;
  for(auto& plane:lattice)for(auto& row:plane)for(auto& n:row)n=random01();
  for(int i=0;i<frames;i++){
    float t=float(i)/frames;
    atmosphere(t);
    passage(t);
    if(fwrite(image,1,sizeof image,stdout)!=sizeof image)return 2;
  }
}
