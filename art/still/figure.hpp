#pragma once
#include "pose.hpp"

void chair(Model& m){
  m.board({-.01,.432,0},{.22,.015,.218},Wood);
  for(float s:{-1.f,1.f}){
    float z=.20f*s;
    m.rod({-.272,0,z},{-.201,.45,z},.011,Metal);
    m.rod({.221,0,z},{.155,.433,z},.011,Metal);
    m.rod({.154,.411,z},{-.221,.411,z},.013,Metal);
    m.rod({-.19,.42,z},{-.319,.928,z},.012,Metal);
    m.rod({-.24,.19,z},{.19,.19,z},.006,Metal);
    for(float x:{-.272f,.221f})m.rod({x,0,z},{x,.028,z},.014,Shoe);
  }
  m.rod({-.261,.117,-.204},{-.261,.117,.204},.009,Metal);
  m.box({-.30,.847,0},V{.016,.004,0},V{-.019,.077,0},Z*.224,Wood);
}

// A tailored sweep. The twisting creases follow the centreline between
// joints. Pinching at the cuff keeps the silhouette sharp in backlight.
struct Ring{float t,rx,rz;};
void fabric(Model &m,V a,V b,Surface mat,initializer_list<Ring> rings,float k,int detail=28,V side=Z){
  Frame f=around(a,b,side);
  m.patch(detail,44,mat,[&](float t,float s){
    auto r=rings.begin()+1;while(r+1<rings.end()&&r->t<t)r++;
    Ring prev=*(r-1);float j=(t-prev.t)/(r->t-prev.t);
    float ang=s*2*pi;
    float wave=ang+.18f*sinf(t*6)+.12f*sinf(t*17+ang*3);
    float crease=powf(.5f+.5f*sinf(ang*9+t*17+1.9f*sinf(t*8+ang*2)),5);
    float folds=k*(.47f*sinf(wave*6+t*5)+.31f*cosf(ang*4-t*28)-.77f*crease+.6f*sinf(3*ang-t*4));
    V rib=f.u*(mix(prev.rx,r->rx,j)*cosf(ang))+f.w*(mix(prev.rz,r->rz,j)*sinf(ang));
    return mix(a,b,t)+rib*(1+folds);
  });
}
void hand(Model&m,V wrist,float s,float time){
  float release=step(.15f,.48f,time-cut+(s>0?0:.06f));
  float turnDown=mix(s>0?-1.36f:-.81f,-.096f,release);
  V dir=turn(turnDown),palm=spin(X,turnDown+pi/2);
  float roll=release*1.19f;
  V wide=palm*cosf(roll)+Z*(s*sinf(roll)),n=Z*(s*cosf(roll))-palm*sinf(roll);
  V center=wrist+dir*.049;
  center.y=max(.028f,center.y);
  m.orb({center,wide,dir,n},{.039,.057,.019},Skin);
  for(int i=0;i<4;i++){
    float length=(i==0?.07f:i==1?.081f:i==2?.073f:.06f);
    V p=center+wide*((1.5f-i)*.017f)+dir*.034;
    for(int j=0;j<3;j++){
      float curl=(j+1)*(.137f+i*.042f)*(1-.28f*release);
      V q=p+(dir*cosf(curl)-n*sinf(curl)+wide*((1.5f-i)*.044f))*length*(j==0?.455f:.278f);
      q.y=max(.009f,q.y);
      m.rod(p,q,.00865f-j*.00095f,Skin,.0078f-j*.00093f);
      m.ell(q,{.0078,.008,.0076},Skin,5);p=q;
    }
  }
  V base=center+wide*.023-dir*.008-n*.01,end=base+wide*.021+dir*.032;
  m.rod(base,end,.017,Skin,.012);
  m.rod(end,end+dir*.034-n*.008,.012,Skin,.008);
}
void shoe(Model&m,V ankle,float sign,float time){
  float r=step(.052,.51,time-cut);
  float toe=mix(.035f,.92f,r);
  V u=yaw(turn(toe),-.16f*sign*(1+r)),w=yaw(Z,-.16f*sign*(1+r)),v=cross(w,u);
  Frame f={ankle,u,v,w};
  // Elliptical sections along the shoe, with the flat of the sole clipped.
  auto form=[&](float t,float s,float lower){
    float a=s*pi*2;
    float y=.076f*(1-.49f*step(.29,.72,t))*sinf(a);
    y=max(-.057f,y-.025f*step(.41,.81,t));
    if(lower>0)y=-.063f+.008f*sinf(a);
    float width=sqrtf(max(0.f,1-powf(abs(2*t-1),4)));
    return f(t*.268f-.071f,y*width-.012f,.054f*width*cosf(a));
  };
  m.patch(24,24,Shoe,[&](float t,float s){return form(t,s,0);});
  m.patch(24,24,Seam,[&](float t,float s){return form(t,s,1);});
  for(int i=0;i<4;i++){
    float x=.044f+.014f*i,y=.047f-.009f*i;
    m.rod(f(x,y,-.035),f(x+.003,y,.035),.0028,Metal);
  }
}
void head(Model&m,const Rig&r){
  V center=r.crown;
  float twist=.29f+.19f*r.drop;
  auto axis=[&](V p){return spin(yaw(p,twist),r.tilt);};
  Frame f={center,axis(X),axis(Y),axis(Z)};
  m.orb(f,{.096,.113,.083},Skin,24);
  m.orb({f(.032,-.047,0),f.u,f.v,f.w},{.069,.076,.071},Skin);
  m.orb({f(.099,-.012,0),f.u,f.v,f.w},{.019,.021,.015},Skin);
  m.orb({f(-.009,-.017,.079),f.u,f.v,f.w},{.015,.031,.009},Skin);
  m.orb({f(-.013,.023,0),f.u,f.v,f.w},{.104,.112,.094},Hair,24);
  // Sickle-shaped tapered locks with individually placed roots. A small
  // inertial lag in the tips, no facial movement.
  float flutter=.002f*sinf(r.clock*4)+.021f*sinf(pi*step(.03,.54,r.clock-cut));
  for(int i=0;i<231;i++){
    float a=jitter(i)*pi*2,h=jitter(i,7),l=jitter(i,31);
    float front=cosf(a),offset=.056f*step(-.44f,.61f,front)-.011f*step(.4f,-.5f,front);
    float flick=jitter(i,53);
    float rootY=.028f+.105f*h;
    V rad=f.u*cosf(a)+f.w*sinf(a),tangent=f.u*(-sinf(a))+f.w*cosf(a);
    V root=center+rad*(.079f-.077f*h)+f.v*rootY;
    V ctrl=center+rad*(.127f-.062f*h*h)+f.v*(rootY+.031f)+tangent*((l-.5f)*.067f);
    V tip=center+rad*(.066f+.071f*h-.035f*h*h+.016f*l)+f.v*(-.066f+.156f*h+offset*(1-h)-.031f*l)+tangent*(.083f*(flick-.44f));
    tip=tip+f.v*(flutter*(.4f+.6f*l));
    if(i%7==0)tip=tip+rad*(.01f+flick*.018f)+f.v*(.037f*flick);
    if(i%13==0)tip=tip+f.v*(.063f*h)-f.u*.036f;
    m.patch(8,5,Hair,[&](float t,float s){
      V p=bezier(root,ctrl,tip,t);
      float taper=(.007f+.016f*l)*(1-t*t);
      p=p+(tangent*cosf(s*pi*2)+rad*(.49f*sinf(s*pi*2)))*taper;
      p.y=max(.003f,p.y);return p;
    });
  }
}
void character(Model&m,const Rig&r){
  if(r.seated)chair(m);
  V h=r.hip,b=r.shoulder,up=spin(Y,r.back),front=spin(X,r.back);
  m.orb({h,front,up,Z},{.097,.096,.166},Pants);
  m.rod(b,r.crown,.066,Skin,.053);
  m.orb({r.neck,front,up,Z},{.064,.076,.063},Skin);
  fabric(m,h-up*.009,b+up*.058,Shirt,{{0,.106,.165},{.024,.116,.176},{.09,.117,.181},
    {.22,.098,.154},{.47,.111,.16},{.72,.126,.173},{.865,.107,.199},{.937,.086,.184},{1,.064,.076}},.063,52);
  fabric(m,h-up*.008,h+up*.015,Hem,{{0,.11,.174},{.4,.113,.176},{1,.116,.179}},.045,4);
  // Two asymmetric leaves of a turned-down polo collar.
  for(float side:{-1.f,1.f}){
    m.patch(18,7,Hem,[&](float t,float s){
      float a=side*(.1f+t*(pi-.1f));
      V aroundNeck=front*cosf(a)+Z*sinf(a);
      float point=step(.45,.04,t)*step(.0,.105,t);
      return r.neck+aroundNeck*(.068f+s*(.037f+.023f*point))-up*(.007f+s*(.059f+.067f*point));
    },false);
  }
  for(int i=0;i<3;i++)m.ell(b+front*(.11f+i*.008f)-up*(i*.039f+.016f),{.006,.006,.006},Seam);
  head(m,r);
  for(float s:{-1.f,1.f}){
    auto [a,e,w]=r.arm(s);
    V elbowTop=mix(a,e,.61f);
    fabric(m,elbowTop,e,Skin,{{0,.048,.047},{.72,.038,.037},{1,.037,.037}},.007,9);
    m.ell(e,{.039,.04,.038},Skin);
    fabric(m,e,w,Skin,{{0,.036,.037},{.275,.041,.039},{.7,.03,.027},{1,.022,.021}},.01,12);
    hand(m,w,s,r.clock);
    m.orb({a,front,up,Z},{.081,.067,.071},Shirt);
    V start=a+up*.051-Z*(s*.033f),end=mix(a,e,.72f);
    fabric(m,start,end,Shirt,{{0,.041,.038},{.118,.08,.071},{.27,.096,.086},{.64,.079,.078},{.96,.082,.083},{1,.068,.075}},.086,23);
    fabric(m,mix(start,end,.919f),end,Hem,{{0,.086,.089},{.6,.084,.089},{1,.08,.085}},.055,5);
    auto [q,k,g]=r.leg(s);
    fabric(m,q,k,Pants,{{0,.091,.085},{.25,.089,.086},{.66,.081,.079},{.86,.065,.066},{1,.066,.068}},.051,34);
    m.ell(k,{.067,.066,.068},Pants);
    fabric(m,k,g,Pants,{{0,.067,.066},{.34,.065,.066},{.71,.052,.052},{.9,.058,.054},{.98,.058,.056},{1,.051,.05}},.082,38);
    shoe(m,g,s,r.clock);
  }
}
