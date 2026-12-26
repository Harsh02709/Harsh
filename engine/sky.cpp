// Freestanding C++17. All distances are in illustration units.
using U = unsigned int;
static U mix(U x) {
    x ^= x >> 16; x *= 0x7feb352du;
    x ^= x >> 15; x *= 0x846ca68bu;
    return x ^ (x >> 16);
}
static double lerp(double a, double b, double u) { return a + (b-a)*u; }
static double smooth(double t) { return t*t*(3.-2.*t); }
static double random(U x, U y, U seed) { return mix(x*9337u + y*1973u + seed)* (1./4294967296.); }
static double noise(double x,double y,U seed) {
    U i=static_cast<U>(x), j=static_cast<U>(y);
    double u=smooth(x-i), v=smooth(y-j);
    return lerp(lerp(random(i,j,seed),random(i+1,j,seed),u),
                lerp(random(i,j+1,seed),random(i+1,j+1,seed),u),v);
}
extern "C" {
// Periodic terrain longitude. The exact same seed always returns the same field.
static unsigned char buffer[1024*512];
// A large map uses consecutive bands in the same arena. Global row
// coordinates preserve every sample shared between the preview and final LOD.
unsigned char* terrainBand(U seed, U w, U start, U rows) {
    if(!w || w>2048 || w%2 || !rows || start>=w/2 ||
       rows>w/2-start || rows>sizeof(buffer)/w) return nullptr;
    for (U j=start;j<start+rows;j++) for (U i=0;i<w;i++) {
        double x=double(i)/w, y=double(j)/w;
        double h=0, gain=.54;
        for(U f=6;f<=384;f*=2) {
            double xx=x*f, yy=y*f;
            double n=noise(xx,yy,seed+f);
            if(xx<1) n=lerp(noise(xx+f,yy,seed+f),n,smooth(xx));
            h+=gain*n; gain*=.46;
        }
        buffer[(j-start)*w+i]=static_cast<unsigned char>(h*255);
    }
    return buffer;
}
unsigned char* terrain(U seed, U w) {
    return w<=1024 ? terrainBand(seed,w,0,w/2) : nullptr;
}
// Index horizontal sectors with a reproducible 32-bit seed.
U sector(U x, U y, U z) { return mix(mix(x) ^ mix(y+167u) ^ mix(z+19509u)); }
double approach(double velocity,double input,double delta) {
    if(delta<0) return velocity;
    if(delta>.1) delta=.1;
    return (velocity+input*delta*9.)/(1.+delta*9.);
}
}


#include "transit.h"
