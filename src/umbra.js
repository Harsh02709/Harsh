// Display-referred maps, linear shading, a shared highlight shoulder. The UI
// is always composed separately at native resolution.
export const fullVertex=`
varying vec2 screen;
void main(){screen=position.xy*.5+.5;gl_Position=vec4(position.xy,.999,1.);}`
const common=`
uniform float seconds,exposure,phase;
uniform vec2 size,centre;
uniform bool eclipse;
vec3 film(vec3 x){
  x=max(vec3(0.),x);
  return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(.45455));
}
`
export const airFragment=common+`
varying vec2 screen;
uniform sampler2D spaceMap,oceans,cirrus,cities;
uniform float longitude;
void main(){
  vec2 res=size/min(size.x,size.y);
  vec2 skyUV=(screen-.5)*res*vec2(.21,.42)/max(1.,res.y*.44)+vec2(.53,.49);
  vec3 dust=texture2D(spaceMap,skyUV).rgb;
  vec3 color=dust*dust*vec3(.068,.109,.21)+vec3(.001,.002,.004);
  float altitude=max(screen.y-.47,0.);
  vec2 v=(screen-centre)*res;
  float radius=min(eclipse?.19:.247,.157*res.y);
  vec2 p=v/radius;
  float r=length(p);
  float px=1./(min(size.x,size.y)*radius);
  if(eclipse){
    color=color*vec3(1.5,.48,.64)+vec3(.024,.003,.002)*(.2+exposure);
    color+=vec3(.38,.067,.016)*exp(-altitude*10.)*(.47+exposure);
    vec2 occlusion=p-vec2(phase,.045*phase);
    float d=length(occlusion)-1.042;
    float a=atan(p.y,p.x);
    float spur=sin(a*7.+.49*seconds)+.57*sin(a*19.+.21*seconds)+.33*sin(a*53.-.48*seconds);
    float corona=exp(-max(0.,r-1.)*(5.8+1.63*spur));
    float rim=1.-smoothstep(1.-px,1.+px,r);
    float mask=smoothstep(-px,px,d);
    vec3 gold=vec3(1.,.32,.057);
    vec3 bloom=gold*(.3+exposure)*(.51*corona+.084*exp(-abs(r-1.)*1.62));
    color+=bloom+rim*vec3(7.,4.4,1.81);
    color=mix(vec3(.0028,.001,.004)+gold*.023*pow(min(length(occlusion),1.),5.),color,mask);
    color+=vec3(1.,.45,.17)*exp(-abs(d)*128.)*(.55+.86*corona);
    float line=length(vec2(p.x+.98*sign(phase),p.y));
    color+=vec3(3.7,1.75,.65)*exposure*(exp(-line*6.9)+.22*exp(-abs(p.y)*151.-1.25*line))*smoothstep(.04,.11,abs(phase));
  }else{
    color+=vec3(.029,.063,.126)*exp(-altitude*15.);
    vec3 lamp=normalize(vec3(.85,.38,.21));
    float light=max(dot(p, lamp.xy),0.);
    float halo=exp(-max(0.,r-1.)*19.);
    if(r<1.+px){
      vec3 n=normalize(vec3(p,sqrt(max(0.,1.-r*r))));
      vec3 q=vec3(.94*n.x+.341*n.y,.94*n.y-.341*n.x,n.z);
      vec2 uv=vec2(.5+longitude+seconds*.0022+atan(q.x,q.z)/6.283185,.5+asin(clamp(q.y,-1.,1.))/3.141593);
      // A wrapped longitude must never force the coarsest mip at the seam.
      vec2 dx=dFdx(uv),dy=dFdy(uv);
      dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
      vec3 albedo=textureGrad(oceans,uv,dx,dy).rgb;
      float cloud=textureGrad(cirrus,uv+vec2(.0012*seconds,0.),dx,dy).r;
      float mu=dot(lamp,n),day=smoothstep(-.032,.09,mu);
      vec3 base=albedo*albedo;
      float sea=smoothstep(.01,.1,albedo.b-albedo.r);
      base=mix(base,base*vec3(.49,.7,.86),sea);
      float glitter=pow(max(dot(n,normalize(lamp+vec3(0.,0.,1.))),0.),128.)*sea;
      vec3 lit=mix(base+vec3(.64,.54,.41)*glitter,vec3(.98),cloud)*(.04+1.72*max(0.,mu));
      vec3 city=textureGrad(cities,uv,dx,dy).rgb;
      lit+=city*city*(1.-day)*(1.-cloud)*1.7;
      float edge=pow(1.-n.z,3.);
      lit+=vec3(.12,.45,1.14)*(edge+.09)*(day+.08);
      lit+=vec3(.55,.108,.022)*exp(-abs(mu)*26.)*(edge+.2);
      color=mix(color,lit,1.-smoothstep(1.-px,1.+px,r));
    }
    color+=vec3(.119,.36,.84)*halo*(.095+light)*(.44+1.9*exp(-abs(1.-r)*95.))*smoothstep(.89,1.,r);
    vec2 glint=p-normalize(lamp.xy);
    float lens=exp(-14.*length(glint))+.14*exp(-abs(glint.y)*171.-abs(glint.x)*2.);
    color+=vec3(1.58,1.82,2.2)*lens;
  }
  gl_FragColor=vec4(film(color),1.);
}`

export const stoneVertex=`
varying vec3 coord,slope;
varying float shadow;
#ifndef USE_INSTANCING
attribute float sunlight;
#endif
void main(){
  vec4 pos=vec4(position,1.);
  #ifdef USE_INSTANCING
    pos=instanceMatrix*pos;
    mat3 basis=mat3(instanceMatrix);
    vec3 stretch=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
    slope=basis*(normal/stretch);
    shadow=.73;
  #else
    slope=normal;
    shadow=sunlight;
  #endif
  coord=pos.xyz;
  gl_Position=projectionMatrix*modelViewMatrix*pos;
}`
export const stoneFragment=common+`
uniform sampler2D regolith;
varying vec3 coord,slope;
varying float shadow;
void main(){
  if(eclipse&&coord.y<-.006)discard;
  vec3 n=normalize(slope);
  // Blend three projections, so near-vertical crater walls keep rock grain.
  vec3 weights=n*n;
  vec3 st=coord*vec3(.137,.137,.137);
  vec3 pores=vec3(texture2D(regolith,st.yz*vec2(1.,2.)).r,
                  texture2D(regolith,st.xz*vec2(1.,2.)).r,
                  texture2D(regolith,st.xy*vec2(1.,2.)).r);
  float dust=dot(pores,weights);
  vec2 uv=coord.xz*vec2(.041,.082)+coord.y*vec2(.018,.021);
  float coarse=texture2D(regolith,uv).r;
  float grain=texture2D(regolith,uv*16.8+vec2(.26,.4)).r;
  // Perturb the tangent plane by the local derivative of the height signal.
  vec3 rx=dFdx(coord),ry=dFdy(coord),a=cross(ry,n),b=cross(n,rx);
  float det=dot(rx,a),relief=.053*dust+.009*grain;
  n=normalize(max(abs(det),.00000001)*n-sign(det)*(dFdx(relief)*a+dFdy(relief)*b));
  float rock=clamp(.44+.82*(coarse-.48)+1.13*(dust-.5)+.86*(grain-.5),.08,.9);
  vec3 sun=normalize(vec3(.84,.24,-.54));
  float sunlit=max(dot(n,sun),0.)*shadow;
  vec3 color;
  float depth=smoothstep(8.,64.,-coord.z);
  if(eclipse){
    float reflection=pow(max(dot(reflect(normalize(coord-cameraPosition),n),sun),0.),8.);
    float cracks=abs(.17+coord.y*.15+.36*coarse+.124*grain+.036*coord.x);
    float ember=exp(-abs(fract(cracks)-.5)*217.)*smoothstep(.58,.78,rock);
    vec3 warm=vec3(.92,.187,.044);
    color=vec3(.023,.023,.047)*rock*(.19+max(0.,n.y)*.33);
    color+=warm*(.14+.86*exposure)*(.37*rock*sunlit+reflection*.43);
    color+=warm*ember*(.32+.19*sin(seconds*.77+coord.x));
    color=mix(color,vec3(.155,.041,.031)*(.45+exposure),depth*.51);
  }else{
    color=rock*rock*(vec3(.037,.049,.073)*max(0.,.45+.49*n.y)+vec3(.93,.886,.82)*sunlit);
    color+=vec3(.008,.016,.035)*smoothstep(-.12,.42,-n.x);
    color=mix(color,vec3(.06,.09,.15),depth*.42);
  }
  gl_FragColor=vec4(film(color),1.);
}`

export const lakeFragment=common+`
uniform sampler2D reflected,regolith;
varying vec3 coord;
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  vec2 waves=coord.xz*vec2(.12,.63);
  float f=texture2D(regolith,waves+seconds*vec2(.013,.045)).r;
  float g=texture2D(regolith,waves*.62-seconds*vec2(.022,.045)).r;
  float scale=.014+.034*(1.-smoothstep(4.,22.,-coord.z));
  vec2 bend=vec2((f-g)*.44,(f+g-.94))*scale;
  vec2 st=clamp(vec2(uv.x,1.-uv.y)+bend,vec2(.003),vec2(.997));
  vec3 reflection=texture2D(reflected,st).rgb;
  float fresnel=pow(1.-abs(normalize(cameraPosition-coord).y),4.);
  float heat=exp(-abs(st.x-centre.x)*18.)*exposure;
  vec3 water=reflection*vec3(.82,.64,.72)*(.65+.4*fresnel);
  water+=vec3(.041,.042,.075)+vec3(.47,.12,.023)*heat*max(0.,f-g);
  gl_FragColor=vec4(water*(.4+.6*smoothstep(0.,.21,uv.y)),1.);
}`
