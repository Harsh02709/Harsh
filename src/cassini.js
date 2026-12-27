// One ray per pixel. The planet, the ice and their mutual shadows are
// intersected in the same coordinate system, even during the ring crossing.
export const projection=`#version 300 es
precision highp float;
uniform vec2 viewport;
uniform vec4 orbit;
uniform vec3 lens;
uniform float time;
const float PI=3.14159265;
const vec3 sun=vec3(-.812,.416,-.41);
void basis(out vec3 origin,out vec3 east,out vec3 north,out vec3 back){
  float c=cos(orbit.z),s=sin(orbit.z),v=sin(orbit.y),h=cos(orbit.y);
  vec3 r=vec3(c,0.,-s),u=vec3(-s*v,h,-c*v);
  back=vec3(s*h,v,c*h);
  origin=back*orbit.x;
  east=r*cos(orbit.w)-u*sin(orbit.w);
  north=r*sin(orbit.w)+u*cos(orbit.w);
}
float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
`
export const vertex=`#version 300 es
void main(){
  gl_Position=vec4(vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.,0.,1.);
}`
export const fragment=projection+`
uniform sampler2D sky,gas,storms,ice;
out vec4 outColor;
const vec3 flatten=vec3(1.,1.102,1.);
const vec3 amber=vec3(1.,.693,.413);
const vec3 silver=vec3(.49,.654,.85);
float sq(float a){return a*a;}
vec2 sphere(vec3 n){
  return vec2(.5+atan(n.x,n.z)*.15915494,.5+asin(clamp(n.y,-1.,1.))/PI);
}
vec3 galaxy(vec3 rd){
  vec2 p=sphere(vec3(.913*rd.x+.408*rd.y,-.408*rd.x+.913*rd.y,rd.z));
  vec2 uv=vec2(.69,.155)+p;
  float star=textureLod(sky,uv,.15).r;
  float mist=textureLod(sky,uv,3.).r;
  return vec3(.006,.009,.016)+vec3(.33,.435,.562)*pow(max(.0,star-.068),1.49)*1.12+
         vec3(.24,.27,.32)*max(0.,mist-.064);
}
// The red and alpha channels of the ring scan carry different information.
// Preserve both the fine bands and the broad divisions when zooming.
vec2 rings(float r,float footprint){
  float u=(r-1.155)/1.155;
  if(u<=0.||u>=1.)return vec2(0.);
  vec4 band=textureLod(ice,vec2(u,.5),clamp(log2(footprint*740.),0.,6.));
  float line=.165*sin(4821.*u+1.2*cos(752.*u))+.16*sin(3781.*u);
  float depth=band.a*(1.+line*(1.-smoothstep(.0002,.0015,footprint)));
  return vec2(clamp(depth,0.,1.),band.r*(1.+line*.16*(1.-smoothstep(.00025,.0013,footprint))));
}
vec3 globe(vec3 p,vec3 rd,float pixel){
  vec3 normal=normalize(p*flatten*flatten);
  vec2 uv=sphere(normalize(p*flatten));
  float mu=max(.0,dot(-rd,normal));
  float s=dot(normal,sun);
  float t=-p.y/sun.y;
  vec2 shadow=rings(length(p+sun*t),pixel*(1.+1./(.22+mu)));
  float shade=1.-step(0.,t)*smoothstep(.0,.86,shadow.x)*.945;
  vec3 coat=textureLod(gas,uv,.28).rgb;
  vec2 wind=vec2(uv.x+.014*time+sin(uv.y*171.)*.004,uv.y);
  float ripple=textureLod(storms,wind*vec2(2.,.9),.3).r-.61;
  float stratus=textureLod(storms,wind*vec2(1.,1.8),.3).g-.58;
  float band=clamp((coat.r-.52)*2.54,.0,1.5);
  vec3 cl=vec3(.969,.786,.584)*(.38+.82*band)+vec3(.21,.32,.46)*(1.-band);
  cl*=.951+.31*ripple+.23*stratus;
  cl+=.023*cos(uv.y*481.+ripple*.71)+.015*sin(uv.y*1011.+stratus*.85);
  float sunlight=pow(max(.0,s),.63);
  float air=pow(1.-mu,3.);
  float bounce=(.5+.5*sin(uv.y*PI))*pow(1.-abs(p.y),2.);
  vec3 fill=(.029+.047*bounce)*silver+vec3(.006,.007,.01);
  vec3 col=cl*(fill+sunlight*shade*vec3(1.13,1.062,.995));
  col+=mix(silver,vec3(1.,.882,.714),smoothstep(-.15,.4,s))*air*(.064+.31*sunlight*shade);
  col+=amber*.146*exp(-abs(s)*13.)*shade*smoothstep(-.15,.14,s);
  return col;
}
void main(){
  vec3 ro,ex,ey,bz;
  basis(ro,ex,ey,bz);
  vec2 uv=gl_FragCoord.xy/viewport;
  vec2 xy=(uv-vec2(lens.y,1.-lens.z))*vec2(viewport.x/viewport.y,1.);
  vec3 rd=normalize(-bz*lens.x+ex*xy.x+ey*xy.y);
  vec3 eye=ro*flatten,dir=rd*flatten;
  float a=dot(dir,dir),b=dot(eye,dir),c=dot(eye,eye)-1.;
  float det=b*b-a*c;
  float pixel=1./(lens.x*viewport.y);
  float closest=100.;
  float edge=length(eye-dir*(b/a))-1.;
  float cover=clamp(.5-edge/(pixel*orbit.x),0.,1.)*step(b,0.);
  vec3 col=galaxy(rd);
  if(cover>.0){
    closest=(-b-sqrt(max(0.,det)))/a;
    vec3 p=ro+closest*rd;
    col=mix(col,globe(p,rd,pixel*closest),cover);
  }
  vec3 tangent=normalize(eye-dir*(b/a));
  float lit=max(0.,dot(tangent,sun))*step(0.,closest);
  vec3 halo=mix(vec3(.08,.17,.27),vec3(1.,.79,.535),lit);
  col+=halo*(.20*exp(-abs(edge)*12.)+.55*exp(-abs(edge)*155.))*(.125+lit);
  // Ring system. Use the ray footprint to resolve the Cassini division all
  // the way down to a grazing angle. Project the oblate body's umbra onto it.
  float veil=smoothstep(.001,.048,abs(ro.y));
  float hit=-ro.y/(abs(rd.y)<.000001?.000001:rd.y);
  if(hit>0.&&hit<closest){
    vec3 point=ro+rd*hit;
    float r=length(point.xz);
    float foot=max(1.e-6,pixel*hit/(.025+abs(rd.y)));
    vec2 scan=rings(r,foot);
    vec3 dp=point*flatten,light=normalize(sun*flatten);
    float occluder=length(dp-min(0.,dot(dp,light))*light);
    float dark=smoothstep(.954,1.025,occluder);
    float slant=abs(rd.y);
    float opacity=1.-exp(-1.46*pow(scan.x,1.73)/(.064+slant));
    opacity*=mix(veil,1.,smoothstep(.06,.37,hit));
    float shine=pow(max(0.,dot(rd,sun)),7.);
    vec3 mineral=mix(vec3(.59,.763,.934),vec3(1.,.85,.61),scan.y*1.51);
    float noise=hash(floor(point.xz*5841.))-.5;
    float grain=hash(floor(point.xz*2633.));
    float dust=pow(grain,26.)*smoothstep(.01,.56,scan.x)*exp(-hit*.85);
    float band=.067*cos(391.*r+sin(r*257.))+.058*cos(622.*r);
    vec3 scatter=mineral*(.075+pow(scan.y,1.38)*1.81+noise*(.094+.29*exp(-hit*16.))+band*(1.-smoothstep(.0,.016,foot)));
    scatter*=mix(vec3(.101,.142,.238),vec3(1.),dark);
    scatter*=ro.y<0.?.38+.42*(1.-scan.x):1.;
    scatter+=dark*amber*shine*(1.-scan.x)*1.41;
    scatter+=dark*vec3(1.,.97,.89)*dust*.76;
    float belts=exp(-abs(r-2.33)*118.)+.43*exp(-abs(r-1.94)*96.);
    col=mix(col,scatter,opacity);
    col+=belts*amber*(.074+.31*shine)*dark*veil;
  }
  // A finite ice layer bridges the change of hemisphere. At grazing
  // angles a zero-thickness plane would switch sides in a single frame.
  float drift=exp(-abs(ro.y)*18.)*exp(-abs(rd.y)*6.);
  col=mix(col,vec3(.851,.758,.654),drift*.41);
  float angle=length(rd-sun),visible=1.-cover;
  float flare=exp(-angle*5.)*.24+exp(-angle*28.)+exp(-angle*130.)*3.;
  col+=vec3(1.,.756,.436)*flare*visible;
  float rim=exp(-abs(edge)*7.4)*pow(lit,4.);
  col+=vec3(1.,.63,.348)*rim*.49*(1.-cover*.58);
  // The brightest limb scatters through the atmosphere and grazing ice.
  float bloom=visible*smoothstep(.0,1.,dot(tangent,sun))*exp(-sq((dot(tangent,ey)-.195)*4.8));
  col+=vec3(1.,.568,.288)*bloom*exp(-abs(edge)*8.)*(.63+1.12*exp(-abs(edge)*66.));
  float line=exp(-abs(edge)*2.1-abs(dot(tangent,ey)-.195)*264.);
  col+=vec3(.184,.091,.037)*bloom*line;
  col*=1.03-.36*dot(uv-.5,uv-.5);
  col+=vec3(.006,.007,.008)*(hash(gl_FragCoord.xy)-.5);
  outColor=vec4(col,1.);
}`

// Individual shards in the lane nearest the camera. The ID is the seed,
// so reversing direction retraces the same stream without reallocating it.
export const iceVertex=projection+`
out vec3 color;
out float aspect;
void main(){
  vec3 ro,ex,ey,bz;
  basis(ro,ex,ey,bz);
  float i=float(gl_VertexID);
  float a=hash(vec2(i,6.));
  float b=hash(vec2(i,4.));
  float c=hash(vec2(i,9.));
  float alpha=mix(-1.77,.06,a)-floor(time/5.)*3.65;
  float r=1.32+b*.981;
  float j=hash(vec2(i,2.));
  float y=(j-.5)*(.006+.068*pow(c,4.));
  vec3 point=vec3(sin(alpha)*r,y,cos(alpha)*r);
  vec3 ray=point-ro;
  float z=-dot(ray,bz);
  float w=length(ray);
  float visibility=smoothstep(.004,.038,w)*(1.-smoothstep(.49,1.22,w));
  visibility*=smoothstep(.0,.73,abs(r-1.675)*9.)*.7+.3;
  float spec=hash(vec2(i,7.));
  float px=lens.x*viewport.y*.00059*(.31+.89*pow(spec,4.))/max(z,.01);
  vec2 uv=vec2(lens.y,1.-lens.z)*2.-1.;
  vec2 xy=vec2(dot(ray,ex)*viewport.y/viewport.x,dot(ray,ey))*lens.x*2.;
  gl_Position=vec4(xy+z*uv,0.,z);
  gl_PointSize=clamp(px,1.,17.);
  aspect=1.2+spec;
  color=mix(vec3(.395,.493,.63),vec3(1.,.842,.619),c)*visibility*
        (.46+1.26*pow(c,5.))*min(1.,px+.12);
}`
export const iceFragment=`#version 300 es
precision highp float;
in vec3 color;
in float aspect;
out vec4 outColor;
void main(){
  vec2 p=(gl_PointCoord-.5)*vec2(1.55,aspect);
  float r=dot(p,p);
  outColor=vec4(color*(.824*exp(-r*13.)+.176*exp(-r*4.)),1.);
}`
