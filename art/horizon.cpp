// Offline accretion disc study for the homepage. Lengths are relative to the
// apparent shadow. The lensed top and bottom images use separate magnification.
#define VISTA_LIBRARY
#include "vista.cpp"

double flow(double radial,double angle) {
  double x=radial*10.7,y=angle*3.45;
  double curl=fb(x*.92,y*.87,5,.58);
  double dust=fb(x*4+curl*3,y*1.63+curl*1.8,7,.6);
  double ribbon=fb(x*14+curl*5+dust*2,y*2+curl,5,.52);
  double jets=fb(x*5+curl*1.6,angle*11,5,.64);
  // Turbulent filaments shear faster along the inner edge of the disc.
  double filaments=fb(x*31+curl*5+dust*4,angle*8+jets*3,4,.54);
  return .38*curl+.71*dust+.39*ribbon+.21*jets+.19*filaments;
}
V plasma(double r,double a,double beam,double thickness){
  double grain=flow(r,a);
  double whorl=.37+.79*sq(grain);
  double hot=pow(max(.0,1.65/(r+.51)),2.6);
  double line=(.10+pow(grain,5.1))*hot*beam*thickness;
  double temp=smooth((whorl*hot*beam-.23)*1.4);
  V tint=mix(V{206,47,16},V{255,121,57},smooth(grain-.28));
  return mix(tint,V{263,209,154},temp)*line;
}
V horizon(double x,double y){
  double d=hypot(x,y),a=atan2(y,x);
  // Approximate the weak-field 1/b deflection away from the hole.
  // Near the critical impact parameter the deflection diverges logarithmically.
  double gap=max(.0001,d-.982);
  double bend=.73/max(d,.982)+.32*log1p(.34/gap);
  double b=a+.056*bend;
  double sx=cos(b)*(d-bend),sy=sin(b)*(d-bend);
  double blaze=sq((d-1)*12);
  double dust=fb(sx*.71+73,sy*2.11+11,7,.61);
  V base=stars.at(.402+sx*.083,.409+sy*.088)*V{.48,.6,.8};
  V sky=V{1,3,7}+base*(.25+.76*dust)+V{18,31,53}*pow(dust,3);
  double left=.66+.62*sat(.39-.54*x);
  double glow=1/(1+sq(y*3.3))*.17+.54/(1+sq((d-1)*3.1));
  sky=sky+V{161,65,28}*(glow*sq(dust)*left);
  V col=sky*smooth((d-.982)*242);
  // Rear image of the disc rises above the shadow, then folds back under
  // the near edge. Each filament has a slightly different apparent height.
  double height=y<0?1.:.74;
  double r=hypot(x,y/height);
  double side=abs(y)/max(.01,d);
  double q=r-1.012;
  double radial=1+q*(1.45+.789*side);
  double beta=.37/sqrt(max(1.,r));
  double doppler=.23+pow(sqrt(1.-sq(beta))/(1+beta*x/max(1.,r)),2.45);
  if(q>0){
    double alpha=smooth(q*25.)*smooth((2.66-r)*.85);
    double intensity=(y<0?1.33:.65)*(.76+.31*side);
    col=col+plasma(radial,a,doppler,alpha*intensity);
    col=col+V{255,104,39}*(alpha*.28/(1+sq(q*4))*doppler);
  }
  // Foreground disc, seen nearly edge-on. The rotation axis is inclined
  // a few degrees so the approaching side spills across the photon ring.
  double mid=.21+.019*x-.072/(1+x*x);
  double z=(y-mid)/(.073+.013*abs(x));
  double radius=hypot(x,z);
  double f=1/(1+sq((d-1)*115));
  double ring=1/(1+blaze);
  col=col+V{254,125,55}*((.095*ring+2.05*f)*left);
  double horizon=1/(1+sq((d-1)*37));
  col=col+V{245,166,97}*(.16*horizon);
  double scatter=1/(1+sq((y-mid)*8))*(1.35/(1+.48*x*x))*left;
  col=col+V{195,97,42}*(.46*scatter);
  if(radius<9){
    double rad=sqrt(x*x+1.31*1.31+z*z);
    double angle=atan2(z,x+4.1)+.48*log(rad);
    V gas=plasma(rad-.32,angle,1.47*doppler+.34,smooth((9-radius)*.28));
    double mist=fb(x*3+z*.31,z*4.2,6,.64);
    col=col+gas*((.32+4.41*sq(mist))/(1+sq(z*.45)));
  }
  double spine=exp(-abs((y-mid)*77))*(1.48/(1+.46*x*x));
  col=col+V{248,161,89}*spine;
  double star=hypot((x+.91)*.65,(y-mid)*1.1);
  col=col+V{251,87,24}*(.82/(1+sq(star*4.78))+.49/(1+sq(star*19)));
  col=col+V{255,237,205}*(2.59*exp(-sq(star*47))+.35*exp(-abs(y-mid)*322-abs(x+.91)*2.4));
  double smoke=fb(x*1.73+4*dust,y*4+2*dust);
  double tendril=fb(x*4.7+6*smoke,y*10+2*dust);
  double red=pow(.5*smoke+.5*tendril,3)*max(0.,1.-abs(y*.71))*smooth((d-.96)*3.);
  col=col+V{209,46,8}*(red*(left+.21));
  return col;
}
int main(){
  int w=2240,h=1600;
  vector<unsigned char> img(w*h*4,255);
  #pragma omp parallel for schedule(dynamic,4)
  for(int j=0;j<h;j++)for(int i=0;i<w;i++){
    V p{};
    for(int k=0;k<3;k++){
      double u=(i+.5-w*.5+(k-1)*.313)/305;
      double v=(j+.5-h*.5+((k+1)%3-1)*.343)/305;
      double a=.285;
      p=p+horizon(u*cos(a)-v*sin(a),v*cos(a)+u*sin(a))*(1./3);
    }
    double grain=(rnd(j*w+i)-.5)*3.5;
    // Preserve the black point and gradually desaturate only the hottest gas.
    double spill=max(0.,p.r-291)*.155;
    p.g+=spill;p.b+=spill*.88;
    auto grade=[&](double v){return uint8_t(clamp(255*(1-exp(-v/234))+grain*.52,0.,255.));};
    int k=4*(j*w+i);img[k]=grade(p.r);img[k+1]=grade(p.g);img[k+2]=grade(p.b);
  }
  FILE *out=fopen("horizon","wb");fwrite(img.data(),1,img.size(),out);fclose(out);
}
