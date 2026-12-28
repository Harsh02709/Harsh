// Offline colour and light for the loading screen. NASA/Juno PIA23606
// is a visual reference. Sources and licence for the maps are in NOTICE.
// Run tools/approach.mjs to bake. No runtime shaders or extra GL context.
#define VISTA_LIBRARY
#include "vista.cpp"

namespace {
V sample(const Map& map,double u,double v) {
  double a=u*map.w-.5,b=v*map.h-.5;
  auto read=[&](int i,int j){return map.at((floor(a)+i+.5)/map.w,(floor(b)+j+.5)/map.h);};
  return mix(mix(read(0,0),read(1,0),a-floor(a)),mix(read(0,1),read(1,1),a-floor(a)),b-floor(b));
}

// Track a point through neighbouring bands of east- and west-going jets.
// Small eddies are generated in longitude/latitude, never in screen space.
V gas(double u,double v) {
  double x=(u-.367)*2048,y=(v-.613)*1024;
  double r=hypot(x/44.,y/23.);
  double a=atan2(y*1.91,x)-2.8*exp(-.86*r*r);
  double X=44*r*cos(a),Y=23*r*sin(a);
  double s=fb(X*.04,Y*.068,6),t=fb(.027*X+4*s,.064*Y-2*s,6);
  double q=fb(.089*X+3*t,.25*Y+4*s,6);
  double k=fb(.19*X+5*q,.6*Y+8*t,6,.61);
  double veil=.55*(s-.5)+.55*(t-.5)+.34*(q-.5)+.14*(k-.5);
  double jet=1-smooth((abs(v-.52)-.18)*13);
  double dx=veil*(15+10*jet),dy=((s-.5)*3+(t-.5)*4+(q-.5)*2+(k-.5)*.58)*(1+jet*.42);
  V c=sample(jove,u+dx/2048,v+dy/1024);
  double l=(c.r+2*c.g+c.b)/4.;
  double deep=smooth((l-86+veil*64)/154.);
  V body=mix(V{35,44,61},V{251,240,216},deep)+(c+V{-l,-l,-l})*1.37;
  double detail=(k-.5)*28+(q-.5)*43+(t-.5)*37;
  V cloud=body+V{detail,detail,detail}*(.55+.45*jet);
  if(r<1.55){
    double spiral=sin(47*r+a*3+s*11+11*q+6*k);
    double d=r+veil*.135+(k-.5)*.052;
    V spot=mix(V{125,41,19},V{253,143,62},sat(.43+veil*1.48+spiral*.13+detail*.011));
    spot=spot+V{33,19,11}*(exp(-sq((d-.45)*9))-.45*exp(-sq(d*7)));
    V wall=mix(V{74,57,54},V{255,237,192},sat(.53+1.89*veil+spiral*.12+.013*detail));
    cloud=mix(mix(spot,wall,smooth((d-.88)*10)),cloud,smooth((d-1.)*2.7));
  }
  return cloud;
}

V jupiter(double x,double y){
  y/=.945;
  double r=hypot(x,y),z=sqrt(max(0.,1-r*r));
  double sun=-.805*x-.55*y+.22*z;
  double scatter=pow(sat(.5-.409*x-.279*y),3.);
  V air{112,179,237};
  if(r>=1)return air*(scatter*(.66*exp((1-r)*320)+.155*exp((1-r)*48)));
  const double latitude=.382;
  double u=.414+atan2(x,z*cos(latitude)-y*sin(latitude))/(2*pi);
  double v=.5+asin(clamp(y*cos(latitude)+z*sin(latitude),-1.,1.))/pi;
  V base=gas(u,v);
  // The shading is evaluated on the spheroid before camera roll. Graze
  // the upper atmosphere with a forward lobe and cool the long paths.
  double day=.5*(sun+sqrt(sun*sun+.008));
  double normal=pow(day,.72)*(.59+.58*pow(z,.42));
  V night=V{1,3,7}+base*V{.018,.036,.071};
  V c=night+base*V{1.117,1.03,.975}*normal;
  c=mix(c,air,(.48*pow(1-z,3)+.3*exp(-z*2.5))*scatter);
  c=c+V{194,229,253}*((.54*exp((r-1)*166)+.28*exp((r-1)*26))*scatter);
  // A second satellite just outside the shot casts a soft penumbra.
  double shadow=hypot((x+.51)*1.045,y+.29);
  return c*(1-.92*(1-smooth((shadow-.022)*58)));
}

V satellite(double x,double y){
  double r=hypot(x,y),z=sqrt(max(0.,1-r*r));
  if(r>=1)return {};
  double light=-.805*x-.55*y+.22*z;
  V m=sample(rock,.327+atan2(x,z)/(2*pi),.5+asin(y)/pi);
  return V{1,2,5}+m*(V{.04,.065,.12}+V{1.13,1.04,.89}*pow(sat(light),.8));
}

V space(double x,double y){
  double u=.69+x*.153-y*.078,v=.52+y*.23+x*.08;
  V c=stars.at(u,v);
  return V{1,3,7}+c*V{.52,.68,.89}*(.45+1.45*smooth((c.b-10)/100.));
}
void renderPlate(const char* file,int width,int height,V (*shade)(double,double),bool transparent){
  vector<unsigned char> pixels(width*height*4);
  #pragma omp parallel for schedule(dynamic)
  for(int j=0;j<height;j++)for(int i=0;i<width;i++){
    const double x=((i+.5)/width-.5)*2.2,y=((j+.5)/height-.5)*2.2;
    V c=shade(x,y);
    double alpha=1;
    if(transparent){
      double d=hypot(x,y/(shade==jupiter?.945:1.));
      alpha=shade==jupiter?exp(-max(0.,d-1.)*39)*smooth((1.10-d)*22):smooth((1-d)*150);
    }
    double grain=(rnd(i+j*width)-.5)*3.9;
    int k=4*(j*width+i);
    for(double f:{c.r,c.g,c.b}){
      double val=f/max(.001,alpha)+grain;
      if(val>231)val=255-24*exp((231-val)/24.);
      pixels[k++]=clamp(val+.5,0.,255.);
    }
    pixels[k]=alpha*255+.5;
  }
  FILE *out=fopen(file,"wb");
  if(!out||fwrite(pixels.data(),1,pixels.size(),out)!=pixels.size())exit(1);
  fclose(out);
}
}
int main(){
  renderPlate("corona",2048,2048,jupiter,true);
  renderPlate("transit",448,448,satellite,true);
  renderPlate("deep-field",1600,1120,space,false);
}
