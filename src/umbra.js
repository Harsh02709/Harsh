// The boy has no opaque mesh. Only the contours of the cloth, the wisps
// around his head and the light falling into his eyes describe a figure.
const space=`#version 300 es
precision highp float;
precision highp int;
uniform vec2 viewport;
uniform vec4 camera,gait,look,eyes;
uniform float time;
const float pi=3.14159265, tau=6.2831853;
const vec3 frost=vec3(.78,.95,1.);
const vec3 blue=vec3(.23,.57,.92);
const vec3 ember=vec3(1.,.29,.092);
const vec3 copper=vec3(1.,.665,.36);
const vec3 lilac=vec3(.61,.44,.96);
float sq(float x){return x*x;}
mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 yaw(vec3 p,float a){p.xz=spin(-a)*p.xz;return p;}
vec3 root(){return vec3(.056*gait.y,1.676+gait.w,0.);}
vec3 mask(vec3 p){
  p.yz=spin(look.y)*p.yz;
  p.xy=spin(look.z)*p.xy;
  return yaw(p,look.x)+root();
}
vec2 project(vec3 p){
  vec2 plane=p.xy+vec2(camera.x,-camera.y);
  return plane*camera.z/(1.-.105*p.z);
}
`
export const vertex=`#version 300 es
void main(){gl_Position=vec4(vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.,0.,1.);}`

// Low-frequency scattered light only. The contact light follows the
// traveller. The negative space between the two irises stays black.
export const fragment=space+`
out vec4 color;
// When the camera reaches the eye, the same light that described his
// silhouette is drawn into fine cords orbiting the iris. Their common
// centre follows the gaze, even during a small saccade.
vec3 eclipse(vec2 xy,float strength){
  float radius=.299+.066*look.w;
  float r=length(xy);
  float dist=r-radius;
  if(dist<0.||dist>.505)return vec3(0.);
  float angle=atan(xy.y,xy.x);
  float wave=angle*3.+sin(angle*5.-time*2.)*.56+time*1.73;
  float field=dist*(1.+.27*sin(wave)+.22*cos(5.*angle-time*2.1));
  float thread=sin(146.*field+sin(field*30.-wave)*1.26+wave);
  float flare=.21+.79*sq(sin(wave*.5+field*13.));
  vec3 c=mix(vec3(.19,.44,.67),vec3(.95,.68,.35),.5+.5*cos(angle+time*.95));
  vec3 dust=c*(.15+.43*sq(.5+.5*thread))*exp(-15.*field)*flare;
  return strength*(dust+frost*.71*exp(-136.*dist));
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*viewport)/viewport.y;
  vec2 w=uv/camera.z-vec2(camera.x,-camera.y);
  vec2 q=w-root().xy;
  float r=length(q*vec2(1.,.87));
  float outside=smoothstep(.24,.315,r);
  vec3 rim=mix(blue,lilac,smoothstep(-.4,.39,q.x));
  vec3 aura=rim*(.175*exp(-6.*abs(r-.32))+.066*exp(-3.3*r))*outside;
  aura+=vec3(.048,.083,.143)*exp(-2.8*length((w-vec2(0.,.94))*vec2(1.54,.79)))*outside;
  aura+=ember*.32*exp(-length((w-vec2(-.11,1.399+gait.w))*vec2(4.5,15.)));
  aura+=frost*exp(-abs(w.y)*31.-abs(w.x)*2.4)*.12;
  aura+=blue*exp(-abs(w.y)*7.-abs(w.x)*1.8)*.073;
  for(int i=0;i<2;i++){
    float side=float(i)*2.-1.;
    vec3 eye=mask(vec3(.101*side,-.024,.224));
    vec2 d=(uv-project(eye))/camera.z;
    float vis=smoothstep(.06,.17,eye.z);
    aura+=vec3(.077,.137,.167)*exp(-length(d*vec2(16.,27.)))*smoothstep(.026,.043,length(d))*eyes.z*vis;
  }
  float pull=smoothstep(.42,1.,look.w);
  if(pull>0.){
    vec2 gaze=vec2(.101+.0266*eyes.x,-.024+.076*(.143*eyes.y-.035));
    vec3 iris=mask(vec3(gaze,.249*sqrt(max(.01,1.-sq(gaze.x/.27)-sq(gaze.y/.297)))));
    vec2 xy=(uv-project(iris))*(1.-.105*iris.z)/(.076*camera.z);
    aura*=1.-pull;
    aura+=eclipse(xy,pull*eyes.z);
  }
  color=vec4(aura*camera.w,1.);
}
`

export const dustVertex=space+`
uniform float stock,stepLength;
out vec3 ink;

// Integer mixing keeps a grain attached to the same strand as the head turns.
uint scramble(uint v){
  v^=v>>16; v*=0x7feb352du; v^=v>>15; v*=0x846ca68bu;
  return v^(v>>16);
}
float sample1(uint v){return float(scramble(v))*(1./4294967296.);}
vec3 limb(vec3 from,vec3 to,float u,float a,float radius){
  vec3 axis=normalize(to-from),right=normalize(cross(vec3(0.,0.,1.),axis));
  return mix(from,to,u)+radius*(right*cos(a)+cross(axis,right)*sin(a));
}
vec3 night(float h){return mix(blue,lilac,h);}

// The iris is a ring of spinning fibres. A ribbon splits at the pupil
// and bends over it. The glint never enters the black centre.
vec3 eyeGrain(float s,float u,float v,float w,float j,float h){
  float open=eyes.z*(.93+.019*s-.095*eyes.w);
  float x=2.*u-1.,y=0.;
  float dx=.35*eyes.x*s;
  float dy=.143*eyes.y-.035;
  float radius=.299+.066*look.w+.04*eyes.w;
  float arch=pow(max(0.,1.-x*x),.8);
  float slant=-.143*x-.073;
  float top=slant+open*arch*(.474-.055*x);
  float bottom=slant-open*arch*.323;
  vec3 shade=mix(frost,vec3(.53,1.,.91),h);
  if(w<.235){
    float side=w<.135?1.:-1.;
    float line=side>0.?top:bottom;
    y=line+(.026+.041*smoothstep(.75,1.,v))*sin(7.6*x+v*4.+1.9*time)*arch+(v-.5)*(.068+.19*j*j)*arch;
    ink=shade*(.14+.72*h)*(.54+.46*arch)*(.64+.36*open);
    if(j>.855){y+=side*(.083+.13*v)*arch*open;ink*=.29;}
  }else if(w<.754){
    float ray=floor(u*313.);
    float f=sample1(uint(ray)+714u);
    float a=tau*ray/313.+.26*time+.035*sin(3.*time+6.*f)+.43*v*v;
    float r=radius+v*v*(.105+.34*f);
    x=dx+cos(a)*r;
    y=dy+sin(a)*r;
    float b=pow(max(0.,1.-x*x),.8);
    float gap=(.408-.028*x)*b;
    float lean=-.143*x-.073;
    float clip=smoothstep(0.,.063,open*gap-abs(y-lean+.031-.07*b*open));
    ink=mix(night(f),shade,.7)*(1.-v*.77)*(.17+.79*f*f)*clip;
    if(f>.918)ink=mix(ink,copper*clip*(1.-v),.85);
  }else if(w<.955){
    // A bent accretion stream changes from a hairline into a ring
    // as the lens approaches. It tears into threads during a blink.
    float end=sin(pi*u);
    float curve=sqrt(max(0.,sq(radius+.018)-sq(x-dx)));
    float direction=w<.874 ? 1. : -1.;
    float band=.013*sin(6.*x+tau*v+time*2.)+.041*(v-.5);
    y=mix(slant,dy+.10*(x-dx)+direction*(curve+.044*end)+band,open);
    y+=open*.083*direction*pow(j,4.)*sin(7.*x+v*4.+time);
    ink=mix(shade,copper,.29)*end*(.14+look.w*.56);
  }else{
    // Subtle creases above the lids bend up towards the centre.
    y=slant+.635-.288*x+.135*arch+(.15*j+.016)*v;
    x*=.863;
    ink=mix(frost,blue,v)*.32*arch;
  }
  float dist=length(vec2(x-dx,y-dy));
  ink*=mix(1.,smoothstep(radius-.021,radius+.006,dist),smoothstep(.29,.75,eyes.z));
  vec2 xy=vec2(s*(.101+.076*x),-.024+.076*y);
  float z=.249*sqrt(max(.01,1.-sq(xy.x/.27)-sq(xy.y/.297)));
  vec3 p=mask(vec3(xy,z));
  ink*=smoothstep(.014,.12,p.z);
  return p;
}

void main(){
  uint id=uint(gl_VertexID)*11u;
  // Neighbouring vertices share a part so mobile GPUs branch together.
  float k=(float(((gl_VertexID/32)*377)%997)+.5)/997.;
  float u=sample1(id+1u),v=sample1(id+2u),w=sample1(id+3u);
  float h=sample1(id+4u),j=sample1(id+5u),s=sample1(id+6u)>.5?1.:-1.;
  vec3 scatter=vec3(sample1(id+7u),sample1(id+8u),sample1(id+9u))-.5;
  float a=v*tau, yawBody=gait.z, walk=gait.y, bob=gait.w;
  float pull=smoothstep(.42,1.,look.w);
  // A straight contact stroke cancels the root velocity on planted
  // feet. The return stroke swings through the air on an arc.
  float stride=cos(gait.x)*walk*s;
  float triangle=asin(cos(gait.x))*2./pi;
  float lift=max(0.,-sin(gait.x)*s)*walk;
  float size=1.,spread=.011;
  vec3 p;
  ink=vec3(0.);
  if(k<.004&&time>6.56){
    // A single star slips away as he tries to smile.
    float fall=clamp((time-7.02-.29*j)/1.07,0.,1.);
    float path=fall*fall;
    vec3 start=mask(vec3(-.113,-.056,.217));
    p=start+vec3(.016*sin(5.*path),-.315*path,-.048*path);
    ink=mix(frost,blue,w)*(.047+.11*h)*(1.-path)*smoothstep(6.79,7.31,time);
    spread=.002+.013*path+.013*pow(u,6.);
    size=.64+.74*pow(u,7.);
  }else if(k<.226){
    p=eyeGrain(s,u,v,w,j,h);
    spread=.0013+.003*j*j;
    size=.91;
    ink*=1.73-.73*smoothstep(.37,1.2,camera.z);
  }else if(k<.236){
    float x=2.*u-1.;
    float arc=.051*x;
    float y=-.154+.004*x+eyes.w*(.013*x*x-.003+.007*x)-.003*x*x;
    p=mask(vec3(arc,y,.211-.005*x*x));
    ink=mix(copper,frost,.61)*(.12+.29*h)*(.39+.92*eyes.w)*smoothstep(.08,.17,p.z)*(1.-x*x*.76);
    spread=.002+.008*j*j;
  }else if(k<.345&&pull>.0){
    // Thirty broken paths unfurl from the dark centre, then draw tight.
    float path=floor(30.*v);
    float seed=sample1(uint(path)+715u);
    float turn=u*tau+(time-5.2)*(.61+seed*.9)+path;
    float r=.369+.029*w+.42*pow(seed,1.6)*pull;
    float wave=turn*3.+sin(turn*5.-time*2.)*.56+time*1.73;
    r+=pull*(.056*cos(wave)+.081*sin(turn*2.-path+time))*(seed+.24);
    vec2 q=vec2(cos(turn),sin(turn))*r;
    q.x*=1.+.61*seed*pull;
    q=spin((time-5.4)*.4+seed*.38)*q;
    float visibility=smoothstep(.365,.388,length(q))*smoothstep(.23,.6,eyes.z);
    q+=vec2(.35*eyes.x,.143*eyes.y-.035);
    vec2 xy=vec2(.101,-.024)+q*.076;
    p=mask(vec3(xy,.249*sqrt(max(.01,1.-sq(xy.x/.27)-sq(xy.y/.297)))));
    ink=mix(blue,frost,seed)*(.027+.167*pow(h,3.))*pull*visibility*(.61+.39*cos(turn*2.+seed*3.));
    spread=.0006+.016*pow(w,8.);
    size=.82;
  }else if(k<.395){
    // Chin, cheek and ear dissolve into a void. No face texture.
    float y=u*2.-1.;
    float r=sqrt(max(0.,1.-y*y));
    vec3 n=vec3(r*cos(a),y,r*sin(a));
    vec3 b=mask(n*vec3(.271-.064*max(0.,-y),.299,.245));
    p=b;
    float edge=pow(max(0.,1.-abs(n.z*cos(look.x)-n.x*sin(look.x))),5.);
    ink=mix(blue,copper,smoothstep(.05,.31,-n.y)*.67)*(.39*edge+.014);
    if(w<.084){
      p=mask(vec3(s*(.251+.041*cos(a)),.059*y-.049,.046*r*sin(a)));
      ink=mix(copper,lilac,h)*(.054+.3*h*h)*smoothstep(-.04,.06,p.z);
    }
    spread=.011+.035*pow(w,6.);
  }else if(k<.534){
    // Ink-like strokes combed over the forehead. Each taper is an
    // independent cubic with a few stray fibres lifted off its edge.
    int n=int(v*14.);
    vec3 b=vec3(.082,.27,.12),c,d,e;
    if(n==0){c=vec3(-.023,.29,.28);d=vec3(-.043,.131,.286);e=vec3(-.215,.075,.19);}
    else if(n==1){c=vec3(-.032,.38,.2);d=vec3(-.255,.121,.21);e=vec3(-.318,.16,.085);}
    else if(n==2){c=vec3(-.02,.2,.28);d=vec3(-.03,.073,.28);e=vec3(-.108,.052,.24);}
    else if(n==3){c=vec3(-.102,.41,.19);d=vec3(-.243,.283,.15);e=vec3(-.306,.258,.087);}
    else if(n==4){c=vec3(.17,.321,.23);d=vec3(.19,.112,.24);e=vec3(.298,.076,.073);}
    else if(n==5){c=vec3(.297,.323,.13);d=vec3(.221,.127,.163);e=vec3(.347,.126,.038);}
    else if(n==6){c=vec3(.091,.205,.258);d=vec3(.074,.156,.27);e=vec3(.183,.079,.211);}
    else if(n==7){c=vec3(.038,.389,.089);d=vec3(-.158,.31,.028);e=vec3(-.2,.408,-.018);}
    else if(n==8){c=vec3(.141,.35,.089);d=vec3(.19,.302,-.094);e=vec3(.24,.36,-.144);}
    else if(n==9){c=vec3(.036,.218,.27);d=vec3(.069,.136,.28);e=vec3(-.035,.085,.24);}
    else{
      b=vec3(.206*s,.201,.094);
      float z=float(n-10)*.088;
      c=vec3(.307*s,.119,.196-z);
      d=vec3(.217*s,-.042,.188-z);
      e=vec3((.217+.33*z)*s,-.092-.36*z,.131-z);
    }
    float f=sample1(uint(n)+82u);
    e.x-=.023*sin(time*2.7+f*6.);
    e.y+=.014*cos(time*3.2+w*.15+f*5.);
    vec3 l=mix(b,c,u),m=mix(c,d,u),r=mix(d,e,u);
    vec3 tangent=normalize(mix(m,r,u)-mix(l,m,u));
    vec3 across=normalize(cross(tangent,vec3(.05,.08,1.)));
    float width=(.064+.032*f)*pow(max(0.,sin(pi*u)),.91)+.015*(1.-u);
    float ribbon=floor(w*31.)/30.-.5;
    vec3 hair=mix(mix(l,m,u),mix(m,r,u),u)+width*across*ribbon;
    hair.z+=width*(.19-1.18*sq(ribbon));
    p=mask(hair);
    float light=.13+.75*pow(abs(ribbon)*2.,5.)+.36*pow(abs(cos(u*4.+f*4.)),8.);
    ink=mix(night(f),frost,.33)*light*(.15+.85*sample1(uint(w*31.)+83u));
    ink*=smoothstep(-.088,.127,p.z)*(.84+.88*u);
    spread=.003+.009*h+.068*pow(j,9.);
  }else if(k<.588){
    // Windward sweep behind the ears, visible mainly in profile.
    float lane=floor(v*19.)/19.;
    float theta=pi*(lane+1.);
    float tip=sample1(uint(v*19.)+21u);
    float angle=u*(1.46+.97*tip);
    float r=.298+.06*sin(pi*u)+.034*(w-.5)*(1.-u);
    vec3 hair=vec3(sin(angle)*cos(theta)*r,cos(angle)*.335,sin(angle)*sin(theta)*r);
    hair.z-=pow(u,4.)*(.062+.127*tip+.032*sin(time*2.8+lane));
    hair.y+=.12*pow(u,6.)*sin(23.*lane);
    p=mask(hair);
    ink=mix(blue,frost,.2)*(.11+.38*h)*smoothstep(.242,.33,length(p.xy-root().xy));
    spread=.016+.042*pow(j,9.);
  }else if(k<.672){
    // Coiled scarf and a loose, wind-bent end.
    if(w<.56){
      float radius=.212+.047*sin(u*pi);
      p=vec3(cos(a)*radius,1.312+.133*u-.039*sin(a+.5)+.009*sin(3.*a+u*14.),sin(a)*radius);
      ink=mix(ember,copper,h)*(.22+.29*sq(cos(14.*u+2.*a)));
    }else{
      float f=sin(6.*u-3.6*time);
      float tip=1.-.71*u;
      p=vec3(-.137-.36*u+.11*sin(u*6.+time)*u,
        1.365+.17*u*f+.1*u+(v-.5)*.15*tip,
        -.104-.862*u+.074*u*cos(u*7.-3.*time));
      ink=mix(ember,copper,h)*(.24+.9*sq(2.*v-1.));
      spread+=.064*u*u;
    }
    p=yaw(p,yawBody);
    p.y+=bob;
    ink*=.18+.82*smoothstep(-.1,.13,p.z)+.68*smoothstep(.18,.39,abs(p.x));
  }else if(k<.792){
    float coat=.188+.046*sq(1.-u)+.042*smoothstep(.74,.95,u);
    float pleat=1.+.048*cos(a*13.+1.5*u+sin(time*3.2));
    p=vec3(cos(a)*coat*pleat,.614+.77*u+.047*cos(a)*stride*s*(1.-u),
      sin(a)*coat*.74*pleat-.098*(1.-u)*(1.-u)*(.6+walk)+walk*.077*(u-.5));
    p.y+=bob;
    p=yaw(p,yawBody);
    ink=night(h)*(.14+.29*sq(sin(7.*a))+.36*smoothstep(.12,.23,abs(p.x)));
    if(u<.031||abs(a-1.57)<.038)ink=frost*.75;
    if(abs(a-1.4)<.062&&abs(fract(6.*u)-.5)<.064)ink=copper*1.6;
    if(u>.77)ink*=1.-smoothstep(.79,1.,u);
    spread+=.055*pow(w,9.);
  }else if(k<.912){
    vec3 from,hinge,to;
    float r;
    if(k<.852){
      from=vec3(.184*s,1.314+bob,.023*walk);
      hinge=vec3(.25*s,1.07+bob,-stride*.128-.05);
      to=vec3(.257*s,.80+bob+.105*stride*stride,-stride*.263+.05);
      // Fold the sleeve into a cuff and a tapered hand.
      r=.073-.034*u;
      if(u>.825){
        from=to;
        hinge=to;
        to+=vec3(-.009*s,-.098,-.016*stride);
        u=.5+.5*(u-.825)/.175;
        r=.044*sqrt(max(0.,1.-sq((u-.676)*3.06)));
      }else u/=.825;
    }else{
      from=vec3(.097*s,.805+bob,0.);
      float foot=mix(triangle*walk*s,stride,smoothstep(0.,.2,lift))*stepLength;
      hinge=vec3(.102*s,.441+.07*lift+bob,.49*foot+.164*lift+.026);
      to=vec3(.114*s,.088+.156*lift,foot-.049*lift);
      r=.082-.045*u;
      if(u>.89){
        from=to;hinge=to;
        to+=vec3(0.,-.039-.064*lift,.155);
        u=.5+.5*(u-.89)/.11;
        r=.057;
      }else u/=.89;
    }
    p=u<.5 ? limb(from,hinge,2.*u,a,r) : limb(hinge,to,2.*u-1.,a,r);
    p=yaw(p,yawBody);
    ink=mix(blue,frost,.4*h)*(.32+.47*j)*(.48+.52*smoothstep(-.18,.08,p.z));
    if(u>.924&&u<.962)ink=copper*.83;
  }else if(k<.966){
    float lane=floor(v*8.);
    float theta=u*tau+time*(.14+.054*lane);
    float radius=.397+.016*lane+.095*cos(theta+lane+time*.42);
    p=vec3(cos(theta)*radius,sin(theta)*radius,0.);
    p.yz=spin(.148*lane-.39)*p.yz;
    p.xy=spin(.43*sin(time*.45+lane))*p.xy;
    p+=root();
    float spark=smoothstep(.74,1.,cos(u*tau+lane*7.));
    ink=mix(lilac,frost,w)*(.057+.42*spark)*smoothstep(.276,.35,length(p.xy-root().xy));
    spread=.003+.056*pow(j,5.);
    size=1.+1.22*spark*h*h;
  }else{
    // Shed a wake of motes, catching a glimmer at ground level.
    float cycle=fract(u+time*.121);
    p=vec3(.39*s+scatter.x*.5-w*cycle*1.88,cycle*2.7,-.2+scatter.z);
    p.x+=.3*sin(p.y*3.+time*.56+v*3.);
    float fade=sin(cycle*pi)*smoothstep(.29,.42,length(p.xy-root().xy));
    ink=mix(blue,copper,h)*(.2+.7*pow(j,5.))*fade;
    size=1.2+2.6*pow(j,6.);
    if(w<.29){
      p=vec3(scatter.x*3.,.11*scatter.y*w,scatter.z*.33);
      ink=frost*.32;
      size=1.2;
    }
  }
  p+=scatter*spread;
  // The near eye keeps its fine strands when the camera pushes in.
  float px=viewport.y*camera.z;
  float point=clamp(.78+.0027*px,1.22,4.48);
  if(k<.226)point*=1.-.188*pull;
  float density=clamp(.69*pow(px/point/210.,1.69),.10,4.8);
  gl_PointSize=max(1.,point*size);
  if(k>.236)ink*=k<.395?3.2:(k>.966?2.8:6.4);
  bool focus=(k<.226&&s>0.)||(k>=.236&&k<.345);
  if(!focus)ink*=1.-pull;
  if(k<.226&&w>.955)ink*=1.-pull;
  ink*=camera.w*density*stock*(.18+1.83*h*h)*(.83+.17*sin(time*3.+u*61.));
  gl_Position=vec4(project(p)*vec2(2.*viewport.y/viewport.x,2.),0.,1.);
}
`
export const dustFragment=`#version 300 es
precision highp float;
in vec3 ink;
out vec4 color;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  color=vec4(ink*exp(-3.64*dot(p,p)),0.);
}
`
