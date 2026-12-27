#include "room.hpp"

// Rasterise the same triangles into a directional shadow map, the main
// lens and the mirror lens below the polished floor.
struct View{
  V o,side,up,dir;
  int w,h;float pixels;bool orthographic;
  V project(V p)const{
    p=p-o;float z=dot(dir,p);
    float s=pixels/(orthographic?1.f:z);
    return {.5f*w+dot(p,side)*s,.5f*h-dot(p,up)*s,z};
  }
};
struct Buffer{
  int w,h;
  vector<float> depth;
  vector<V> normal;
  vector<int> kind;
  Buffer(int w,int h):w(w),h(h),depth(w*h,100),normal(w*h),kind(w*h,-1){}
};
void raster(const Model& mesh,View lens,Buffer& out,bool shadow=false){
  vector<V> pts;pts.reserve(mesh.vertices.size());
  for(auto v:mesh.vertices)pts.push_back(lens.project(v.p));
  int w=out.w,h=out.h;
  for(auto tri:mesh.faces){
    if(shadow&&tri.mat==Veil)continue;
    V a=pts[tri.a],b=pts[tri.b],c=pts[tri.c];
    if(min({a.z,b.z,c.z})<.014f)continue;
    int left=max(0,int(ceilf(min({a.x,b.x,c.x})))),right=min(w-1,int(floorf(max({a.x,b.x,c.x}))));
    int top=max(0,int(ceilf(min({a.y,b.y,c.y})))),bottom=min(h-1,int(floorf(max({a.y,b.y,c.y}))));
    if(left>right||top>bottom)continue;
    V ab=b-a,ac=c-a;
    float d=ab.x*ac.y-ab.y*ac.x;
    if(abs(d)<1.e-9f)continue;
    float s=1.f/d;
    for(int y=top;y<=bottom;y++)for(int x=left;x<=right;x++){
      float u=((x-a.x)*ac.y-(y-a.y)*ac.x)*s;
      float v=((y-a.y)*ab.x-(x-a.x)*ab.y)*s;
      if(u<-.00001||v<-.00001||u+v>1.00001f)continue;
      float z=a.z+u*ab.z+v*ac.z;
      int idx=y*w+x;
      if(z>=out.depth[idx])continue;
      out.depth[idx]=z;
      if(!shadow){
        out.normal[idx]=unit(mesh.vertices[tri.a].n*(1-u-v)+mesh.vertices[tri.b].n*u+mesh.vertices[tri.c].n*v);
        out.kind[idx]=tri.mat;
      }
    }
  }
}
constexpr int mapSize=1248;
View shadowLens(){
  V z=-unit(sun),x=unit(cross(z,Y)),y=cross(x,z);
  return {V{0,.7,0}-z*4,x,y,z,mapSize,mapSize,mapSize/3.24f,true};
}
struct Set{
  float time;
  Rig r;
  Model mesh;
  View proj=shadowLens();
  Buffer shadows{mapSize,mapSize};
  Set(float time):time(time),r(time){
    character(mesh,r);raster(mesh,proj,shadows,true);
    curtain(mesh,time);frame(mesh);
  }
  float lit(V p)const{
    V v=proj.project(p);
    float k=0;
    int x=int(v.x),y=int(v.y);
    if(x<3||x>=mapSize-3||y<3||y>=mapSize-3)return 1;
    for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)k+=shadows.depth[(y+j)*mapSize+x+i]>v.z-.0055f;
    return k*.04f;
  }
  V material(V p,V n,V d,int kind,V sky)const{
    if(dot(n,d)>0)n=-n;
    float edge=powf(1.f-sat(-dot(n,d)),3.f);
    float lambert=dot(n,sun);
    const V blue={.13,.19,.32},red={1,.49,.23};
    if(kind==Veil){
      float transmit=abs(dot(n,sun));
      float hem=step(0,.031f,p.y-.118f);
      float stripe=.94f+.041f*sinf(100*p.x+49*p.z);
      V cloth=mix(V{.105,.079,.118},V{1,.586,.337},sq(transmit)*.71f)*stripe;
      return mix(cloth,sky,.34f*hem+.17f*transmit);
    }
    float key=lit(p);
    float floorBounce=step(-.04f,.33f,p.y);
    float top=sat(n.y*.46f+.55f);
    V surface=V{.038,.041,.059};
    float gloss=.1;
    switch(kind){
      case Hair:surface={.029,.023,.039};gloss=.23;break;
      case Shirt:surface={.84,.81,.765};gloss=.07;break;
      case Hem:surface={1,.986,.952};gloss=.12;break;
      case Pants:surface={.042,.051,.071};break;
      case Skin:surface={.27,.147,.117};break;
      case Shoe:surface={.029,.027,.035};gloss=.25;break;
      case Wood:surface={.28,.137,.075};gloss=.14;break;
      case Seam:surface={.16,.138,.133};break;
      case Metal:surface={.062,.07,.091};gloss=.48;break;
      default:break;
    }
    V base=surface*(blue*(.055f+top*.47f)+red*(.019f+.067f*(1-top)));
    float shade=step(-.13,.18,lambert);
    V light=red*(surface*(.14f*shade+1.27f*max(lambert,0.f))+
      white*(edge*gloss*(.19f+5.2f*shade)+.75f*gloss*powf(sat(dot(unit(sun-d),n)),25)));
    if(kind==Skin)light=light+V{.39,.047,.009}*edge;
    if(kind==Hair)light=light+V{1,.28,.066}*(.78f*shade*edge);
    return (base+light*key)*(.44f+.56f*floorBounce);
  }

  V backdrop(V eye,V d)const{
    float t=(eye.z+2.76f)/max(.001f,-d.z);
    V p=eye+d*t;
    if(p.y<0||p.y>3.13f||abs(p.x)>6)return V{.016,.014,.026};
    return evening(d.x/-d.z,d.y/-d.z,time);
  }
  V floorLight(V p,V d,V reflection)const{
    float x=p.x,z=p.z;
    float plank=frac(x*4.6f),row=floorf(x*4.6f),end=frac(z*.49f+jitter(row));
    float wood=noise(x*259+3*sinf(z*2+x*7),z*3.8f);
    float grain=.73f+.22f*noise(x*42,z*1.6)+.17f*wood+.10f*jitter(row,7);
    float joint=step(0,.008f,min(plank,1-plank))*step(0,.0017f,min(end,1-end));
    V point=p+sun*((z+2.76f)/-sun.z);
    float beam=glass(point.x,point.y)*lit(p);
    float fresnel=.15f+.68f*powf(1.f-abs(d.y),4);
    float reflect=sat(dot(sun,V{d.x,-d.y,d.z}));
    float spot=powf(reflect,95)*.4f+powf(reflect,460)*(.39f+.91f*wood);
    V c=V{.016,.019,.036}+warm*(.038f+beam*(.154f+.7f*spot));
    c=mix(c,reflection*(.53f+wood*.51f),fresnel*.86f);
    float contact=expf(-sq(p.z/.38f)-sq((x+.06f)/(.32f+1.07f*r.drop)));
    return c*grain*(.58f+.42f*joint)*(1-.76f*contact);
  }
};
using Film=vector<V>;
Film blur(Film pixels,int w,int h,int r){
  Film tmp(pixels.size());
  for(int pass=0;pass<2;pass++){
    for(int y=0;y<h;y++){
      V sum;
      for(int x=-r;x<=r;x++)sum=sum+pixels[y*w+max(0,x)];
      for(int x=0;x<w;x++){
        tmp[y*w+x]=sum/(2*r+1);
        sum=sum+pixels[y*w+min(w-1,x+r+1)]-pixels[y*w+max(0,x-r)];
      }
    }
    for(int x=0;x<w;x++){
      V sum;
      for(int y=-r;y<=r;y++)sum=sum+tmp[max(0,y)*w+x];
      for(int y=0;y<h;y++){
        pixels[y*w+x]=sum/(2*r+1);
        sum=sum+tmp[min(h-1,y+r+1)*w+x]-tmp[max(0,y-r)*w+x];
      }
    }
  }
  return pixels;
}

Film expose(const Set& stage,View lens,const Film& mirror={}){
  int w=lens.w,h=lens.h;
  Buffer pass(w,h);raster(stage.mesh,lens,pass);
  Film out(w*h);
  #pragma omp parallel for schedule(dynamic,8)
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){
    int i=y*w+x;
    V ray=lens.dir+(lens.side*(x-.5f*w)+lens.up*(.5f*h-y))/lens.pixels;
    float z=pass.depth[i];
    V d=unit(ray),p=lens.o+ray*z;
    if(mirror.empty()&&ray.y<=0)continue;
    V sky=stage.backdrop(lens.o,d),c=sky;
    if(!mirror.empty()&&ray.y<0&&p.y<0){
      V ground=lens.o-ray*(lens.o.y/ray.y);
      c=stage.floorLight(ground,d,mirror[(y/2)*(w/2)+x/2]);
    }else if(pass.kind[i]!=-1)c=stage.material(p,pass.normal[i],d,pass.kind[i],sky);
    float sunDist=sq(d.x-sun.x)+sq(d.y-sun.y);
    float shaft=sat((d.y+.24f)*1.71f);
    c=c+warm*(.047f*expf(-9*sunDist)+.094f*expf(-94*sunDist))*(.15f+.85f*shaft)*(pass.kind[i]<0?1.f:.43f);
    float haze=step(.36,6,z*len(ray))*.054f;
    out[i]=c+V{.291,.176,.199}*haze;
  }
  return out;
}

void printFrame(int w,int h,float t){
  Set stage(t);
  Camera cam=shot(t,w<h,stage.r);
  Frame f=cam.axes();
  float focus=len(cam.aim-cam.eye)*h/cam.vertical;
  View mainLens={f.o,f.u,f.v,f.w,w,h,focus,false};
  V flip={1,-1,1};
  View mirrorLens={f.o*flip,f.u*flip,f.v*flip,f.w*flip,w/2,h/2,focus/2,false};
  Film mirror=blur(expose(stage,mirrorLens),w/2,h/2,max(1,w/267));
  Film image=expose(stage,mainLens,mirror);
  Film hot(w*h/16);
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){
    V c=image[y*w+x];
    hot[y/4*(w/4)+x/4]=hot[y/4*(w/4)+x/4]+c*(.0625f*step(.32,1.46,c.x));
  }
  Film bloom=blur(hot,w/4,h/4,max(1,h/112));
  vector<unsigned char> output(w*h*3);
  float opacity=step(6.25f,5.62f,t);
  #pragma omp parallel for
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){
    int idx=y*w+x;
    float v=sq(float(x)/w-.5f)+sq(float(y)/h-.5f);
    V c=(image[idx]+bloom[(y/4)*(w/4)+x/4]*.29f)*(1.32f-1.88f*v);
    float seed=jitter(x,y)-.5f;
    auto grade=[&](float e){
      e=max(e-.004f,0.f);
      float film=(e*(2.51f*e+.03f))/(e*(2.43f*e+.59f)+.14f);
      return (unsigned char)(255*opacity*sat(sqrtf(film)+seed*.006f));
    };
    output[idx*3]=grade(c.x);output[idx*3+1]=grade(c.y);output[idx*3+2]=grade(c.z*1.04f);
  }
  fwrite(output.data(),1,output.size(),stdout);
}

int main(int argc,char**argv){
  if(argc<4){fprintf(stderr,"still width height [time ... | movie]\n");return 2;}
  int w=atoi(argv[1]),h=atoi(argv[2]);
  if(w<64||h<64||w%4||h%4||w>4096||h>4096)return 2;
  if(argv[3][0]=='m'){
    for(int i=0;i<150;i++)printFrame(w,h,i/24.f);
  }else for(int i=3;i<argc;i++)printFrame(w,h,atof(argv[i]));
}
