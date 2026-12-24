// Offline advection of the Jupiter albedo into two continuous cloud decks.
// UV coordinates are angular turns and pole-to-pole latitude fractions.
#define VISTA_LIBRARY
#include "vista.cpp"

V storm(double lon,double lat,int type) {
  double u=lon,v=lat,polar=sin(pi*lat);
  // Elliptical vortices trap filaments at shearing jet boundaries.
  for(int i=0;i<42;i++){
    U seed=7119*type+i*7;
    double y=i<2?.39+.23*i:.13+.74*rnd(seed+1);
    double r=i<2?.059:.007+.024*rnd(seed+2);
    double dy=(v-y)/r;
    if(abs(dy)>2.4)continue;
    double x=i<2?.114+.476*i+.23*type:rnd(seed+3);
    double dx=remainder(u-x,1.)/(.77*r);
    double q=dx*dx+dy*dy;
    if(q>6.)continue;
    double a=(i%2?1:-1)*(2.4+1.8*rnd(seed+5))*exp(-q*1.53);
    double c=cos(a),s=sin(a);
    u+=r*.77*(dx*(c-1)-dy*s);v+=r*(dy*(c-1)+dx*s);
  }
  double t=u*2*pi, x=12*cos(t)+28*type, y=2.7*sin(t)+v*100;
  double p=fb(x*.54,y*.73,7,.57),q=fb(x+3*p,y-3*p,7,.59);
  double n=fb(x*1.7+q*4,y*1.51-7*p,6,.54);
  double wind=sin(v*46+type)*.014+cos(73*v)*.013;
  double U=u+.15*type+wind+polar*(.024*(p-.49)+.013*(n-.5));
  double Y=v+polar*((type?.07:.036)*(q-.49)+.013*(n-.49)+.011*sin(36*v+type));
  V gas=jove.at(U,Y);
  V b=jove.at(.27+u+wind,.95-Y*.92);
  gas=mix(gas,b,(type?.46:.24)*smooth(.19+1.8*(p-.31)));
  double l=.31*gas.r+.58*gas.g+.11*gas.b;
  double streak=fb(x*3+9*q,y*3-8*n,6,.65);
  double shear=(streak-.49)*39+(n-.49)*44+(q-.49)*26;
  double a=smooth((l-86+shear)/154);
  V deck=mix(V{49,50,61},V{243,239,224},a);
  if(type)deck=mix(V{23,38,53},V{215,224,222},a);
  V pigment=gas+V{-l,-l,-l};
  V color=deck+pigment*(type?.52:1.08);
  return color+V{1,1,1}*(.26*shear+(rnd(int(lon*2048)+int(lat*1024)*2048)-.5)*5);
}
int main(){
  for(int type=0;type<2;type++){
    vector<unsigned char> data(2048*1024*4,255);
    #pragma omp parallel for
    for(int y=0;y<1024;y++)for(int x=0;x<2048;x++){
      V col=storm((x+.5)/2048,(y+.5)/1024,type);
      int k=4*(2048*y+x);
      data[k]=clamp(col.r,0.,255.);data[k+1]=clamp(col.g,0.,255.);data[k+2]=clamp(col.b,0.,255.);
    }
    FILE* f=fopen(type?"cirrus":"jets","wb");fwrite(data.data(),1,data.size(),f);fclose(f);
  }
  puts("jets\ncirrus");
}
