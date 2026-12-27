// Still. Original offline animation for Emptyness of the Darkness.
// Right-handed space, metres, Y up. All colours are linear until print().
#pragma once
#include <algorithm>
#include <cmath>
#include <vector>
#include <array>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
using namespace std;
constexpr float pi=3.14159265f;
float sat(float x){return clamp(x,0.f,1.f);}
float sq(float x){return x*x;}
float fade(float x){x=sat(x);return x*x*(3-2*x);}
float step(float a,float b,float x){return fade((x-a)/(b-a));}
float frac(float x){return x-floorf(x);}
float jitter(int a,int b=0){
  uint32_t n=uint32_t(a)*1597334677u+uint32_t(b)*3812015801u;
  n=(n^(n>>16))*2246822519u;n=(n^(n>>13))*3266489917u;
  return (n^(n>>16))*(1.f/4294967296.f);
}
template<class T>T mix(T a,T b,float x){return a+(b-a)*x;}
float noise(float x,float y){
  int i=floorf(x),j=floorf(y);float a=fade(x-i),b=fade(y-j);
  return mix(mix(jitter(i,j),jitter(i+1,j),a),mix(jitter(i,j+1),jitter(i+1,j+1),a),b);
}
struct V{
  float x=0,y=0,z=0;
  V operator+(V p)const{return {x+p.x,y+p.y,z+p.z};}
  V operator-(V p)const{return {x-p.x,y-p.y,z-p.z};}
  V operator*(V p)const{return {x*p.x,y*p.y,z*p.z};}
  V operator*(float s)const{return {x*s,y*s,z*s};}
  V operator/(float s)const{return *this*(1/s);}
  V operator-()const{return {-x,-y,-z};}
};
const V X={1,0,0},Y={0,1,0},Z={0,0,1},white={1,1,1};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
float len(V a){return sqrtf(dot(a,a));}
V unit(V a){return a/max(1.e-8f,len(a));}
V turn(float a){return {cosf(a),sinf(a),0};}
V yaw(V p,float r){return {p.x*cosf(r)+p.z*sinf(r),p.y,p.z*cosf(r)-p.x*sinf(r)};}
V spin(V p,float a){return {p.x*cosf(a)-p.y*sinf(a),p.x*sinf(a)+p.y*cosf(a),p.z};}
V bezier(V a,V b,V c,float s){return mix(mix(a,b,s),mix(b,c,s),s);}
struct Frame{
  V o,u=X,v=Y,w=Z;
  V operator()(float x,float y,float z)const{return o+u*x+v*y+w*z;}
  V at(V p)const{return (*this)(p.x,p.y,p.z);}
};
Frame around(V a,V b,V side=Z){
  V v=unit(b-a);if(abs(dot(v,side))>.985)side=X;
  V u=unit(cross(v,side));return {a,u,v,cross(u,v)};
}

enum Surface{Shirt,Hem,Pants,Shoe,Hair,Skin,Metal,Wood,Seam,Art,Veil};
struct Vertex{V p,n;};
struct Tri{int a,b,c;Surface mat;};
struct Model{
  vector<Vertex> vertices;
  vector<Tri> faces;
  template<class F>void patch(int rows,int cols,Surface mat,F point,bool loop=true){
    int start=vertices.size(),row=cols+1;
    for(int i=0;i<=rows;i++)for(int j=0;j<=cols;j++)
      vertices.push_back({point(float(i)/rows,float(j)/cols),{}});
    for(int i=0;i<=rows;i++)for(int j=0;j<=cols;j++){
      int o=start+i*row+j;
      V h=vertices[o+(j==cols?(loop?1-cols:0):1)].p-vertices[o+(j==0?(loop?cols-1:0):-1)].p;
      V v=vertices[o+(i<rows?row:0)].p-vertices[o-(i>0?row:0)].p;
      vertices[o].n=unit(cross(v,h));
      if(i<rows&&j<cols){
        faces.push_back({o,o+row,o+1,mat});faces.push_back({o+1,o+row,o+row+1,mat});
      }
    }
  }
  void orb(Frame f,V r,Surface m,int n=14){
    patch(n,n*2,m,[&](float t,float s){
      float a=(t-.5f)*pi,b=s*2*pi;
      return f(r.x*cosf(a)*cosf(b),r.y*sinf(a),r.z*cosf(a)*sinf(b));});
  }
  void ell(V center,V radii,Surface mat,int n=10){orb({center},radii,mat,n);}
  void rod(V a,V b,float r,Surface m,float end=-1,int n=10){
    Frame f=around(a,b);
    patch(1,n,m,[&](float t,float s){float k=mix(r,end>=0?end:r,t);
      return mix(a,b,t)+(f.u*cosf(s*2*pi)+f.w*sinf(s*2*pi))*k;});
  }
  void box(V o,V a,V b,V c,Surface mat){
    for(int i=0;i<3;i++){
      for(float d:{-1.f,1.f})patch(1,1,mat,[&](float t,float u){
        return o+c*d+a*(t*2-1)+b*(u*2-1);},false);
      V q=a;a=b;b=c;c=q;
    }
  }
  void board(V o,V half,Surface m){box(o,X*half.x,Y*half.y,Z*half.z,m);}
};

struct Camera{
  V eye,aim;float vertical,roll;
  Frame axes()const{
    V forward=unit(aim-eye),right=unit(cross(forward,Y)),up=cross(right,forward);
    V side=right*cosf(roll)+up*sinf(roll);
    return {eye,side,cross(side,forward),forward};
  }
};
