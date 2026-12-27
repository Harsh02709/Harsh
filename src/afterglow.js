// A seeded, bilinearly interpolated noise table for turbulent gas. No
// animation frames are downloaded or rebuilt on scroll.
export function grainMap(){
  const pixels=new Uint8Array(256*256*4)
  let k=5373
  for(let i=0;i<pixels.length;i++){
    k^=k<<13;k^=k>>>17;k^=k<<5
    pixels[i]=k>>>24
  }
  return pixels
}

const common=`#version 300 es
precision highp float;
uniform vec2 viewport;
uniform vec4 orbit;
uniform vec3 lens;
uniform float time,clock,end;
const float pi=3.14159265;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float sq(float a){return a*a;}
`
export const vertex=`#version 300 es
void main(){gl_Position=vec4(vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.,0.,1.);}`

// Artistic lens model. Outside the shadow, deflection is approximately
// inverse in impact parameter, then grows steeply at the photon ring.
// The far disc has two lensed images. The near plane sweeps across both.
export const fragment=common+`
uniform sampler2D sky,grain;
out vec4 outColor;
float fog(vec2 p){
  vec4 n=textureLod(grain,p/256.,0.);
  vec4 m=textureLod(grain,p.yx*2.19/256.,0.);
  float a=.51*n.r+.26*m.g;
  a+=.145*textureLod(grain,p*4.4/256.,0.).b+.085*textureLod(grain,p*9.14/256.,0.).a;
  return a;
}
vec3 space(vec2 dir,float layer){
  vec3 r=normalize(vec3(dir,.993));
  r.xz=turn(.24*time+orbit.x*.12)*r.xz;
  r.yz=turn(.18+.24*sin(.92*time)+orbit.y*.08)*r.yz;
  vec2 uv=vec2(.56+atan(r.x,r.z)/(2.*pi),.61+asin(clamp(r.y,-1.,1.))/pi);
  vec3 field=textureLod(sky,uv,.23).rgb;
  float haze=fog(dir*5.+7.3+time*.13);
  float filaments=fog(dir*26.+haze*3.+.2*time);
  float density=pow(haze*.74+filaments*.46,4.);
  vec3 twilight=mix(vec3(.08,.133,.259),vec3(.116,.311,.455),layer);
  return vec3(.008,.012,.023)+pow(max(field-.069,vec3(0.)),vec3(1.47))*
    vec3(.82,1.,1.26)*(.44+.86*filaments)+twilight*density*(.57+.72*layer);
}
float fiber(float r,float a){
  vec2 u=vec2(r*14.5,3.*a+1.07*log(1.+r)-.043*clock);
  float bend=fog(u*.45);
  float wisp=fog(u*vec2(2.3,1.1)+bend*2.52);
  float line=fog(u*vec2(12.3,1.3)+4.73*wisp+1.86*bend);
  return bend*.53+wisp*.84+line*.74;
}
vec3 fuel(float r,float a,float beam){
  float f=fiber(r,a);
  float heat=pow(1.47/(r+.49),2.35);
  float t=smoothstep(.18,1.64,f*f*heat*beam);
  vec3 c=mix(vec3(.61,.175,.064),vec3(1.,.476,.185),smoothstep(.5,1.48,f));
  return mix(c,vec3(1.,.813,.613),t)*heat*(.11+pow(f,5.))*beam;
}
vec3 lensing(vec2 p){
  float d=length(p),a=atan(p.y,p.x);
  float gap=max(.0001,d-.984);
  float bend=.76/max(.984,d)+.28*log(1.+.36/gap);
  vec2 dir=turn(.051*bend)*p*(d-bend)/max(.001,d);
  vec3 col=space(dir*.5,0.)*smoothstep(.97,.991,d);
  float side=abs(p.y)/max(d,.01);
  float r=length(p/vec2(1.,p.y>0.?1.:.807));
  float delta=r-1.009;
  float beta=.384/sqrt(max(1.,r));
  float beam=.21+pow(sqrt(1.-sq(beta))/(1.+beta*p.x/max(1.,r)),2.56);
  float surface=1.-smoothstep(1.21,2.72,r);
  if(delta>.0&&surface>0.){
    float optical=smoothstep(.0,.051,delta)*surface*(p.y>0.?.85:.49);
    col+=fuel(1.+delta*(1.67+.88*side),a,beam)*optical;
    col+=vec3(.79,.353,.149)*optical*beam*.32/(1.+sq(delta*3.2));
  }
  float line=max(.005,1.2/(lens.z*viewport.y));
  float rim=(.166/(1.+sq((d-1.)*11.))+1.99/(1.+sq((d-1.)/line)));
  col+=vec3(1.,.556,.286)*rim*(.75-.37*clamp(p.x,-1.,1.));
  float mid=-.205-.027*p.x+.095/(1.+p.x*p.x);
  float z=(p.y-mid)/(.071+.019*abs(p.x)+.024*orbit.y);
  float radial=length(vec2(p.x,z));
  if(radial<10.){
    float dist=sqrt(1.71+radial*radial);
    float angle=atan(z,4.1+p.x)+.528*log(dist);
    float mist=fog(vec2(2.1*p.x+.28*z,4.*z)+.17*time);
    col+=fuel(dist-.31,angle,.92*beam+.38)*(.36+3.1*mist*mist)/(1.+sq(.7*z));
  }
  float glow=1./(1.+sq((p.y-mid)*6.5));
  float face=1./(1.+sq(p.x*.63));
  col+=vec3(1.,.33,.14)*glow*face*.48;
  col+=vec3(1.,.76,.48)*exp(-abs(p.y-mid)*97.)*face*1.56;
  float spark=length((p-vec2(-.96,mid))*vec2(.64,1.3));
  col+=vec3(1.,.431,.178)*1.28/(1.+sq(spark*7.));
  col+=vec3(1.,.875,.68)*(2.39*exp(-sq(spark*38.))+.23*exp(-abs(p.y-mid)*354.-abs(p.x+.96)*2.7));
  col*=1.-smoothstep(2.2,5.2,d)*.68;
  return 1.-exp(-col);
}
void main(){
  vec2 uv=gl_FragCoord.xy/viewport;
  vec2 ratio=vec2(viewport.x/viewport.y,1.);
  vec2 xy=(uv-.5)*ratio;
  float phase=smoothstep(1.08,1.96,time);
  vec3 col=vec3(0.);
  if(phase>0.){
    vec2 field=turn(-.21*orbit.x-.067*time)*(xy+.05*orbit.xy);
    col=space(field*(1.-.26*orbit.w),.78);
    float halo=exp(-length(field*vec2(1.5,2.31))*3.1);
    col+=vec3(.027,.125,.232)*halo*orbit.w;
    col*=.69+.24*orbit.w;
  }
  if(phase<1.){
    vec2 point=(uv-vec2(lens.x,1.-lens.y))*ratio;
    vec2 q=turn(-.312-.083*orbit.x-.38*time)*point/lens.z;
    col=mix(lensing(q),col,phase);
  }
  if(end>0.){
    vec2 q=(uv-vec2(.515,.61))*ratio;
    float h=length(q)-mix(.656,min(.27,.38*ratio.x),end);
    vec3 light=mix(vec3(.13,.38,.69),vec3(1.,.69,.354),smoothstep(-.18,.166,-q.x+q.y*.39));
    col*=mix(1.,smoothstep(-.005,.002,h),end);
    col+=light*(.57*exp(-abs(h)*62.)+.207*exp(-abs(h)*14.)+.63*exp(-abs(h)*482.))*end;
  }
  col*=1.-.46*dot(uv-.5,uv-.5);
  col+=.009*(hash(gl_FragCoord.xy)-.5);
  outColor=vec4(col,1.);
}`

// Each pair of vertices shares a seed across the midline. The same grains
// trace the spiral at the Work index and assemble the two pairs of wings.
export const dustVertex=common+`
out vec3 tint;
vec2 arc(vec2 a,vec2 b,vec2 c,vec2 d,float v){
  float u=1.-v;
  return u*u*u*a+3.*u*v*(u*b+v*c)+v*v*v*d;
}
vec2 edge(float v,bool lower){
  if(lower){
    if(v<.51)return arc(vec2(.59,.006),vec2(.86,-.21),vec2(.54,-.59),vec2(.31,-.66),v/.51);
    return arc(vec2(.31,-.66),vec2(.073,-.77),vec2(.04,-.36),vec2(.017,-.21),(v-.51)/.49);
  }
  if(v<.47)return arc(vec2(.04,.19),vec2(.26,.63),vec2(.81,.95),vec2(1.08,.91),v/.47);
  return arc(vec2(1.08,.91),vec2(1.06,.5),vec2(.83,.025),vec2(.58,-.042),(v-.47)/.53);
}
void main(){
  float j=float(gl_VertexID);
  float side=2.*mod(j,2.)-1.,i=floor(.5*j);
  float a=hash(vec2(i,1.)),b=hash(vec2(i,3.)),c=hash(vec2(i,8.)),d=hash(vec2(i,30.));
  float f=hash(vec2(i,19.)),g=hash(vec2(i,72.)),h=hash(vec2(i,11.));
  float width=viewport.x/viewport.y,w=orbit.w;
  bool lower=g<.395;
  float veins=lower?13.:18.;
  float v=a;
  if(c<.21)v=floor(a*veins+.5)/veins+.0018*(h-.5);
  float s=sqrt(b);
  if(d<.13)s=.994+.012*(s-.5);
  if(f<.081)s=.817+sin(25.*v)*.015+.031*(s-.5);
  float scallop=pow(abs(sin(pi*v*veins)),.7);
  vec2 tip=edge(v,lower);
  tip*=(1.+(lower?.062:.029)*scallop);
  vec2 root=vec2(.014,lower?-.059:.03);
  vec2 pt=mix(root,tip,s);
  pt.y+=sin(pi*s)*(.041*sin(7.*v)+(lower?.023:-.057));
  if(lower)pt.x+=.057*sin(pi*s);
  float stripe=.5+.5*cos(pi*(s*15.7+.33*sin(13.*v)));
  float streak=.41+.59*sq(sin(v*veins*pi*2.+1.3*s));
  vec3 blue=mix(vec3(.039,.357,.71),vec3(.19,.789,1.),stripe*streak);
  vec3 col=blue*(.2+streak*.59)*(.25+.71*scallop);
  if(c<.21)col=vec3(.31,.78,1.)*(.5+.64*s);
  if(s>.85)col*=.19;
  if(d<.13||f<.081)col=mix(vec3(.57,.32,.131),vec3(.951,.804,.51),h)*(.98+.65*scallop);
  if(h>.986)col=vec3(1.,.925,.71);
  // Filaments grow from the tips of the hindwings.
  if(g<.043){
    pt=arc(vec2(.55,-.32),vec2(.48,-.69),vec2(.67+a*.42,-.49),vec2(.29+.15*a,-.976+.12*a),b);
    col=mix(blue,vec3(.58,.83,.99),b)*(.8-.45*b);
  }else if(g>.968){
    pt=arc(vec2(.0,.118),vec2(.013,.39),vec2(.15,.275),vec2(.212,.555),b);
    col=vec3(.93,.72,.41)*.88;
  }else if(g>.945){
    pt=vec2(.018*a*sin(b*pi),.17-b*.559);
    col=vec3(.7,.805,.86)*.44;
  }
  vec3 p=vec3(side*pt.x,pt.y,.029*sin(14.*v+8.*s)+.117*sin(s*pi));
  float mist=pow(h,12.)*(.132+.053*sin(7.*a+clock));
  p+=vec3(side*(f-.5),c-.5,d-.5)*(.005+mist);
  float flap=.33+.306*sin(clock*1.42+1.74*time-.8*pt.x+.36*pt.y);
  p.xz=turn(side*flap)*p.xz;
  p.xz=turn(.69*orbit.x+.68*(time-6.12)+.128*sin(clock*.57))*p.xz;
  p.yz=turn(.32*orbit.y+.14*cos(clock*.75))*p.yz;
  p.xy=turn(-.12+.13*(time-6.12))*p.xy;
  float scale=min(.39,.351*width);
  vec2 wing=p.xy*scale/(1.-.26*p.z);
  // The volume peels away from a tilted two-arm spiral in perspective.
  float radius=.045+1.14*b*b;
  float phi=1.3*(a-.5)*(.26+g*g)+.17*clock+time*.74+3.57*log(radius);

  vec3 stream=vec3(radius*cos(phi)*side,radius*sin(phi)*side,.041*(f-.5));
  stream.z+=.074*sin(radius*7.+time+clock*.39)*(h+.7);
  stream+=vec3(d-.5,h-.5,c-.5)*(.008+pow(g,6.)*.33);
  stream.yz=turn(.64+.37*sin(.761*time)+orbit.y*.15)*stream.yz;
  stream.xy=turn(.38+.42*(time-3.)+orbit.x*.18)*stream.xy;
  vec2 spiral=stream.xy/(1.-.6*stream.z);
  spiral.x+=mix(-.256,.282,smoothstep(4.,8.,time))*width*(1.-orbit.z);
  vec2 xy=mix(spiral,wing,w);
  float fade=smoothstep(.85,2.15,time)*(1.-end);
  vec3 star=mix(vec3(.16,.49,.899),vec3(1.,.532,.24),smoothstep(.46,.83,h));
  float pulse=.8+.2*sin(82.*c+1.25*clock);
  float factor=mix(.16+.33*g,1.24,w)*clamp(min(viewport.x,viewport.y)/550.,.53,1.85);
  tint=mix(star,col,w)*fade*pulse*factor;
  gl_Position=vec4(2.*xy/vec2(width,1.),0.,1.);
  gl_PointSize=clamp((1.29+pow(d,12.)*2.3+1.32*pow(h,18.))*sqrt(min(viewport.x,viewport.y)/472.),1.32,7.);
}`
export const dustFragment=`#version 300 es
precision highp float;
in vec3 tint;
out vec4 pixel;
void main(){
  vec2 p=2.*gl_PointCoord-1.;
  pixel=vec4(tint*exp(-3.55*dot(p,p)),1.);
}`
