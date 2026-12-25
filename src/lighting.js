// The surface and its rings share one light vector in view space. Textures
// are stored as display RGB. Accumulate radiance in linear space and apply
// a fitted ACES curve only to the scene, never to UI or text.
export const surface=`
uniform sampler2D dayMap,lightMap,materialMap,bands;
uniform bool night,ink,sea,ringed,moon,twin,detailed;
uniform vec3 tint,sibling,localSun;
uniform float spin,pitch,ringAngle,outer,flatness,weather,density;
varying vec3 point,axis;
const float pi=3.14159265;
vec3 film(vec3 x){
  x=max(x,vec3(0.));
  return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(.45455));
}
void main(){
  vec3 n=normalize(axis),p=normalize(point);
  vec3 sun=normalize(vec3(-.87,.47,.29));
  float mu=dot(n,sun);
  float edge=1.-clamp(n.z,0.,1.);
  float c=cos(pitch),s=sin(pitch);
  vec2 st=vec2(.5+spin+atan(p.x,p.z*c-p.y*s)/(2.*pi),.5+asin(clamp(p.y*c+p.z*s,-1.,1.))/pi);
  vec3 base=texture2D(dayMap,st).rgb;
  float rough=.89,cloud=0.,shadow=1.;
  if(detailed){
    vec4 detail=texture2D(materialMap,st);
    vec3 east=normalize(vec3(n.z,0.,-n.x)+vec3(.00001,0.,0.));
    vec3 north=cross(n,east);
    vec2 slope=detail.rg*2.-1.;
    n=normalize(n+east*slope.x+north*slope.y);
    rough=detail.b;
    if(sea){
      vec2 air=st+vec2(weather+.00075*n.x,.0012*n.y);
      cloud=texture2D(materialMap,air).a;
      shadow-=.51*texture2D(materialMap,air+vec2(-.0024,.0016)).a;
    }
  }
  if(moon)base=vec3(dot(base,vec3(.31,.49,.2)));
  if(twin){
    vec3 relative=vec3(axis.xy-sibling.xy,axis.z);
    float along=dot(relative,sun);
    if(along<0.)shadow*=mix(.045,1.,smoothstep(.89,1.05,length(relative-sun*along)/sibling.z));
  }
  if(ringed){
    vec3 normal=vec3(0.,sqrt(1.-ringAngle*ringAngle),ringAngle);
    vec3 pos=p*vec3(1.,flatness,1.);
    float den=dot(localSun,normal);
    if(abs(den)>.001){
      float dist=-dot(pos,normal)/den;
      float u=(length(pos+dist*localSun)-1.08)/(outer-1.08);
      if(dist>0.&&u>0.&&u<1.)shadow*=1.-.88*texture2D(bands,vec2(u,.5)).a;
    }
  }
  float daylight=smoothstep(-.043,.054,mu);
  float irradiance=daylight*max(0.,dot(n,sun))*shadow;
  if(ink)irradiance=floor(irradiance*5.)/5.;
  vec3 radiance=pow(base,vec3(2.2))*(.009+1.18*irradiance);
  if(night&&!moon)radiance+=pow(texture2D(lightMap,st).rgb,vec3(1.55))*(1.-smoothstep(-.16,.08,mu))*.76;
  if(sea&&!moon){
    float spec=pow(max(dot(n,normalize(sun+vec3(0.,0.,1.))),0.),mix(175.,23.,rough));
    radiance+=vec3(1.,.84,.61)*spec*daylight*(1.-rough)*shadow;
    radiance=mix(radiance,vec3(.95,.98,1.)*(.01+max(0.,mu+.032)),cloud*.91);
  }
  // Optical path length rises near the limb. RGB coefficients weight the
  // shorter wavelengths more, with a warmer twilight band at the terminator.
  float path=1./sqrt(.018+max(0.,axis.z)*max(0.,axis.z));
  float visibility=smoothstep(-.22,.43,mu);
  vec3 optical=vec3(.014,.029,.066)*density*path;
  vec3 trans=exp(-optical);
  vec3 scatter=mix(tint*tint,vec3(.21,.45,.98),sea?.55:.05)*visibility;
  radiance=radiance*trans+scatter*(1.-trans)*(.14+1.34*pow(edge,2.));
  radiance+=vec3(.31,.09,.025)*density*exp(-abs(mu)*24.)*pow(edge,3.);
  if(ink)radiance+=tint*pow(edge,7.);
  gl_FragColor=vec4(film(radiance+vec3(.0009,.0012,.0025)),1.);
}`

export const ringShader=`
uniform sampler2D bands;
uniform vec3 tint,localSun;
uniform float outer,ringAngle,flatness;
varying vec3 point,axis;
void main(){
  float u=(length(point.xy)-1.08)/(outer-1.08);
  vec4 ring=texture2D(bands,vec2(u,.5));
  vec3 rayOrigin=vec3(point.x,point.y*ringAngle,-point.y*sqrt(1.-ringAngle*ringAngle));
  rayOrigin.y/=flatness;
  vec3 ray=normalize(localSun/vec3(1.,flatness,1.));
  float toward=max(0.,dot(-rayOrigin,ray));
  float shade=mix(.11,1.,smoothstep(.967,1.035,length(rayOrigin+toward*ray)));
  gl_FragColor=vec4(ring.rgb*tint*shade*(1.23-.35*u),ring.a);
}`
