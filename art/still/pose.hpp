#pragma once
#include "stage.hpp"
// He has no anticipation or recovery pose. After the support is removed,
// the hips land first, the spine rolls down and the free wrist follows.
constexpr float cut=2.833333f;
struct Rig {
  V hip,shoulder,neck,crown;
  float back,tilt,drop,clock;
  bool seated;
  Rig(float t):clock(t),seated(t<cut){
    float u=max(0.f,t-cut),land=step(.27,.47,u);
    drop=sat(4.905f*u*u/.451f);
    float rebound=.016f*sinf(pi*sat((u-.305f)/.115f));
    hip={-.082f*drop-.053f*land,.547f-.451f*drop+rebound,0};
    back=.286f+.018f*step(0,2.75f,t)+1.205f*step(.015,.457,u)+.012f*sinf(37*u)*land*expf(-14*max(0.f,u-.44f));
    V up=spin(Y,back),front=spin(X,back);
    shoulder=hip+up*.49f-front*.023f;
    neck=shoulder+up*.093f+front*.003f;
    tilt=back+.54f+.06f*step(.7,2.7,t)+.11f*step(0,.15,u)-.68f*step(.18,.46,u);
    crown=neck+spin(Y,tilt)*.112f;
    crown.y=max(crown.y,.106f+.02f*sinf(pi*sat((u-.36f)/.13f)));
  }
  struct Chain {V root,joint,end;};
  Chain leg(float sign)const{
    float u=clock-cut;
    V h=hip+Z*(sign*.092f);
    float reach=step(.018,.56,u);
    float extent=mix(sign>0?.448f:.725f,.868f,reach);
    V ankle={h.x+extent,.083f+.034f*sinf(reach*pi),sign*(.157f+.071f*reach)};
    V d=ankle-h;float r=len(d);
    V knee=h+d*.5f+unit(cross(Z,d))*sqrtf(max(0.f,.44f*.44f-r*r*.25f));
    return {h,knee,ankle};
  }
  Chain arm(float s)const{
    float u=clock-cut;
    V upper=shoulder+Z*(s*.184f);
    float fall=step(.001,.47f,u+(s>0?0:.023f));
    // Stop the sweep at contact without shortening the bones.
    float elbowAngle=mix(s>0?-1.67f:-1.45f,-.222f,fall);
    if (upper.y<.359f) elbowAngle=max(elbowAngle,-asinf(sat((upper.y-.052f)/.307f)));
    V elbow=upper+turn(elbowAngle)*.307f+Z*(s*(.076f+.023f*fall));

    float release=step(.12,.58,u+(s>0?0:.064f));
    float knock=.021f*sinf(pi*sat((u-.281f)/.155f));
    float wristAngle=max(mix(s>0?-1.19f:-.85f,-.098f,release),-asinf(clamp((elbow.y-.038f-knock)/.259f,-1.f,1.f)));
    V wrist=elbow+turn(wristAngle)*.259f+Z*(s*(.012f+.055f*release));
    return {upper,elbow,wrist};
  }
};

Camera shot(float t,bool portrait,const Rig&r){
  auto f=[&](float a,float b){return step(a,b,t);};
  // Long lens from behind the shoulder. Keep a sliver of the window
  // between the chin and the far jamb, including in portrait.
  if(t<1.62f){
    float m=f(-.5,1.99);
    V at={portrait?.142f:.009f,.75f,0};
    V eye={mix(-1.18f,-.52f,m),.73f-.18f*m,3.1f-.25f*m};
    return {eye,at,(portrait?2.93f:1.94f)-.215f*m,-.013f+.017f*m};
  }
  if(t<2.58f){
    float m=f(1.34,2.87);
    V at=r.crown+V{.021f,-.054f,0};
    return {at+V{-.23f+.52f*m,-.354f,1.44f},at,(portrait?.79f:.59f)-.10f*m,.042f-.06f*m};
  }
  if(t<3.42f){
    float u=f(cut,3.41);
    V target={.077f-.143f*u,.699f-.292f*u,0};
    V eye={-.62f-.35f*u,.445f-.113f*u,3.04f};
    return {eye,target,portrait?3.15f+1.13f*u:1.79f-.27f*u,.016f-.047f*u};
  }
  float m=f(3.34,6.56),kick=expf(-15.f*(t-3.42f))*sinf(54.f*(t-3.42f));
  V target={-.168f,.151f+.13f*m,.03f};
  V eye={-1.97f-.51f*m,.161f+.13f*m+.031f*kick,1.57f+.63f*m};
  return {eye,target,portrait?3.31f+.4f*m:1.02f+.36f*m,.021f*(1-m)-kick*.018f};
}
