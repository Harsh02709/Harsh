import * as T from 'three'
import {rng} from './worlds.js'

// View from a moon of an ocean planet. At this distance the viewing rays
// are parallel. All distances here use the radius of the primary as a unit.
export function tide(scene,maps,galaxy,u){
 const [land,weather,lights,ice]=maps
 for(const tex of [land,weather,lights])tex.wrapS=T.RepeatWrapping
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthWrite:false,depthTest:false,
   uniforms:{...u,land:{value:land},cloud:{value:weather},ports:{value:lights},ice:{value:ice},stars:{value:galaxy}},
   vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}`,
   fragmentShader:`
   varying vec2 st;
   uniform sampler2D land,cloud,ports,ice,stars;
   uniform vec2 extent,pole,sway;
   uniform float radius,clock,approach,pulse;
   float sq(float a){return a*a;}
   float belt(float r){
     float a=(r-1.26)/1.08;
     float density=texture2D(ice,vec2(clamp(a,0.,1.),.5)).a;
     return smoothstep(0.,.009,a)*(1.-smoothstep(.976,1.,a))*
       smoothstep(.003,.011,abs(a-.615))*smoothstep(.001,.005,abs(a-.811))*
       (.12+.82*density)*(.9+.08*cos(396.*r));
   }
   void main(){
     vec2 p=(st*extent-vec2(pole.x,extent.y-pole.y))/radius;
     float roll=.43+sway.x*.039+.3*approach;
     float c=cos(roll),s=sin(roll),incl=.215-.052*sway.y+.19*approach;
     float cost=sqrt(1.-incl*incl);
     vec2 q=mat2(c,-s,s,c)*p;
     vec3 light=normalize(vec3(-.43,.89,.15));
     float r=length(p),z=sqrt(max(0.,1.-r*r));
     vec3 n=vec3(q,z),axis=vec3(0.,cost,incl);
     float mu=dot(n,light);
     vec2 field=vec2(.52,.46)+(st-.5)*vec2(.45,.63)+sway*.006;
     vec3 dust=texture2D(stars,field).rgb;
     vec3 col=vec3(.001,.006,.023)+dust*vec3(.47,.59,.85);
     float terminator=smoothstep(-.52,.38,mu);
     vec3 rayleigh=vec3(.115,.57,1.);
     col+=rayleigh*(.085*exp(-abs(r-1.)*3.)+.67*exp(-abs(r-1.)*39.))*(.19+.81*terminator);
     vec2 uv=vec2(.659+atan(q.x,z*cost-q.y*incl)*.159155+clock*.0027,
       .5+asin(clamp(dot(n,axis),-1.,1.))*.31831);
     vec2 dx=dFdx(uv),dy=dFdy(uv);
     dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
     if(r<1.){
       vec3 earth=textureGrad(land,uv,dx,dy).rgb;
       vec3 city=textureGrad(ports,uv,dx,dy).rgb;
       vec2 wind=uv+vec2(.075+clock*.00083,.0);
       float clouds=textureGrad(cloud,wind,dx,dy).r;
       float shade=textureGrad(cloud,wind+vec2(-.0016,.0032),dx,dy).r;
       float ocean=smoothstep(.01,.105,earth.b-earth.r);
       vec3 water=vec3(.013,.136,.31)+earth*vec3(.21,.86,1.03);
       vec3 coast=earth*vec3(.67,.96,.97)+vec3(.03,.1,.13);
       vec3 surface=mix(coast,water,ocean)*(1.-.57*shade);
       float spec=pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),83.);
       surface+=spec*ocean*vec3(.81,.75,.64);
       vec3 air=mix(surface,vec3(1.16,1.18,1.23),smoothstep(.085,.92,clouds));
       float t=-dot(axis,n)/dot(light,axis);
       float shadow=t>0.?belt(length(n+t*light)):0.;
       float day=smoothstep(-.075,.22,mu)*sqrt(max(0.,mu+.06));
       col=air*(vec3(.018,.039,.097)+day*(1.-.8*shadow))+vec3(.002,.012,.042);
       col+=city*vec3(1.4,.94,.61)*(1.-smoothstep(-.26,.12,mu))*(1.-.78*clouds);
       col+=rayleigh*(.24*pow(1.-z,2.)+.84*pow(1.-z,7.))*(.39+.69*terminator);
       col+=vec3(.37,.66,.94)*exp(-260.*(1.-r));
     }
     // Intersect the same plane used for the cast shadow. Hide the far
     // arc behind the globe and test the light ray against the sphere.
     float ringZ=-q.y*cost/incl;
     vec3 point=vec3(q,ringZ);
     float d=length(point);
     if((r>1.||ringZ>z)&&d>1.26&&d<2.34){
       float along=dot(point,light);
       float lit=along<0.?smoothstep(.96,1.04,length(point-light*along)):1.;
       float phase=atan(point.z,point.x)+clock*.08;
       float grain=.81+.19*fract(sin(phase*81.+floor(1378.*d))*4961.);
       vec3 stone=mix(vec3(.41,.72,1.),vec3(1.22,1.,.79),smoothstep(-1.35,1.,-q.x));
       float wave=exp(-sq(9.*(d-.65-2.3*pulse)));
       col=mix(col,stone*(.16+.96*lit)*grain+vec3(.69,.87,1.)*wave,belt(d));
     }
     vec2 sun=p-vec2(-.783,.624);
     float b=dot(sun,sun);
     col+=vec3(1.,.49,.18)*(.005/(b+.001)+.028/(b+.12))+
       vec3(1.,.78,.43)*.62/((1.+sq(sun.y*210.))*(1.+b*9.));
     gl_FragColor=vec4(col,1.);
   }`
 }))
 sky.renderOrder=-200;sky.frustumCulled=false;scene.add(sky)
 // Ice in the foreground follows differential orbital motion. Fade the
 // fragments as they pass underneath the surface silhouette.
 const rand=rng(895),count=2600
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:3*count},rand),3))
 const layer=new T.Points(geo,new T.ShaderMaterial({
   uniforms:u,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
   vertexShader:`
   uniform vec2 extent,pole,sway;
   uniform float clock,pulse,radius,approach;
   varying float light;
   void main(){
     float r=1.3+position.x*1.01,t=6.283*position.y+.128*clock*inversesqrt(r*r*r);
     float wave=exp(-pow(abs(9.*(r-.65-2.3*pulse)),2.));
     float roll=.43+sway.x*.039+.3*approach;
     vec2 v=vec2(r*cos(t),r*sin(t)*(.215-.052*sway.y+.19*approach)+(position.z-.5)*(.094+wave*.44));
     vec2 q=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*v;
     light=(sin(t)>0.&&length(q)<1.)?0.:(.13+.79*pow(position.z,3.)+wave);
     gl_Position=vec4((pole/extent-.5)*vec2(2.,-2.)+2.*q*radius/extent,.99999,1.);
     gl_PointSize=1.+1.7*position.z+wave*2.;
   }`,
   fragmentShader:`varying float light;
   void main(){vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(.84,.92,1.,light*max(0.,1.-4.*dot(p,p)));}`
 }))
 layer.frustumCulled=false;layer.renderOrder=-5;scene.add(layer)
}
