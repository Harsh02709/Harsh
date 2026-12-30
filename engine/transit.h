// Perspective view from within two nested cylinders. Cache the ray intersections,
// then scroll the star map along them at different linear and angular velocities.
// The map and output use little-endian RGBA8 pixels shared with ImageData.
namespace tunnel {
using Pixel = unsigned int;
constexpr U capacity = 640*1024;
struct Ray { unsigned short angle, distance, glow, red; };
static Pixel field[1024*512], frame[capacity];
static Ray rays[capacity];
static U count;
inline float absf(float x){return x<0?-x:x;}
inline float saturate(float v){return v<0?0:v>1?1:v;}
inline U encode(float v){return U(v>255?255:v<0?0:v);}
inline float azimuth(float x,float y){
    const float ax=absf(x),ay=absf(y);
    float u=(ax>ay?ay:ax)/((ax>ay?ax:ay)+1e-6f);
    float a=u*(.15915f+u*u*(-.0504f+u*u*(.0196f-u*u*.0035f)));
    if(ay>ax)a=.25f-a;
    if(x<0)a=.5f-a;
    return y<0?1.f-a:a;
}
extern "C" {
Pixel* tunnelMap(){return field;}
Pixel* lens(U w,U h){
    count=0;
    if(!w||!h||w>capacity/h)return nullptr;
    count=w*h;
    const float unit=1.f/(w<h?w:h);
    for(U j=0;j<h;j++)for(U i=0;i<w;i++){
        const float x=(2*i+1.f-w)*unit, y=(2*j+1.f-h)*unit;
        const float r=__builtin_sqrtf(x*x+y*y);
        const float a=azimuth(x,y);
        const float z=1.f/(.067f+r);
        const float curve=a+.042f*z+.017f*z*z/(1.f+z);
        // Extinguish undersampled rays as they leave through the exit pupil.
        float f=saturate((r-.071f)*7.5f);
        float l=f*(.29f+.51f/(1.f+r*r)+1.1f/(1+180*(r-.23f)*(r-.23f)));
        float warm=saturate(.53f+.57f*(.84f*y-.52f*x)*z);
        rays[j*w+i]={static_cast<unsigned short>(curve*4096),
          static_cast<unsigned short>(z*232),static_cast<unsigned short>(l*512),
          static_cast<unsigned short>(warm*512)};
    }
    return frame;
}
void traverse(U roll,U travel){
    for(U k=0;k<count;++k){
        Ray t=rays[k];
        U u=t.angle+roll,v=t.distance+travel;
        U p=field[((u>>2)&1023)+(((v>>1)&511)<<10)];
        U q=field[(((t.angle-roll/2+264)>>2)&1023)+(((v+travel/2+121)&511)<<10)];
        float a=t.glow/512.f,b=t.red/512.f;
        // Two different winding speeds create parallax in the luminous gas.
        // A third sheared sample draws fine, intermittent strands along the flow.
        U fil=field[(((u+t.distance/10)>>2)&1023)+(((v>>3)&511)<<10)];
        float cloud=((p>>8)&255)*.79f+((q>>8)&255)*.48f;
        float jet=((fil>>8)&255)*.018f;
        float dust=(cloud+jet*jet*8.6f)*a;
        float white=dust*dust*.0025f;
        U red=encode(1+dust*(.24f+1.32f*b*b)+white+(p&255)*.19f*a);
        U green=encode(3+dust*(.95f-.32f*b)+white);
        U blue=encode(7+dust*(1.59f-1.34f*b)+white+((q>>16)&255)*.16f*a);
        frame[k]=0xff000000u|(blue<<16)|(green<<8)|red;
    }
}
}
}
