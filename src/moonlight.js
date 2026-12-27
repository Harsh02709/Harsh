// A perspective landscape between a spherical lunar sky and a lake.
// Colours here and in the reflection buffer are display-referred, as in
// the offline Moonrise compositor. Sky alpha is zero, opaque rock is one.
export const quad=`
  varying vec2 st;
  void main(){
    st=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }`

const light=`
  uniform sampler2D noiseMap;
  uniform float phase,clock,amber,horizon;
  uniform vec2 screen;
  uniform vec3 disc,eye;
  float noiseAt(vec2 p){return texture2D(noiseMap,p/256.).r;}
  float sq(float x){return x*x;}
  float hash(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  vec3 mist(){return mix(vec3(.21,.374,.493),vec3(.67,.359,.212),amber);}
  vec3 accent(){return mix(vec3(.78,.884,1.),vec3(1.,.69,.46),amber);}
`

export const firmament=light+`
  varying vec2 st;
  uniform sampler2D regolith;
  float cloud(vec2 q){
    mat2 turn=mat2(1.65,1.26,-1.26,1.65);
    float s=0.,g=.53;
    for(int i=0;i<6;i++){
      s+=noiseAt(q)*g;
      q=turn*q;
      g*=.49;
    }
    return s;
  }
  float stars(vec2 p){
    vec2 cell=floor(p);
    float a=hash(cell);
    vec2 d=fract(p)-vec2(.21+.58*hash(cell+3.),.21+.58*hash(cell-5.));
    float w=dot(d,d);
    return step(.68,a)*pow(a,13.)*(exp(-w*560.)+.064*exp(-w*43.));
  }
  void main(){
    float ratio=screen.x/screen.y;
    vec2 xy=vec2(st.x,1.-st.y);
    vec2 p=(xy-disc.xy)*vec2(ratio,1.);
    vec2 q=p/disc.z;
    float d=length(q),edge=d-1.,alt=horizon-xy.y;
    float side=clamp(.55-.4*q.x+.21*q.y,0.,1.);
    vec2 sky=xy*vec2(ratio,1.)+vec2(phase*.29,-phase*.093);
    vec2 uv=sky*vec2(3.6,6.9)+vec2(.006*clock,9.);
    float curl=cloud(uv);
    float gas=cloud(uv*2.4+curl*2.);
    float dust=pow(max(.0,(gas-.18)*1.58),3.);
    float band=exp(-abs(p.y+p.x*.39-.03)*8.);
    float haze=exp(-abs(alt)*6.1);
    vec3 col=vec3(.006,.017,.044)+vec3(.016,.051,.087)*curl;
    col+=mist()*(.8*haze+(.11+.72*band)*dust);
    col+=vec3(.57,.76,1.)*(.71*stars(sky*104.)+.52*stars(sky*52.))*(1.-haze);
    col+=accent()*side*(.27*exp(-abs(edge)*4.8)+.55*exp(-abs(edge)*48.));
    if(d<1.004){
      vec3 N=vec3(q.x,-q.y,sqrt(max(.00001,1.-dot(q,q))));
      vec2 moon=vec2(.504+atan(N.x,N.z)/6.283185+phase*.098,.5+asin(clamp(N.y,-1.,1.))/3.141593);
      vec2 px=vec2(.91,-.58)/vec2(textureSize(regolith,0));
      float rock=texture2D(regolith,moon).g;
      float relief=texture2D(regolith,moon-px).g-texture2D(regolith,moon+px).g;
      float albedo=clamp((rock-.139)*2.06+.76*relief,.028,1.);
      vec3 sun=normalize(vec3(-.794,.24,.58-.97*sin(phase*3.14159)));
      float mu=clamp(dot(N,sun)+.53*relief,0.,1.);
      vec3 shade=vec3(.014,.032,.066)+vec3(.053,.103,.157)*albedo;
      vec3 body=shade+mix(vec3(.799,.824,.82),vec3(1.,.726,.49),amber)*pow(mu,.66)*albedo;
      body+=accent()*(.14*exp(edge*11.)+.72*side*exp(edge*138.));
      col=mix(col,body,1.-smoothstep(-.003,.003,edge));
    }
    // Let the far arc disappear behind the moon. Three thin dust lanes
    // gather the same light that colours the mountain crests.
    vec2 ring=vec2(q.x-.11*q.y,(q.y+.35*q.x-.11)*3.28);
    if(ring.y>0.||edge>=0.){
      float r=length(ring)-1.98;
      float aa=max(.002,1.45/(disc.z*screen.y));
      float ray=.57*exp(-sq(r/aa))+.16*exp(-sq((r-.027)/aa))+.1*exp(-sq((r+.042)/aa));
      col+=vec3(1.,.685,.37)*(ray+.084*exp(-abs(r)*16.))*(.37+gas);
    }
    float air=smoothstep(.0,.34,.36-alt)*(.16+.91*dust);
    col=mix(col,mist()*(.82+gas*.37),clamp(air,0.,.87));
    float glow=exp(-abs(p.x+.21)*4.-abs(alt-.068)*20.);
    col+=vec3(1.,.454,.16)*glow*(.64+1.16*dust);
    gl_FragColor=vec4(col,0.);
  }`

export const peaks=`
  uniform vec3 eye;
  uniform vec2 screen;
  uniform float horizon;
  varying vec3 location,face;
  void main(){
    vec3 p=position-eye;
    location=position;face=normal;
    float depth=-p.z;
    vec2 plane=2.24*p.xy*vec2(screen.y/screen.x,1.);
    gl_Position=vec4(plane.x,plane.y+(1.-2.*horizon)*depth,depth*.999-.24,depth);
  }`

export const rock=light+`
  varying vec3 location,face;
  void main(){
    if(location.y<0.)discard;
    vec3 delta=location-eye;
    float range=length(delta);
    vec3 n=normalize(face);
    if(!gl_FrontFacing)n=-n;
    vec2 uv=vec2((location.x+location.z*.79)*2.8,location.y*1.7+.31*location.z);
    float seam=noiseAt(uv*3.4)*.26+noiseAt(uv*.58)*.44+noiseAt(uv*11.)*.3;
    float facing=max(.0,dot(n,normalize(vec3(.58,.35,-.85))));
    float snow=smoothstep(.69,.86,.47*n.y+seam*.65+location.y*.017);
    float high=smoothstep(0.,17.,location.y);
    vec3 col=vec3(.009,.024,.044)+vec3(.038,.074,.123)*(.25+.75*n.y)*seam;
    col+=accent()*(.024+.19*high+.51*snow)*(.11+seam)*(.12+.88*facing);
    col+=vec3(.05,.123,.19)*snow*(.5+.5*n.y);
    float haze=.46*smoothstep(10.,160.,range)+.23*exp(-location.y*.59);
    float shaft=exp(-abs(delta.x/range-.05)*4.5);
    vec3 fog=mist()+vec3(.64,.22,.064)*shaft*smoothstep(55.,182.,range);
    gl_FragColor=vec4(mix(col,fog,haze),1.);
  }`

export const lake=light+`
  uniform sampler2D image;
  varying vec2 st;
  void main(){
    vec4 src=texture2D(image,st);
    vec3 col=src.rgb;
    float aspect=screen.x/screen.y;
    float y=1.-st.y;
    float depth=y-horizon;
    float bank=(st.x-disc.x)*aspect;
    float light=exp(-abs(bank+.14)*8.);
    if(depth>0.&&src.a<.99){
      // Cast a view ray onto the water plane. Ripple size follows the
      // camera altitude, with a mip-filtered footprint near the horizon.
      float distanceToWater=eye.y/max(depth,.003);
      vec2 water=vec2((st.x-.5)*aspect*distanceToWater+eye.x,eye.z-1.12*distanceToWater);
      vec2 dir=vec2(.31,-.58)*clock;
      float wave=noiseAt(water*vec2(.77,2.81)+dir)+.56*noiseAt(water*vec2(1.87,4.2)-dir.yx)-.78;
      float scatter=noiseAt(water*.68+dir.yx)-.5;
      vec2 lookup=vec2(st.x+.036*scatter*depth,1.-horizon+depth*(1.1+.95*wave));
      vec3 reflected=texture2D(image,clamp(lookup,.001,.999)).rgb;
      float distanceFade=exp(-depth*3.2);
      vec3 lake=mix(vec3(.004,.016,.033),reflected,(.41+.36*distanceFade)*(.86+.48*wave));
      lake+=vec3(.98,.58,.29)*light*max(0.,wave*2.25-.55)*distanceFade;
      col=mix(lake,col,src.a);
    }
    vec2 fogUV=st*vec2(12.*aspect,46.)+vec2(.067*clock,phase*15.);
    col+=mist()*.32*noiseAt(fogUV)*exp(-abs(depth)*23.);
    col*=1.-.29*dot(st-.5,st-.5);
    col+=(hash(gl_FragCoord.xy)-.5)*.009;
    gl_FragColor=vec4(col,1.);
  }`
