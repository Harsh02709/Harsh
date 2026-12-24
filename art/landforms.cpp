// Offline height-field renderer. Each column walks a camera ray from near
// to far, using a projected elevation horizon to reject hidden surfaces.
#define VISTA_LIBRARY
#include "vista.cpp"
#include <string>
struct Site {
  const char* name;
  V zenith,horizon,sun,ground;
  double water,relief,sunHeight;
};
Site sites[]={
  {"mare",  {1,3,9},   {36,54,83},    {246,224,197},{102,105,113},-1,.36,.27},
  {"dunes", {26,34,54},{255,158,83},  {255,184,100},{195,99,45},  -1,.35,.405},
  {"ice",   {1,10,27}, {45,112,135},  {138,218,237},{104,151,170},.105,.88,.25},
  {"ocean", {1,8,21},  {87,130,159},  {255,223,170},{32,48,65},   .164,.36,.421},
  {"lava",  {7,4,8},   {136,48,28},   {255,97,39},  {65,52,49},   .116,.65,.31},
  {"forest",{5,22,34}, {161,192,174}, {255,223,165},{47,79,55},   .093,.81,.256},
  {"opal",  {6,4,24},  {162,110,127}, {255,198,187},{99,77,113},  .093,1.1,.284},
  {"halo",  {6,10,25}, {247,168,93},  {255,224,160},{145,94,75},  .14,.84,.345},
  {"basalt",{21,20,30},{211,119,76},  {241,159,110},{146,71,40},  -1,.63,.325},
  {"ridge", {1,3,11},  {155,119,106}, {243,161,118},{76,88,110},  -1,1.1,.48},
  {"salt",  {3,9,29},  {239,149,114}, {255,188,144},{132,105,103},.123,.47,.444},
  {"tundra",{5,14,28}, {109,159,175}, {235,235,211},{88,112,114}, .104,.75,.27}
};
struct Landscape {
  int id;
  Site site;
  double sunX,sunY,seed;
  Landscape(int i):id(i),site(sites[i]),sunX(.74+.092*sin(53*i)),sunY(site.sunHeight),seed(31.6*i+1.52){}
  double mountain(double x,double z) const {
    // Ridged multifractal erosion with a wide glacial trough down the centre.
    double u=x*1.17+seed,v=z*.86+seed,s=0,gain=.47,weight=1;
    double slope=id==6?1.4:1.;
    for(int j=0;j<9;j++){
      double a=1-abs(N(u,v)*2-1);
      a=a*a*weight;
      weight=sat(a*2.6);
      s+=gain*a;
      double q=u*1.81+v*1.02;
      v=v*1.81-u*1.02+127;u=q;
      gain*=.535;
    }
    return pow(s,1.24)*slope;
  }
  double height(double x,double z) const {
    if(id==1){
      double n=fb(x*2,z*1.7,5),u=z*5+x*1.8+n*3.8;
      return .028+(.044+.107*n)*pow(.5+.5*cos(u-.69*sin(u)),1.55)
        +.12*smooth((z-2)*.57)*mountain(x,z)+.003*N(x*34,z*47);
    }
    double m=mountain(x,z);
    double gap=1.-.79*exp(-sq((x/z-.18+.17*sin(z))*3.1));
    double ground=.01+.105*fb(x*4+seed,z*4,7,.62);
    double hills=site.relief*smooth((z-1.7)*.56)*gap*(1.+.094*z)*m;
    if(id==8)hills*=.58+.48*smooth((m-.31)*33);
    if(id==5)hills+=smooth((m-.12)*6)*.036*N(x*190,z*148);
    if(id==0){
      for(int i=0;i<5;i++){
        double q=(i+1)*2.18,r=.41+.18*i;
        double d=hypot(x+cos(q)*r*3,z-(.9+i*.81))/r;
        ground+=r*.134*(.46*exp(-sq((d-1)*5))-max(0.,1-d*d));
      }
    }
    return ground+hills+.067*m;
  }
  V sky(double u,double v) const {
    double x=(u-sunX)*1.778,y=v-sunY,r=hypot(x,y);
    double fade=smooth((v+.06)*1.94);
    V col=mix(site.zenith,site.horizon,pow(fade,2.1));
    double light=1/(1+sq(6*r));
    V star=galaxy(.37+u*.31+.263*id,.254+.376*v);
    col=col+star*((id==0||id==9?.89:.38)*(1-fade));
    // Sculpt an illuminated companion above the valley.
    if(id==7||id==0||id==6||id==11){
      double a=id==7?.76:id==0?.78:.82;
      double b=id==7?.165:.186;
      double radius=id==7?.258:id==0?.14:id==6?.081:.054;
      V body=planet(col,(u-a)*1.778,v-b,radius,.29,id!=7);
      col=mix(col,body,.91-.65*fade);
    }
    if(id==2||id==11){
      double arch=.115+.099*sin(5*u)+.107*u+.022*sin(14*u+.17)+.018*N(30*u,seed);
      double k=v-arch;
      double f=exp(-abs(k)*(k>0?55:12));
      col=col+V{44,214,143}*(f*(.24+.77*N(u*297+v*13,0))*(1-fade));
    }
    if(id!=0){
      double den=fb(u*4.4+seed,v*14,8,.59);
      double curl=fb(u*9+seed+den*3,v*35+den*4,8,.57);
      double cloud=smooth((curl*.72+.28*den-.447)*4)*(.39+fade*.61);
      V haze=mix(site.horizon,site.sun,light)*(.1+.78*den+.33*light);
      col=mix(col,haze,cloud*(id==9?.25:.78));
    }
    return col+site.sun*((id==9?.21:.39)*light+.6/(1+sq(37*r))+1.75*exp(-sq(r*84)))+V{255,244,226}*(2*smooth((.010-r)*1777));
  }
  V surface(double x,double z,double h,double dx,double dz,double u,double v) const{
    bool water=h<=site.water;
    double n=fb(x*9+seed,z*6,6,.63);
    double stone=rock.at(x*.63,z-floor(z)).g/128;
    double coarseness=N(1726*x,1731*z)*.3;
    double grain=.40+.32*stone+.2*n+coarseness;
    double slope=1/sqrt(1+dx*dx+dz*dz);
    double day=sat((dx*.53+dz*.78+.28)*slope);
    V base=site.ground;
    if(id==9||id==2||id==11||id==6){
      double snow=smooth((h*.65+.75*slope+.22*n-(id==2?.49:.85))*8);
      base=mix(base,V{201,220,231},snow);
    }
    // Long grazing shadows. Only evaluate blockers for samples facing the sun.
    if(day>.03&&!water){
      double shade=1;
      for(double q=.013;q<1.5;q*=2.07){
        double block=height(x+q*.53,z+q*.78)-h-q*.24;
        shade=min(shade,sat(.71-block*9/q));
        if(shade==0)break;
      }
      day*=.18+.82*shade;
    }
    double beam=exp(-sq((u-sunX)*6));
    V lit=base*(V{.135,.176,.254}*(.54+.57*slope)+site.sun*((.42+beam*.73)*day/218.))*grain;
    if(water){
      // Reflected skylight, fine wind ripples and the solar glitter path.
      double chop=N(x*63+seed,z*746);
      double ripple=(n-.5)*.024+(chop-.5)*.012;
      double glitter=exp(-sq((u-sunX+ripple)*(28+chop*48)));
      V re=mix(site.horizon,site.zenith,sat((v-.48+ripple)*2.3));
      lit=re*(.23+.25*chop+.20*n)+site.sun*(glitter*.92*sq(chop));
      if(id==2||id==10)lit=lit+site.ground*(.21*grain*(1-n));
      if(id==3)lit=lit+V{0,184,236}*(smooth((chop-.67)*4)*smooth((n-.42)*5)*.7);
      if(id==7)lit=mix(site.horizon,V{219,200,186},n)*(.55+.62*n);
      if(id==4){
        double f=smooth((fb(x*12,z*13,6,.61)+.28*chop-.52)*4);
        lit=V{54,13,5}+V{251,52,3}*f+V{123,174,52}*pow(f,8);
      }
    }
    if(id==4&&!water)lit=lit+V{163,26,3}*exp(-abs(h-site.water)*66);
    double mist=1-exp(-(.038+.078*n)*z*(id==0?.26:id==5?1.7:.88));
    V fog=mix(site.horizon,site.sun,beam*.58)*(.57+.32*beam);
    return mix(lit,fog,mist)+site.sun*(beam*.18*sat(z*.47));
  }
  void render(int w,int h){
    vector<unsigned char> img(w*h*4),depth(w*h*4,255);
    auto put=[&](int i,int j,V c,double z,bool water){
      double grain=(rnd(j*w+i)-.5)*2.4;
      auto film=[&](double t){return uint8_t(clamp((t<180?t:180+75*(1-exp(-(t-180)/75)))+grain,0.,255.));};
      int k=(j*w+i)*4;img[k]=film(c.r);img[k+1]=film(c.g);img[k+2]=film(c.b);img[k+3]=255;
      // Red stores inverse camera distance. Green masks moving liquid and gas.
      depth[k]=uint8_t(255*sat(.45/z));depth[k+1]=water?255:0;depth[k+2]=0;
    };
    #pragma omp parallel for schedule(dynamic,8)
    for(int i=0;i<w;i++){
      double u=(i+.5)/w,a=(u-.66)*1.778;
      int top=h;
      for(double z=.109;z<23;z*=1+1.35/h){
        double x=a*z,H=height(x,z);
        double projected=.463+(.267-max(H,site.water))/z;
        int row=max(0,int(projected*h));
        if(row>=top)continue;
        double e=z/h;
        double dx=(H-height(x+e,z))/e,dz=(H-height(x,z+e))/e;
        V col=surface(x,z,H,dx,dz,u,projected);
        while(top>row)put(i,--top,col,z,H<=site.water);
      }
      for(int j=0;j<top;j++)put(i,j,sky(u,(j+.5)/h),1e6,false);
    }
    FILE *f=fopen(site.name,"wb");fwrite(img.data(),1,img.size(),f);fclose(f);
    f=fopen((string(site.name)+"-z").c_str(),"wb");fwrite(depth.data(),1,depth.size(),f);fclose(f);
  }
};
int main(int argc,char**argv){
  int width=atoi(argv[1]);
  for(int i=0;i<12;i++){
    if(argc>2&&atoi(argv[2])!=i)continue;
    Landscape scene(i);scene.render(width,width*9/16);
    printf("%s\n",scene.site.name);fflush(stdout);
  }
}
