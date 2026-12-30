// The surface and its rings share one light vector in view space. Textures
// are stored as display RGB. Accumulate radiance in linear space and apply
// a fitted ACES curve only to the scene, never to UI or text.
const samples=`
uniform sampler2D previousDay,previousNight,previousDetail;
uniform float mixLevel;
// The implicit texture footprint jumps by a full revolution at atan's
// branch cut. Use the shorter longitudinal differential for every map.
vec2 mapDx,mapDy;
void footprint(vec2 uv){
  mapDx=dFdx(uv);
  mapDy=dFdy(uv);
  mapDx.x-=floor(mapDx.x+.5);
  mapDy.x-=floor(mapDy.x+.5);
}
vec4 sampleMap(sampler2D imageMap,vec2 uv){
  return textureGrad(imageMap,uv,mapDx,mapDy);
}
vec4 materialAt(vec2 uv){
  vec4 current=sampleMap(materialMap,uv);
  if(mixLevel<1.)current=mix(sampleMap(previousDetail,uv),current,mixLevel);
  return current;
}`
export const surface=`
uniform sampler2D dayMap,lightMap,materialMap,bands;
${samples}
uniform bool gas;
uniform bool cloudsOn,reliefOn,lightsOn,night,ink,lunar,sea,ringed,moon,twin,detailed;
uniform vec3 tint,sibling,localSun,keyLight;
uniform float spin,pitch,ringAngle,outer,flatness,weather,density;
varying vec3 point,axis,toEye,pole;
const float pi=3.14159265;
vec3 film(vec3 x){
  x=max(x,vec3(0.));
  return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(.45455));
}
void main(){
  vec3 n=normalize(axis),p=normalize(point);
  vec3 sun=normalize(keyLight);
  float mu=dot(n,sun);
  vec3 view=normalize(toEye);
  float edge=1.-clamp(dot(n,view),0.,1.);
  float c=cos(pitch),s=sin(pitch);
  vec2 st=vec2(.5+spin+atan(p.x,p.z*c-p.y*s)/(2.*pi),.5+asin(clamp(p.y*c+p.z*s,-1.,1.))/pi);
  // Differential rotation of the atmospheric bands. A bounded stream
  // function keeps the poles joined and avoids unbounded stretching.
  if(gas&&cloudsOn){
    float lat=st.y-.5;
    float wind=sin(lat*57.+1.4*sin(lat*23.))*.81+cos(lat*91.)*.19;
    float zone=max(0.,1.-4.*lat*lat);
    st.x+=.016*zone*wind*sin(73.*weather);
  }
  footprint(st);
  vec3 base=sampleMap(dayMap,st).rgb;
  // Linear-light ocean absorption. Keep high-albedo ice and coastlines intact.
  float ocean=0.;
  if(mixLevel<1.)base=mix(sampleMap(previousDay,st).rgb,base,mixLevel);
  float rough=.89,cloud=0.,shadow=1.;
  if(detailed){
    vec4 detail=materialAt(st);
    // Terrain slopes and cloud offsets follow the tilted geographic
    // poles even when seen edge-on from the moving ring camera.
    vec3 east=normalize(cross(pole,n)+vec3(.00001,0.,0.));
    vec3 north=cross(n,east);
    vec2 slope=detail.rg*2.-1.;
    if(reliefOn)n=normalize(n+east*slope.x+north*slope.y);
    rough=detail.b;
    ocean=sea?1.-smoothstep(.2,.68,rough):0.;
    base=mix(base,base*vec3(.48,.73,.78)+vec3(.002,.033,.047),ocean*.89);
    if(sea&&cloudsOn){
      vec2 air=st+vec2(weather,0.);
      cloud=materialAt(air).a;
      vec2 offset=vec2(dot(sun,east),dot(sun,north))*.0033/max(.36,mu);
      float umbra=materialAt(air+offset).a;
      float penumbra=materialAt(air+offset*.69).a;
      shadow-=.53*umbra+.17*penumbra;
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
      float gaps=smoothstep(0.,.007,abs(u-.634))*smoothstep(0.,.005,abs(u-.845));
      if(dist>0.&&u>0.&&u<1.)shadow*=1.-.88*gaps*texture2D(bands,vec2(u,.5)).a;
    }
  }
  // The projected umbra crosses terrain, city lights and the cloud deck.
  float penumbra=ink?smoothstep(.46,.91,length(n.xy-vec2(.72*sin(307.*weather),.18))):1.;
  shadow*=.055+.945*penumbra;
  float daylight=smoothstep(-.043,.054,mu);
  float irradiance=daylight*max(0.,dot(n,sun))*shadow;
  if(ink)irradiance=mix(irradiance,floor(irradiance*7.)/7.,.38);
  vec3 radiance=pow(base,vec3(2.2))*(.009+1.18*irradiance);
  if(lightsOn&&night&&!moon){
    vec3 emission=sampleMap(lightMap,st).rgb;
    if(mixLevel<1.)emission=mix(sampleMap(previousNight,st).rgb,emission,mixLevel);
    radiance+=pow(emission,vec3(1.55))*(1.-smoothstep(-.16,.08,mu)*penumbra)*.87*(1.-cloud*.81);
  }
  if(sea&&!moon){
    // GGX sea glint, with Fresnel reflectance for an air-water boundary.
    vec3 halfway=normalize(sun+view);
    float nh=max(dot(n,halfway),0.),nv=max(dot(n,view),.004);
    float a2=pow(.063+.24*rough,2.);
    float den=nh*nh*(a2-1.)+1.;
    float D=a2/(pi*den*den);
    float F=.021+.979*pow(1.-max(dot(view,halfway),0.),5.);
    float k=.14;
    float G=nv/(nv*(1.-k)+k)*max(.0,mu)/(max(.0,mu)*(1.-k)+k);
    radiance+=vec3(1.25,1.18,1.06)*F*D*G/(4.*nv)*daylight*(1.-smoothstep(.22,.64,rough))*shadow;
  }
  // Optical path length rises near the limb. RGB coefficients weight the
  // shorter wavelengths more, with a warmer twilight band at the terminator.
  float path=inversesqrt(.006+(1.-edge)*(1.-edge));
  float visibility=smoothstep(-.22,.43,mu);
  vec3 optical=vec3(.018,.048,.108)*density*path;
  vec3 trans=exp(-optical);
  vec3 scatter=mix(tint*tint,vec3(.21,.45,.98),sea?.55:.05)*visibility;
  // Single-scatter phase terms. The Mie lobe is concentrated near the sun.
  float cosTheta=clamp(dot(normalize(vec3(-n.xy*.37,1.)),sun),-1.,1.);
  float rayleigh=.75*(1.+cosTheta*cosTheta);
  float mie=(1.-.72*.72)/pow(1.+.72*.72-1.44*cosTheta,1.5);
  vec3 haze=scatter*rayleigh+vec3(.54,.39,.23)*mie*visibility*.19;
  radiance=radiance*trans+haze*(1.-trans)*(.14+1.34*edge*edge);
  // Low sunlight traverses the longest air column. Extinguish blue
  // wavelengths first, then add the narrow high-altitude scattering band.
  float dusk=exp(-abs(mu)*18.)*density;
  radiance*=vec3(1.,1.-.32*dusk,1.-.58*dusk);
  radiance+=vec3(.38,.083,.012)*dusk*edge*edge*edge;
  radiance+=density*visibility*pow(edge,9.)*mix(.36*tint,vec3(.38,.78,1.55),sea?.83:.12);
  if(ink){
    vec3 fire=vec3(1.2,.215,.038);
    radiance*=vec3(1.14,.48,.37);
    radiance+=fire*(.5+visibility)*pow(edge,7.);
    radiance+=fire*base.r*.058*exp(-abs(mu)*9.);
  }else if(lunar){
    float bounce=pow(max(dot(n,normalize(vec3(.63,-.61,.5))),0.),2.);
    radiance=radiance*vec3(.62,.92,1.33)+vec3(.066,.185,.42)*bounce*(.09+base);
    radiance+=vec3(.35,.86,1.55)*pow(edge,6.)*(.28+.73*visibility);
  }
  gl_FragColor=vec4(film(radiance+vec3(.0009,.0012,.0025)),1.);
}`

export const ringShader=`
uniform sampler2D bands;
uniform vec3 tint,localSun,styleLight;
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
  float width=max(fwidth(u),.0002);
  float gap=smoothstep(.001,.007+width,abs(u-.634))*smoothstep(.0005,.004+width,abs(u-.845));
  float ripple=sin(980.*u+1.7*sin(u*76.))*(1.-smoothstep(.001,.006,width));
  float alpha=(1.-pow(max(0.,1.-ring.a),.49/max(.18,ringAngle)))*gap;
  gl_FragColor=vec4(ring.rgb*tint*styleLight*shade*(1.19-.35*u+.09*ripple),alpha);
}`
// An independent shell permits real parallax at the limb. Its density map
// moves in lockstep with the projected cloud shadows on the lower surface.
export const cloudShader=`
uniform sampler2D materialMap;
${samples}
uniform float weather,spin,pitch;
uniform bool ink,lunar;
uniform vec3 keyLight;
varying vec3 point,axis;
void main(){
  vec3 n=normalize(axis),p=normalize(point);
  float c=cos(pitch),s=sin(pitch);
  vec2 uv=vec2(.5+spin+weather+atan(p.x,p.z*c-p.y*s)/6.2831853,
    .5+asin(clamp(p.y*c+p.z*s,-1.,1.))/3.14159265);
  footprint(uv);
  float tau=materialAt(uv).a;
  float alpha=1.-exp(-2.65*tau*tau/max(.39,n.z));
  float slope=clamp(dot(vec2(dFdx(tau),dFdy(tau)),keyLight.xy),-.28,.28);
  float mu=dot(n,keyLight);
  vec3 warmth=mix(vec3(1.,.61,.34),vec3(.95,.985,1.),smoothstep(-.036,.19,mu));
  vec3 white=vec3(.032,.05,.086)+warmth*pow(clamp((mu+.085)*1.65,0.,1.),.53)*.91;
  white*=1.+.54*slope;
  white=mix(white,vec3(.48,.76,1.),.4*pow(1.-max(0.,n.z),3.)*smoothstep(-.14,.26,mu));
  if(ink)white*=vec3(1.,.57,.39)*(.12+.88*smoothstep(.46,.91,length(n.xy-vec2(.72*sin(307.*weather),.18))));
  if(lunar)white*=vec3(.74,.95,1.1);
  gl_FragColor=vec4(white,alpha);
}`
