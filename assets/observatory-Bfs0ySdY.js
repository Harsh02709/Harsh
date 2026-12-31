import{v as G}from"./index-DuNxzSUg.js";import{s as X,w as Y}from"./quality-xfqZVdJA.js";function j(){const i=new Uint8Array(262144);let e=5373;for(let h=0;h<i.length;h++)e^=e<<13,e^=e>>>17,e^=e<<5,i[h]=e>>>24;return i}const g=`#version 300 es
precision highp float;
uniform vec2 viewport;
uniform vec4 orbit;
uniform vec3 lens;
uniform float time,clock,shell,end;
uniform vec3 flower;
const float pi=3.14159265;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float sq(float a){return a*a;}
const vec3 pearl=vec3(.84,1.,.95);
const vec3 jade=vec3(.055,.68,.625);
const vec3 violet=vec3(.43,.32,.86);
const vec3 coral=vec3(1.,.24,.127);
const vec3 honey=vec3(1.,.711,.345);
vec2 centre(vec3 body){
  return vec2((body.x-.5)*viewport.x/viewport.y,.5-body.y);
}
`,V=g+`
flat out mat2 fieldRoll,skyYaw,skyPitch,globeRoll;
void main(){
  fieldRoll=turn(-.12*orbit.x-.063*time);
  skyYaw=turn(.123*time+orbit.x*.067);
  skyPitch=turn(.18+.2*sin(.82*time)+orbit.y*.052);
  globeRoll=turn(-.525-.062*orbit.x-.23*time);
  gl_Position=vec4(vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.,0.,1.);
}`,W=g+`
uniform sampler2D sky,grain;
flat in mat2 fieldRoll,skyYaw,skyPitch,globeRoll;
out vec4 outColor;
float fog(vec2 p){
  vec4 n=textureLod(grain,p/256.,0.);
  vec4 m=textureLod(grain,p.yx*2.19/256.,0.);
  float a=.51*n.r+.26*m.g;
  a+=.145*textureLod(grain,p*4.4/256.,0.).b+.085*textureLod(grain,p*9.14/256.,0.).a;
  return a;
}
vec3 space(vec2 dir){
  vec3 r=normalize(vec3(dir,.993));
  r.xz=skyYaw*r.xz;
  r.yz=skyPitch*r.yz;
  vec2 uv=vec2(.56+atan(r.x,r.z)/(2.*pi),.61+asin(clamp(r.y,-1.,1.))/pi);
  vec3 field=textureLod(sky,uv,.23).rgb;
  float haze=fog(dir*5.+7.3+time*.13);
  float filaments=fog(dir*26.+haze*3.+.2*time);
  float density=pow(haze*.74+filaments*.46,4.);
  vec3 hazeTint=mix(vec3(.025,.123,.196),vec3(.064,.205,.319),orbit.w);
  hazeTint=mix(hazeTint,vec3(.239,.108,.198),end);
  return vec3(.006,.009,.023)+pow(max(field-.069,vec3(0.)),vec3(1.47))*
    vec3(.85,1.,1.18)*(.475+.52*filaments)+hazeTint*density;
}

// The only solid surface is the shadow under the moving filaments.
// The pearl rim dissolves as the points lift away from the sphere.
const float innerRim=-.003,outerRim=.004;
vec3 umbra(vec3 sky,vec2 p,float r){
  float rim=r-1.;
  vec2 sun=vec2(-.8,.6);
  float angle=dot(p,sun)/max(.01,r);
  float key=pow(max(0.,angle),4.);
  vec3 atmosphere=mix(violet*.83,jade,smoothstep(-.85,.84,angle));
  if(rim<outerRim){
    float z=sqrt(max(0.,1.-r*r));
    float veil=.5+.5*sin(p.x*3.+p.y*4.4+z*2.);
    vec3 core=vec3(.004,.011,.026)+atmosphere*(.06+.17*veil)*(.55+key);
    if(r<1.){
      // Current lines are advected over the near hemisphere, following its
      // curvature even right at the limb. Backlight catches the far edge.
      vec2 plane=globeRoll*p;
      plane.x+=.29*z;
      vec2 st=vec2(atan(plane.x,z),asin(clamp(plane.y,-1.,1.)));
      st.x-=clock*.059+.32*orbit.x+time*1.51;
      st.y+=.09*cos(.32*clock)+.16*orbit.y;
      float swell=fog(3.*st);
      float eddy=fog(7.2*st+swell*2.);
      float tide=st.y+.13*cos(st.x*4.+swell)+swell*.32+.117*eddy;
      float threads=pow(.5+.5*cos(185.*tide+eddy*6.),7.);
      vec3 silk=mix(vec3(.22,.157,.43),vec3(.111,.723,.79),smoothstep(-.61,.58,angle));
      core+=silk*(.055+.43*threads)*(.13+pow(eddy,2.))*(.42+.65*veil);
    }
    sky=mix(core,sky,smoothstep(innerRim,outerRim,rim));
  }
  vec3 edge=mix(atmosphere,pearl,.62*key);
  sky+=edge*(.38+key)*(.35*exp(-abs(rim)*9.)+.84*exp(-abs(rim)*80.));
  sky+=edge*(.084+.24*key)*exp(-abs(rim)*2.77);
  float glint=length(p-sun);
  sky+=pearl*(.88*exp(-glint*27.)+.35*exp(-glint*5.));
  return sky;
}
void main(){
  vec2 uv=gl_FragCoord.xy/viewport;
  vec2 xy=(uv-.5)*vec2(viewport.x/viewport.y,1.);
  vec2 q=vec2(0.);
  float r=0.;
  if(shell>0.){
    q=(xy-centre(lens))/lens.z;
    r=length(q);
  }
  // The opaque interior covers the sky completely. Keep both layers
  // along the antialiased rim and throughout the shell's dissolve.
  vec3 col=vec3(0.);
  if(shell<1.||r-1.>innerRim){
    vec2 field=fieldRoll*(xy+.04*orbit.xy);
    col=space(field*(1.-.26*orbit.w));
    if(orbit.w>0.){
      float halo=exp(-length(field*vec2(1.5,2.31))*3.1);
      col+=vec3(.023,.108,.223)*halo*orbit.w;
    }
  }
  if(shell>0.)col=mix(col,umbra(col,q,r),shell);
  if(end>0.){
    vec2 q=(xy-centre(flower))/flower.z;
    float hot=length((q-vec2(0.,.22))*vec2(1.24,1.72));
    col+=(vec3(.316,.033,.058)*exp(-hot*2.)+vec3(.53,.141,.044)*exp(-hot*6.))*end;
    col+=vec3(.23,.06,.127)*end*exp(-abs(q.y+.08)*16.-abs(q.x)*1.81);
  }
  col*=1.-.52*dot(uv-.5,uv-.5);
  col+=.009*(hash(gl_FragCoord.xy)-.5);
  outColor=vec4(col,1.);
}`,K=g+`
uniform float particleScale;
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

// Fold the surface along fluid parallels. A second population winds
// around the sphere and breaks free on the way to the work index.
vec2 planet(float i,float a,float b,float c,float d,float f,float h,float side,out vec3 colour){
  // Seven of every 22 pairs trace closed circular orbits. A golden-ratio
  // step fills both halves evenly, even at the smaller software point count.
  float lane=mod(i,22.);
  vec3 p;
  float mask;
  if(lane>=7.){
    float phi=pi*(side*a+1.)+.059*clock+orbit.x*.38+time*1.51;
    float y=b*2.-1.;
    float band=floor(b*51.);
    if(c<.46)y=(band+.5+.068*(h-.5))/25.5-1.;
    float w=sqrt(max(0.,1.-y*y));
    float longitude=phi+.86*y+.24*sin(y*7.);
    float fold=sin(longitude*3.+y*4.1+.17*clock)*.47+.41*cos(longitude*2.-y*6.2+.11*clock);
    float angle=asin(y)+w*(.311*fold+.07*cos(5.*longitude+11.*y));
    p=vec3(cos(angle)*cos(longitude),sin(angle),cos(angle)*sin(longitude));
    float seam=.5+.5*cos(22.*y+3.*fold);
    float swell=.022*sin(phi*6.-angle*8.+fold)+.031*pow(f,8.);
    p*=1.+swell+.022*(h-.5);
    p.yz=turn(-.25+.14*orbit.y+.16*sin(.3*clock+time))*p.yz;
    p.xy=turn(.525+.062*orbit.x+.23*time)*p.xy;
    float light=clamp(.44+dot(p,vec3(-.7,.65,.1)),0.,1.);
    colour=mix(vec3(.101,.23,.674),jade,.48+.49*sin(3.*y+fold+.6));
    colour=mix(colour,pearl,.68*pow(seam,3.)+.17*light);
    if(mod(band,9.)<.99&&c<.46)colour=vec3(1.,.661,.516);
    colour*=mix(.28,.96,light)*(.25+.78*seam)*(c<.46?1.52:1.);
    mask=smoothstep(-.04,.13,p.z);
  }else{
    float radius=1.13+.079*lane;
    float phase=pi*(1.+side*fract(floor(i/22.)*.61803399));
    float spin=.22*clock/(radius*sqrt(radius))+.32*orbit.x+1.43*time;
    float azimuth=phase+spin;
    float dust=(f-.5)*(.009+.056*pow(b,3.));
    // All seven lanes share the same tilted equatorial plane. Near
    // particles pass across the globe, the far arc slips behind its limb.
    p=vec3((radius+dust)*cos(azimuth),.017*(h-.5),(radius+dust)*sin(azimuth));
    p.yz=turn(.355+.118*orbit.y+.018*sin(clock*.35))*p.yz;
    p.xy=turn(.50+.42*time+.105*orbit.x)*p.xy;
    mask=max(smoothstep(.987,1.012,length(p.xy)),step(0.,p.z));
    float blaze=pow(.5+.5*cos(phase+lane*2.4),32.);
    float lightSide=.5+.5*sin(azimuth+lane*.39);
    colour=mix(vec3(.43,.393,.91),vec3(.21,.925,.995),lightSide);
    if(lane==2.||lane==5.)colour=mix(honey,vec3(1.,.49,.511),f);
    colour=mix(colour,pearl,.53*blaze);
    colour*=(.24+.62*d+.71*blaze)*(.94+.15*cos(lane*2.));
    if(lane==6.)colour*=.78;
  }
  if(h>.963)colour+=pearl*.78;
  colour*=mix(lane<7.?mask:.08+.92*mask,1.,1.-shell);
  return centre(lens)+p.xy*lens.z;
}

// Open several whorls in three dimensions. The creases curl back at
// their tips, with a fringe of pollen and a low pool of radiating light.
vec2 blossom(float a,float b,float c,float d,float f,float g,float h,float side,out vec3 colour){
  float opening=smoothstep(8.87,9.95,time);
  float layer=floor(g*3.);
  float count=8.-layer;
  float u=side*a;
  float t=sqrt(b);
  if(f<.195)u=side*(.997+.007*(c-.5));
  if(c<.22&&f>=.195)u=(floor((u+1.)*7.)+.5)/7.-1.;
  float phi=2.*pi*(floor(d*count)+.316*layer)/count+.134*clock+orbit.x*.55+time*.8;
  float reach=1.-layer*.23;
  float lift=.073+.304*layer+.041*sin(phi*3.+clock*.642);
  float arch=sin(t*pi);
  float width=(.33-layer*.04)*pow(max(arch,0.),.735);
  float unfold=.163+.837*opening;
  float span=reach*t*unfold+.043*arch;
  float y=t*(lift+(.85-.17*layer)*(1.-opening));
  y+=.256*t*t*t+.221*arch*u*u+.022*sin(4.*u+phi+clock*.35)*arch;
  vec3 p=vec3(span,y,width*u);
  p.xz=turn(phi)*p.xz;
  float vein=.53+.47*cos(15.*u+3.*t);
  colour=mix(honey,vec3(1.,.116,.232),smoothstep(.02,.96,t));
  colour=mix(colour,vec3(.427,.142,.792),t*.9*(1.-vein));
  colour*=.11+.28*vein;
  if(c<.22)colour*=2.58;
  if(f<.195)colour=mix(vec3(1.,.321,.316),vec3(1.,.897,.629),t)*1.49;
  colour*=.85-.46*sin(phi);
  if(g>.877){
    float seed=side*floor(a*56.);
    float stem=seed*pi*.181;
    float t2=h<.32?.98+.025*f:b;
    float w=.3*t2*t2*(.61+.253*sin(9.*seed))+.031*t2;
    p=vec3(w*cos(stem),t2*(.47+.17*sin(seed*6.5)),w*sin(stem));
    colour=vec3(1.,.74,.24)*(h<.32?1.42:.23);
  }
  p+=vec3(c-.5,h-.5,d-.5)*(.006+.122*pow(a,18.));
  p.yz=turn(.358+orbit.y*.12+.042*sin(clock*.52))*p.yz;
  if(g<.104){
    float ring=.112+.125*floor(d*9.)+.024*(b-.5)+.017*sin(.9*clock+floor(d*9.));
    float azimuth=pi*a*side;
    p=vec3(cos(azimuth)*ring,-.09+sin(azimuth)*ring*.123+.014*sin(7.*ring-clock*2.),sin(azimuth)*ring);
    colour=mix(vec3(.824,.127,.302),honey,c)*(.31-.21*d);
  }
  if(g>.968){
    float rise=fract(b+.061*clock);
    float theta=side*pi*a+.28*clock+rise;
    float dist=.23+rise*(.26+.63*c);
    p=vec3(cos(theta)*dist,.27+rise*.97,sin(theta)*dist);
    colour=mix(honey,coral,rise)*sin(rise*pi)*1.73;
  }
  return centre(flower)+p.xy*flower.z/(1.-p.z*.14);
}
vec2 butterfly(float a,float b,float c,float d,float f,float g,float h,float side,out vec3 col){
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
  col=blue*(.2+streak*.59)*(.25+.71*scallop);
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
  // The wings close on arrival, open for the full centre beat and
  // fold together again before the outer veins become petals.
  float fold=smoothstep(6.91,7.91,time)+1.-smoothstep(4.29,5.32,time);
  p.xz=turn(side*mix(flap,1.32,fold))*p.xz;
  p.xz=turn(.69*orbit.x+.68*(time-6.12)+.128*sin(clock*.57))*p.xz;
  p.yz=turn(.32*orbit.y+.14*cos(clock*.75))*p.yz;
  p.xy=turn(-.12+.13*(time-6.12))*p.xy;
  float scale=min(.39,.351*viewport.x/viewport.y);
  return p.xy*scale/(1.-.26*p.z);
}

void main(){
  float j=float(gl_VertexID);
  float side=2.*mod(j,2.)-1.,i=floor(.5*j);
  float a=hash(vec2(i,1.)),b=hash(vec2(i,3.)),c=hash(vec2(i,8.)),d=hash(vec2(i,30.));
  float f=hash(vec2(i,19.)),g=hash(vec2(i,72.)),h=hash(vec2(i,11.));
  float width=viewport.x/viewport.y;
  float pulse=.8+.2*sin(82.*c+1.25*clock);
  float stagger=.65*(f-.5)+.36*(b-.5);
  float unzip=.44*b+.15*(f-.5);
  float trail=smoothstep(.085+unzip,2.25+unzip,time);
  float arrive=smoothstep(3.23+stagger,5.36+stagger*.33,time);
  float leave=smoothstep(6.88+stagger*.18,8.18+stagger*.32,time);
  float grow=smoothstep(7.72+stagger*.52,9.14+stagger*.39,time);

  // Only evaluate shapes that contribute to this seed. In particular,
  // the spiral has zero weight on the opening globe and after arrival.
  vec2 xy=vec2(0.);
  vec3 value=vec3(0.);
  if(trail<.6){
    vec3 grain;
    xy=planet(i,a,b,c,d,f,h,side,grain);
    value=grain*.85;
  }
  if(trail>0.&&arrive<1.){
    float radius=.047+.92*b*b;
    float phi=1.15*(a-.5)*(.17+g*g)+.135*clock+time*.84+3.39*log(radius);
    if(trail<1.){
      // A pleated ribbon through the middle. A tangent sweep at each
      // end avoids a cloud of points dissolving between silhouettes.
      float r=(b-.5)*1.76;
      float phase=pi*(.98*r+1.42*trail)+.18*clock;
      float strand=(g-.5)*.083+.016*sin(phi);
      float bend=.167*sin(phase)+.144*side*cos(phase*1.6+f*.3);
      vec2 ribbon=vec2(r+.02*(a-.5),bend+strand+.033*sin(16.*r+4.*g));
      ribbon=turn(.61+.28*trail+orbit.x*.15)*ribbon*min(1.,width);
      xy=mix(xy,ribbon,smoothstep(0.,.6,trail));
      vec3 yarn=mix(vec3(.398,.173,.926),vec3(.071,.737,.788),.5+.5*side);
      if(f>.86)yarn=vec3(.897,.647,.41);
      value=mix(value,yarn*(.39+.74*d),smoothstep(.12,.43,trail));
    }
    if(trail>.43){
      // Carry the seeds on two counter-rotating streams.
      vec3 stream=vec3(radius*cos(phi)*side,radius*sin(phi)*side,.048*(f-.5));
      stream.z+=.067*sin(radius*7.+time+clock*.39)*(h+.7);
      stream+=vec3(d-.5,h-.5,c-.5)*(.008+pow(g,6.)*.33);
      stream.yz=turn(.64+.37*sin(.761*time)+orbit.y*.15)*stream.yz;
      stream.xy=turn(.38+.42*(time-3.)+orbit.x*.18)*stream.xy;
      vec2 spiral=stream.xy/(1.-.6*stream.z);
      spiral.x+=mix(-.256,.282,smoothstep(4.,8.,time))*width*(1.-orbit.z);
      vec3 glow=mix(jade,vec3(.14,.551,1.),smoothstep(1.7,4.5,time));
      vec3 star=mix(glow,mix(pearl,honey,smoothstep(3.,7.,time)),smoothstep(.61,.91,h));
      xy=mix(xy,spiral,smoothstep(.43,1.,trail));
      value=mix(value,star*(.146+.36*g),smoothstep(.54,.94,trail));
    }
  }
  if(arrive>0.&&leave<1.){
    vec3 ink;
    vec2 wing=butterfly(a,b,c,d,f,g,h,side,ink);
    xy=mix(xy,wing,arrive);
    value=mix(value,ink*1.24,arrive);
  }
  if(leave>0.&&grow<1.){
    // Gather the leading edges in a pair of curved stalks. They lean
    // to one side to leave the About text legible as the bud opens.
    float v=b-.5;
    float curl=v*8.1+side*1.28+.37*clock+time;
    float w=.127+sin(pi*b)*.219;
    vec2 stem=vec2(w*cos(curl)+.036*(f-.5),v*.837+.045*(a-.5));
    stem.x+=.057*cos(6.7*v+g*2.1);
    stem=turn(-.43+.19*orbit.x)*stem*min(1.,width);
    stem.x+=.164*(1.-orbit.z)*width;
    xy=mix(xy,stem,leave);
    vec3 heat=mix(vec3(.33,.18,.89),vec3(1.,.245,.197),.5+.5*side);
    value=mix(value,mix(heat,pearl,smoothstep(.75,1.,g))*(.22+.48*h),leave);
  }
  if(grow>0.){
    vec3 grain;
    vec2 bud=blossom(a,b,c,d,f,g,h,side,grain);
    xy=mix(xy,bud,grow);
    value=mix(value,grain*.97,grow);
  }
  float factor=clamp(min(viewport.x,viewport.y)/550.,.53,1.85);
  // Preserve the light of the sparse mobile set without widening the grains.
  tint=value*pulse*factor*(particleScale>1.?1.59:1.);
  gl_Position=vec4(2.*xy/vec2(width,1.),0.,1.);
  gl_PointSize=particleScale*clamp((1.29+pow(d,12.)*2.3+1.32*pow(h,18.))*sqrt(min(viewport.x,viewport.y)/472.),1.32,7.);
}`,H=`#version 300 es
precision highp float;
in vec3 tint;
out vec4 pixel;
void main(){
  vec2 p=2.*gl_PointCoord-1.;
  pixel=vec4(tint*exp(-3.55*dot(p,p)),1.);
}`;async function J(i){const e=new Image;return e.decoding="async",e.src="./maps/"+i,await e.decode(),e}async function $(i,e){const h=X(e),F=[],R=[];let u,w;function B(t=performance.now()){if(!u)return!0;const o=e.clientWaitSync(u,0,0);if(o===e.TIMEOUT_EXPIRED){if(w??=t,t-w<2e3)return!1;throw Error("Sky fence timed out")}if(o===e.WAIT_FAILED)throw Error("Sky fence failed");return w=void 0,e.deleteSync(u),u=null,!0}function I(){w=void 0,m=null,y=!1}function T(){u&&e.deleteSync(u),u=null,k(),F.forEach(t=>e.deleteTexture(t)),R.forEach(t=>e.deleteProgram(t))}function _(t,o){const a=e.createProgram();R.push(a);for(const[l,s]of[[t,e.VERTEX_SHADER],[o,e.FRAGMENT_SHADER]]){const c=e.createShader(s);e.shaderSource(c,l),e.compileShader(c),e.attachShader(a,c),e.deleteShader(c)}return e.linkProgram(a),a}function A(t){if(!e.getProgramParameter(t,e.LINK_STATUS))throw Error(e.getProgramInfoLog(t));const o=r=>e.getUniformLocation(t,r),a=o("orbit"),l=o("lens"),s=o("time"),c=o("viewport"),b=o("clock"),n=o("shell"),x=o("end"),p=o("flower"),v=o("particleScale");return(r,N)=>{e.useProgram(t),v!=null&&e.uniform1f(v,N),e.uniform4fv(a,r.orbit),e.uniform3fv(l,r.lens),e.uniform1f(s,r.time),e.uniform1f(b,r.clock),e.uniform1f(n,r.shell),e.uniform1f(x,r.end),e.uniform3fv(p,r.flower),e.uniform2f(c,i.width,i.height)}}let f,d,y=!1,S=!1,m;function k(){f&&e.deleteFramebuffer(f),d&&e.deleteRenderbuffer(d),f=d=null,y=!1}function D(){if(f=e.createFramebuffer(),d=e.createRenderbuffer(),f&&d){e.bindFramebuffer(e.FRAMEBUFFER,f),e.bindRenderbuffer(e.RENDERBUFFER,d),e.renderbufferStorage(e.RENDERBUFFER,e.RGBA8,i.width,i.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,d),e.bindRenderbuffer(e.RENDERBUFFER,null);const t=e.checkFramebufferStatus(e.FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE;if(e.bindFramebuffer(e.FRAMEBUFFER,null),t)return}k(),S=!0}function C(t,o){const{time:a,orbit:l,lens:s,shell:c}=t,b=m&&m.time===a&&m.aspect===o&&m.orbit[0]===l[0]&&m.orbit[1]===l[1];if(m={time:a,aspect:o,orbit:l},!b||S)return y=!1,E(t);if(f||D(),!f)return E(t);const n=i.width,x=i.height;if(y||(e.bindFramebuffer(e.DRAW_FRAMEBUFFER,f),E(t),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null)),e.clear(e.COLOR_BUFFER_BIT),e.bindFramebuffer(e.READ_FRAMEBUFFER,f),e.blitFramebuffer(0,0,n,x,0,0,n,x,e.COLOR_BUFFER_BIT,e.NEAREST),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),y&&c>0){const p=Math.ceil(s[2]*x)+1;e.enable(e.SCISSOR_TEST),e.scissor(Math.floor(s[0]*n)-p,Math.floor((1-s[1])*x)-p,2*p,2*p),E(t),e.disable(e.SCISSOR_TEST)}y=!0}function E(t){P(t,1),e.drawArrays(e.TRIANGLES,0,3)}let P,U;try{const t=_(V,W),o=_(K,H),a=await J("milky-way.webp");await Y(e,R),e.useProgram(t),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.NONE);for(const[l,s]of["sky","grain"].entries()){const c=e.createTexture();F.push(c),e.activeTexture(e.TEXTURE0+l),e.bindTexture(e.TEXTURE_2D,c),s==="sky"?e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,a):(e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,256,256,0,e.RGBA,e.UNSIGNED_BYTE,j())),s==="sky"&&(e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAX_LEVEL,1),e.generateMipmap(e.TEXTURE_2D)),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,s==="sky"?e.LINEAR_MIPMAP_LINEAR:e.LINEAR),e.uniform1i(e.getUniformLocation(t,s),l)}if(P=A(t),U=A(o),e.getError()!==e.NO_ERROR)throw Error("Could not prepare the star field")}catch(t){throw T(),t}function O(t,o,a,l,s,c,b=!1){const n=o<=1024,p=Math.min(devicePixelRatio,n?1.5:2,Math.sqrt((h?624e3:n?96e4:2073600)/(o*a))),v=Math.round(o*p),r=Math.round(a*p);!(b&&n&&Math.abs(i.height-r)<r*.15&&Math.abs(i.width-v)<v*.08)&&(i.width!==v||i.height!==r)&&(i.width!==v&&(i.width=v),i.height!==r&&(i.height=r),k(),m=null,e.viewport(0,0,v,r));const L=i.width/i.height,z=G(t,L,l,s,c);C(z,L);const M=h?56e3:96e3,q=n?M/2:M;if(U(z,n?1.12:1),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE),e.drawArrays(e.POINTS,0,q),e.disable(e.BLEND),e.isContextLost())throw Error("Graphics context lost");return(n||h)&&!u&&(u=e.fenceSync(e.SYNC_GPU_COMMANDS_COMPLETE,0)),z}return{draw:O,dispose:T,soft:h,ready:B,resume:I}}export{$ as observatory};
