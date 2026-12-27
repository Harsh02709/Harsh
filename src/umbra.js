// Prologue to Emptyness of the Darkness. The three parts of ink.svg are
// exposure masks. World space is y-down, in units of the original drawing.
const stage=`#version 300 es
precision highp float;
precision highp int;
uniform vec2 viewport;
uniform vec4 camera,head,action,story;
uniform sampler2D ink;
uniform float time;
const float tau=6.283185;
const vec3 ice=vec3(.76,.97,1.);
const vec3 blood=vec3(1.,.132,.074);
const vec3 flare=vec3(1.,.51,.31);
mat2 spin(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
float grain(vec2 p){
  vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
vec2 toFace(vec2 p){
  vec2 q=spin(-head.z)*(p-head.xy);
  q.y+=.00094*(1.-head.w)*q.x*q.x;
  return q;
}
vec2 toTorso(vec2 p){
  float shoulder=smoothstep(415.,805.,-p.y);
  p.x-=head.x*.39*shoulder;
  p.y-=action.x*shoulder;
  p.x*=1.+.00082*action.x*shoulder;
  // The weight of each hand catches up just after a shoulder spasm.
  float hand=(1.-smoothstep(53.,98.,abs(p.x)))*smoothstep(-520.,-402.,p.y);
  p.x+=hand*(sin(time*4.)*2.+action.y*5.);
  p.y-=hand*(action.x*.24+action.y*9.);
  return p;
}
vec4 plate(vec2 uv,vec2 halfSize,vec2 origin){
  if(any(greaterThan(abs(uv),halfSize)))return vec4(0.);
  return textureLod(ink,(origin+uv)/1200.,0.);
}
vec4 figure(vec2 p,out vec2 paper){
  vec2 q=toFace(p);
  vec4 face=plate(q*1.42,vec2(201.,201.),vec2(960.,205.));
  vec2 body=toTorso(p);
  paper=face.a>.5?q:body;
  vec4 mask=plate(body+vec2(0.,500.),vec2(335.,506.),vec2(360.,500.));
  return mix(mask,vec4(face.rgb,1.),face.a);
}
`

export const vertex=`#version 300 es
void main(){gl_Position=vec4(vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.,0.,1.);}`

export const fragment=stage+`
out vec4 color;
float noise(vec2 p){
  vec2 cell=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(grain(cell),grain(cell+vec2(1,0)),f.x),
             mix(grain(cell+vec2(0,1)),grain(cell+1.),f.x),f.y);
}
float fog(vec2 p){
  mat2 m=mat2(1.76,1.3,-1.3,1.76);
  float f=.54*noise(p);
  p=m*p; f+=.26*noise(p);
  p=m*p; f+=.13*noise(p);
  return f+.07*noise(m*p);
}

// The room has no visible light source after the cut. Reflections stretch
// towards the lens and break into progressively wider bands in the foreground.
vec3 room(vec2 p){
  float below=max(p.y+169.,0.);
  float wet=smoothstep(-180.,-112.,p.y);
  float wave=noise(vec2(p.x*.019,2700./(below+79.)+time*.7));
  float ripple=noise(vec2(p.x*.011,15000./(below+73.)+time));
  vec2 mirror=vec2(p.x+(wave-.5)*below*.23,-169.-below*1.7);
  vec2 v=mix(p,mirror,wet);
  vec2 q=(v+vec2(0,693))/582.;
  float smoke=fog(q*vec2(2.6,1.63)+vec2(.09*time,.15*time));
  float wisps=fog(q*vec2(6.1,1.2)+vec2(0.,time*.34)+smoke);
  float d=length(q*vec2(.91,1.05));
  float glow=exp(-1.07*d)*(.82+smoke*.9);
  float slit=exp(-abs(q.x)*32.);
  float flux=.75+.18*action.z+.41*story.z;
  float a=atan(q.y,q.x);
  float radius=d+.076*(smoke-.48)+.019*sin(4.*a+time);
  float flareUp=exp(-3.2*abs(radius-.845))*(.24+.8*wisps);
  float ring=exp(-105.*abs(radius-.845))*smoothstep(.37,.7,smoke);
  float threads=pow(max(0.,cos(radius*193.-sin(a*9.)*2.)),10.);
  vec3 c=vec3(.009,.011,.019)+vec3(.18,.027,.039)*glow;
  c+=blood*(.46*glow*smoke+.59*flareUp+.2*slit+.052*threads*flareUp)*flux;
  c+=flare*(ring*.55+glow*sq(smoke)*.5)*flux;
  c*=.45+.95*wisps;
  // A flicker of light catches the far edge of each rib.
  float bay=abs(q.x)*2.7+.17;
  float pilaster=abs(fract(bay)-.5);
  c*=1.-.33*smoothstep(.33,.5,pilaster);
  c+=blood*.052*exp(-132.*abs(pilaster-.34))*glow;
  float strip=exp(-abs(v.y+171.)*.021)*exp(-abs(v.x)*.0012);
  c+=flare*strip*(.42+smoke);
  c=mix(c,vec3(.013,.024,.034)+ice*(glow*(.25+.44*smoke)+strip*.42+.072*slit),1.-story.x);
  c*=mix(1.,(.19+.57*sq(wave)+.26*ripple)*exp(-below*.0019),wet);
  c*=1.-.94*wet*exp(-length(vec2(p.x*.0036,p.y*.016)));
  // His last tear reaches the floor only after the chair is empty.
  if(story.x<.5){
    float fall=smoothstep(5.58,6.09,time);
    vec2 drop=p-vec2(34.,mix(-668.,92.,fall*fall));
    float bead=length(drop*vec2(1.,.38));
    c+=ice*(exp(-bead*.16)+.29*exp(-length(drop)*.026))*(1.-smoothstep(6.09,6.18,time));
    float front=max(0.,time-6.075);
    float r=length(drop*vec2(1.,4.1));
    float rippleEdge=r-394.*sqrt(front)+12.*(ripple-.5);
    float wake=exp(-abs(rippleEdge)*.075)+.45*exp(-abs(rippleEdge+39.)*.11);
    c+=ice*wet*(.66+.23*wave)*wake*smoothstep(0.,.036,front)*exp(-front*1.6);
  }
  return c;
}

// Two upturned fissures in one mass of moving soot. The crown spreads
// past the sides of the frame, so the figure's second shadow has no edge.
vec3 guardian(vec3 c,vec2 p){
  vec2 v=(p+vec2(0.,1035.))/612.;
  v.y+=.046*sin(time*5.);
  vec2 q=vec2(abs(v.x),v.y);
  float rush=time*1.02;
  float f=fog(vec2(v.x*4.1+sin(v.y*3.+rush),v.y*2.3+rush));
  float plumes=fog(vec2(11.*(v.x*(1.+.29*v.y)+f*.23),2.*v.y+2.*rush));
  float rim=q.x-.52+.39*q.y+.081*cos(7.*q.y)+.32*(f-.5)+.19*(plumes-.5);
  float wing=abs(q.y+.32+.15*sin(5.*q.x)-.76*sq(q.x-.73))-.17+.25*(plumes-.45);
  rim=min(rim,wing+.4*smoothstep(.7,1.7,q.x));
  float veil=(1.-smoothstep(-.03,.08,rim))*(1.-smoothstep(.68,1.37,q.y));
  c+=blood*(.16+.66*plumes)*exp(-7.*abs(rim));
  c=mix(c,vec3(.005,.002,.01)+blood*.06*sq(plumes),veil);
  vec2 uv=q-vec2(.295,-.17);
  uv.y+=uv.x*.49+.052*sin(7.*uv.x);
  float blade=abs(uv.y+.035*sq(uv.x*5.))+.042*sq((uv.x+.02)*5.);
  float shine=exp(-8.*length(uv*vec2(.86,1.76)));
  c+=blood*(.64+.47*action.z)*shine;
  c+=flare*(.34+.32*plumes)*exp(-20.*blade);
  c+=ice*(1.-smoothstep(.019,.024,blade))*(.87+action.z);
  c*=.06+.94*smoothstep(.007,.012,length(vec2(uv.x+.045,uv.y*.39)));
  return c;
}

// The dark centre stays empty. Filaments follow a rippling orbit and
// split on each attack of the percussion, like light around a black hole.
vec3 aperture(vec2 p){
  p=vec2(abs(p.x)-40.,p.y);
  p.y-=p.x*.22;
  float lid=abs(p.y+.10*p.x)-9.75*head.w*(1.-sq(p.x/31.));
  float r=length(p);
  float a=atan(p.y,p.x);
  float edge=10.3+action.z*.56;
  float d=r-edge;
  float T=time*3.;
  float curl=sin(4.*a+T)+.52*sin(7.*a-T);
  float field=d*(1.+.25*curl);
  float filament=.5+.5*cos(7.5*field+2.*a+2.*sin(a*3.-field*.45+T));
  float ray=.5+.5*cos(79.*a+14.*curl+field*.9);
  float arc=abs(r+curl*.8-14.-2.*action.z);
  float f=smoothstep(-.42,.2,d);
  vec3 c=ice*(1.-smoothstep(-.6,.75,lid))*(.26+.33*filament);
  c+=ice*(1.43*exp(-abs(d)*2.6)+.7*exp(-abs(lid)*.95));
  c+=mix(vec3(.22,.52,.93),flare,.54+.46*cos(a+time))*
     (exp(-max(field,0.)*.21)*(.18+.62*sq(filament)+.64*sq(ray))+.6*exp(-arc*3.));
  c+=ice*(.24+.36*action.z)*exp(-abs(p.y-.4*sin(p.x*.27))*.81-abs(p.x)*.016);
  c+=ice*.19*exp(-max(d,0.)*.074);
  return c*head.w*f;
}
void main(){
  vec2 screen=(gl_FragCoord.xy-.5*viewport)/viewport.y*vec2(1,-1);
  vec2 p=spin(action.w)*screen/camera.z+camera.xy;
  vec3 c=room(p);
  if(story.y>0.)c=mix(c,guardian(c,p),story.y);
  vec4 seat=plate(p+vec2(0,365),vec2(198.,382.),vec2(960.,795.));
  vec3 rim=mix(ice,blood,story.x);
  c=mix(c,seat.r*(rim+.17)+vec3(.007,.006,.011),seat.a);
  if(story.x>.5){
    vec2 texel;
    vec4 layer=figure(p,texel);
    if(layer.a>0.){
      float speck=grain(floor(texel*1.18));
      float fleck=grain(floor(texel*.39));
      float etch=sin(texel.x*2.48+texel.y*1.72+fleck);
      float l=layer.r*(.36+.73*speck+.37*fleck+.16*etch);
      vec3 light=mix(vec3(1.,.90,.81),vec3(.87,.38,.32),smoothstep(-140.,156.,p.x));
      vec3 fabric=vec3(.006,.007,.014)+light*l*(.83+.28*action.z);
      fabric+=rim*max(0.,fleck-.7)*layer.r;
      c=mix(c,fabric,layer.a);
    }
    vec2 local=toFace(p);
    if(head.w>0.&&abs(local.x)<104.&&abs(local.y)<63.){
      c*=smoothstep(10.,13.,length(vec2(abs(local.x)-40.,local.y)));
      c+=aperture(local);
    }
  }
  float vignette=1.-.66*smoothstep(.24,.8,length(screen*vec2(min(1.,1.33*viewport.y/viewport.x),1.)));
  float film=grain(gl_FragCoord.xy+floor(time*25.))-.5;
  color=vec4((c*vignette+film*min(.095,.021+.084*c.r))*camera.w,1.);
}
`

// Stable IDs keep the remaining points in place when the budget changes.
export const dustVertex=stage+`
uniform float stock;
out vec3 light;
uint scramble(uint v){
  v^=v>>16;v*=0x7feb352du;v^=v>>15;v*=0x846ca68bu;
  return v^(v>>16);
}
float seed(uint id){return float(scramble(id))*(1./4294967296.);}
void main(){
  uint id=uint(gl_VertexID)*8u;
  float pick=seed(id),u=seed(id+1u),v=seed(id+2u),w=seed(id+3u);
  float j=seed(id+4u),k=seed(id+5u),l=seed(id+6u);
  float side=k>.5?1.:-1.;
  float burst=action.z;
  float scale=camera.z*viewport.y;
  float size=1.65;
  float drift=time+.016*sin(time*30.);
  vec2 p;
  light=vec3(0.);
  if(pick<.37&&story.x>.5){
    // Torchlight catches fibres on the shoulders. Loose grains tear off
    // the silhouette, never the face. More grains settle on the collar.
    p=vec2((u-.5)*656.,-v*998.);
    if(pick<.155)p.y=-864.+385.*v;
    vec2 paper;
    vec4 density=figure(p,paper);
    float edge=abs(density.a-figure(p+vec2((j-.5)*14.,-9.*l),paper).a);
    float lift=fract(time*.35+w);
    float loose=step(.66,j)*lift;
    p+=loose*vec2(sin(w*6.+time*3.)*58.,-124.);
    size=1.48+1.57*k;
    float flame=(.33+.67*j)*(.41+.6*l);
    light=(ice*.55*density.r*density.a+mix(blood,flare,l)*edge)*flame;
  }else if(pick<.55&&story.x>.5){
    // Iris: seven broken orbits around the empty pupil. The heartbeat
    // changes their radius, not the centre tracked by the camera.
    float band=floor(7.*v),angle=tau*u+drift*(1.2+band*.26);
    float r=11.1+band*1.58+.55*sin(3.*angle+time*5.+band)+
            burst*(.8+.21*band)+.48*(l-.5)+sq(j)*sq(j)*9.;
    vec2 xy=vec2(cos(angle),sin(angle))*r;
    if(w>.76){
      xy.x=87.*(u-.5);
      xy.y=(w-.89)*15.+(v-.5)*sq(abs(xy.x)*.042)*5.;
    }
    float center=smoothstep(10.8,12.,length(xy));
    xy.y+=xy.x*.12;
    p=head.xy+spin(head.z)*vec2(side*(40.+xy.x),xy.y);
    size=1.2+2.2*j;
    float arc=sq(.5+.5*cos(3.*angle+band*3.-drift));
    float visible=smoothstep(.0009,.005,camera.z)*head.w;
    light=mix(ice,flare,v)*visible*center*(.18+.83*arc)*(.26+.74*l);
    // A single thread beads under one eye before the close-up.
    if(k>.91){
      float lengthen=smoothstep(2.83,3.68,time);
      float y=10.+min(1.,u*1.08)*(75.*lengthen);
      xy=vec2(46.+.8*sin(y*.2)+(.53-v)*(.3+2.5*j*j),y);
      p=head.xy+spin(head.z)*xy;
      light=ice*visible*(.22+.32*w)*(.7+sin(y*.42)*.23);
      if(u>.93)size*=1.6;
    }
  }else if(pick<.86&&story.x>.5){
    // Two opposing fans of filaments. Each strand has depth and tapers
    // to a single fibre. At the downbeat they fold over the guardian.
    float n=floor(w*33.)/33.;
    float f=fract(u+.15*drift);
    float angle=tau*(n*1.13+f*.55)+time*.60;
    float trail=sin(f*3.14159);
    float reach=1.+.025*burst;
    float z=sin(angle)*(.28*n+.1);
    float sweep=(n-.5)*1.18+.32*sin(6.*f+drift);
    float wing=story.y;
    p=vec2(146.+(375.+408.*n)*f+trail*146.*cos(angle),
           -644.-(1260.*n+162.)*f+trail*128.*sin(angle));
    vec2 crown=vec2(162.+f*(917.*n+120.)+sin(6.*f+angle)*68.*trail,
                    -922.-f*(1.-n)*1357.-trail*(301.+175.*cos(angle)));
    p=mix(p,crown,wing);
    p.x+=trail*sweep*73.;
    p+=vec2(v-.5,l-.5)*(3.+sq(j)*sq(j)*92.);
    // Branched tendrils curl back towards the shadow.
    if(j>.72){
      float h=f*.98+.02;
      float a=tau*(h*.58+.06*n)+time*.8;
      p.x=152.+(280.+n*660.)*h+sin(a)*trail*156.;
      p.y=-690.-h*(348.+n*590.)+cos(a+2.5*n)*trail*367.;
      p+=vec2(v-.5,l-.5)*(4.+(j-.72)*69.);
    }
    p.x*=side*reach;
    p+=(p-camera.xy)*z*.31;
    float twinkle=sq(.5+.5*sin(8.*angle+drift*7.));
    light=mix(blood,ice,.32*twinkle+.15*n)*trail*(.15+.69*twinkle)*(.28+.47*j)*(.34+.55*story.z+.33*burst);
    size=2.08+w*1.31+z;
    light*=4.15;
  }else{
    // Wind-blown cinders and, after the cut, a sparse cold rain.
    float depth=.56+1.51*l;
    float t=fract(v+time*mix(.123,-.064,story.x)*depth);
    p=vec2((u-.5)*3900.+69.*sin(t*9.+time+w*41.),t*2730.-2250.);
    p+=(p-camera.xy)*(depth-1.);
    size=1.43+sq(l)*2.8+4.*step(.985,j);
    float spark=pow(k,8.)*(.17+.68*sq(sin(w*20.+time*4.)));
    light=mix(ice*.34,mix(blood,flare,w),story.x)*spark*1.55;
  }
  vec2 screen=spin(-action.w)*(p-camera.xy)*camera.z;
  gl_Position=vec4(screen*vec2(viewport.y/viewport.x,-1.)*2.,0.,1.);
  gl_PointSize=clamp(size*sqrt(stock)*pow(clamp(scale,.28,2.),.27),1.,10.);
  light*=camera.w;
}`

export const dustFragment=`#version 300 es
precision highp float;
in vec3 light;
out vec4 color;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float d=max(0.,1.-dot(p,p));
  color=vec4(light*d*d,1.);
}`
