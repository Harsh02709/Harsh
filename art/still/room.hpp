#pragma once
#include "figure.hpp"

// Light through a bank of windows overlooking the power lines at dusk.
const V warm={1,.405,.155},sun={.228,.159,-.961};
float glass(float x,float y){
  if(y<.075f||y>3.13f||abs(x)>6)return 0;
  float strip=abs(frac(x*.49f+.47f)-.5f);
  if(strip>.489f||abs(y-2.44f)<.021f||abs(y-.279f)<.014f)return 0;
  return 1;
}
float cloud(float x,float y){
  float a=noise(x,y)*.53f;
  a+=noise(x*2.4f+12,y*2.4f)*.268f;
  a+=noise(x*5.6f,y*6.3f)*.13f;
  a+=noise(x*12.4f,y*13.f)*.057f;
  a+=noise(x*28.f,y*27.f)*.025f;
  return a;
}
V evening(float x,float y,float t){
  float h=y-.09f;
  float r=hypotf(x-sun.x,y-sun.y);
  float sky=step(-.06,.42,h);
  V c=mix(V{1.04,.338,.117},V{.128,.136,.247},sky);
  float a=cloud(x*6+t*.012f,h*38-x*3);
  float b=cloud(x*2.83f,h*19+t*.021f);
  float edge=step(.47,.76,a*.64f+b*.36f);
  c=mix(c,mix(V{.302,.137,.14},V{.03,.046,.093},sky),edge);
  c=c+warm*(.119f*expf(-sq(8*(h-.03f)))*step(.37,.61,a));
  // Layered horizon, rooftops and a few isolated lit windows.
  for(int i=0;i<3;i++){
    float f=x*(24-i*5)+i*64,k=floorf(f),u=frac(f);
    float base=.041f-i*.031f+jitter(k,i)*.041f-.13f*sq(x-.35f);
    if(y<base+.006f*step(.23,.29,u)*step(.81,.8,u)){
      c=V{.218,.119,.134}*(1-.29f*i);
      if(frac(f*8)<.41&&frac(y*175)<.22&&jitter(floor(f*8),floor(y*175))>.82)c=c+warm*.31;
    }
  }
  float phase=frac(.87f*x+.27f);
  float line=.244f+.021f*x-.132f*phase*(1-phase);
  if(abs(y-line)<.00064f||abs(y-line-.013f)<.00043f||abs(y-line+.022f)<.00075f||
     abs(y-.146f-.06f*x-.143f*sq(phase-.5f))<.00054f)c=c*.226f;
  if((abs(frac(x*.87f+.77f)-.5f)<.005f&&y<.283f+.021f*x)||
    (abs(frac(x*.87f+.77f)-.5f)<.047f&&abs(y-.242f-.021f*x)<.003f))c=c*.17f;
  float dusk=.39f*expf(-3*r)+.56f*expf(-13*r);
  c=c+warm*dusk;
  c=c+V{1,.79,.4}*(step(.027f,.024f,r)*3.7f+.74f*expf(-32*r));
  return c;
}
void curtain(Model&m,float t){
  for(float sign:{-1.f,1.f}){
    m.patch(55,150,Veil,[&](float v,float u){
      float a=u*51+v*1.47f+sinf(t*1.76f+u*3+v*2)*v*2;
      float swell=sinf(v*2.1f)*(.62f+.36f*sinf(t*1.62f+v*2+sign*.7f+u*4));
      float x=sign*(.91f+u*2.03f+.82f*swell-.176f*v*v+.052f*sinf(a));
      float y=3.18f-3.10f*v+v*(.083f*swell+.02f*sinf(2*a)+.019f*sinf(u*12));
      float z=-2.52f+.517f*swell+.082f*cosf(a)+.054f*v*cosf(a*2+t*1.21f);
      return V{x,y,z};
    },false);
  }
}
void frame(Model&m){
  for(int i=-4;i<=4;i++){
    float x=(i-.47f)/.49f;
    m.board({x,1.58,-2.73},{.026,1.56,.055},Metal);
    m.board({x-.031f,1.58,-2.76},{.006,1.56,.022},Wood);
  }
  for(float y:{.074f,.28f,2.44f,3.10f})
    m.board({0,y,-2.76},{7,.017,.044},Metal);
  m.board({0,.045,-2.71},{7,.045,.128},Wood);
}
