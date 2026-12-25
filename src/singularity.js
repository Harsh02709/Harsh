import * as T from 'three'
import {rng} from './worlds'

// The C++ radiance map is the static solution at the reference inclination.
// Reconstruct the ray in the moving camera and advect material along the
// primary and secondary images of the thin disk at their own orbital rates.
export function singularity(scene,map,stars,u){
  const lens=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms:{...u,plasma:{value:map},galaxy:{value:stars}},
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`
    varying vec2 st;
    uniform sampler2D plasma,galaxy;
    uniform vec2 extent,pole,sway;
    uniform float radius,clock,pulse,approach;
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    float sq(float a){return a*a;}
    float arc(float x){return 1./(1.+x*x);}
    vec3 lightAt(vec2 p){return texture2D(plasma,vec2(.5)+p*vec2(.13616,-.190625)).rgb;}
    void main(){
      vec2 p=(vec2(st.x,1.-st.y)*extent-pole)/radius;
      float r=max(.0001,length(p)),a=atan(p.y,p.x);
      // Black-hole deflection becomes strong close to the critical curve.
      float bend=-.3*log(.009+abs(r-1.)/(r+1.));
      vec2 ray=p/r*(r-.64*bend);
      vec2 sky=vec2(.606,.51)+rot(.19)*ray*vec2(.066,-.143)+sway*.004;
      vec3 nebula=texture2D(galaxy,sky).rgb;
      vec2 q=rot(.285+sway.x*.011+approach*.105)*p;
      float d=length(vec2(q.x,q.y*(q.y<0.?1.:1.351)));
      float mid=.21+.019*q.x-.072/(1.+q.x*q.x);
      float height=q.y-mid;
      float direct=exp(-abs(height)*7.5);
      float wave=pulse<1.?exp(-sq((d-pulse*4.1)*4.)):0.;
      float velocity=.165*inversesqrt(max(1.,d*d*d));
      float phase=a-clock*velocity;
      float orbit=sin(phase*6.+13.*d)*.54+.27*cos(23.*d+phase*9.);
      vec2 bent=rot(.009*orbit*(1.-direct)*smoothstep(.99,1.32,d))*p;
      bent+=p*(.0023*sin(phase*4.+r*12.)+.018*wave)*smoothstep(.992,1.2,r);
      bent.y+=.0042*direct*sin(16.*q.x+clock*1.44);
      vec3 core=lightAt(bent);
      float edge=1.-smoothstep(2.96,3.64,abs(p.x));
      edge*=1.-smoothstep(1.99,2.62,abs(p.y));
      vec3 skyLight=vec3(.008,.014,.029)+nebula*vec3(.52,.57,.65);
      float fade=1.-smoothstep(1.39,3.55,d);
      vec3 c=mix(skyLight,core,edge*max(fade,exp(-abs(height)*1.86)));
      c+=nebula*.165*smoothstep(1.09,1.77,d);
      float beam=arc(9.*height)*arc(.43*q.x);
      float hot=sin(phase*7.+sin(phase*13.+4.*d)*1.9+34.*d);
      float flicker=sin(q.x*16.+height*149.-clock*.92+sin(q.x*3.5-clock*.6)*2.7);
      c*=1.+(.095*hot+.084*orbit)*arc(3.1*(d-1.24))+.075*beam*flicker;
      // Advected filament wave and axial lens flare, independent of the film grain.
      c+=vec3(1.,.47,.16)*(.48*wave*arc(2.*height)+.094*arc(3.1*(d-1.05))*beam);
      c+=vec3(.7,.83,1.)*.085*arc((p.y-.38)*192.)*arc((p.x+.85)*1.28);
      c+=vec3(1.,.6,.33)*arc(163.*(d-1.006))*(.13+.07*hot);
      c+=vec3(.57,.72,1.)*.29*arc((p.y-1.31)*6.)*arc(1.75*p.x);
      c*=1.+.43*approach;
      gl_FragColor=vec4(c,1.);
    }`
  }))
  lens.frustumCulled=false;lens.renderOrder=-200;scene.add(lens)

  // Kepler orbits. Render near grains in front of the shadow, hide far grains
  // behind it. Each point is projected in the tilted disc's local frame.
  const random=rng(7938),count=1350,dots=new T.BufferGeometry()
  dots.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:count*3},()=>random()),3))
  const ash=new T.Points(dots,new T.ShaderMaterial({
    uniforms:u,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      uniform vec2 extent,pole,sway;
      uniform float radius,pulse,clock,approach;
      varying float energy;
      void main(){
        float r=1.14+2.82*position.y*position.y;
        float a=6.283*position.x+.49*clock*inversesqrt(r*r*r);
        float s=sin(a),c=cos(a),f=(position.z-.5);
        float wave=pulse<1.?exp(-pow(abs((r-4.1*pulse)*3.4),2.)):0.;
        vec2 v=vec2(c*r,.153+s*r*.119+f*(.18+.18*r+wave*.89));
        float b=.285+sway.x*.011+approach*.105;
        vec2 p=mat2(cos(b),-sin(b),sin(b),cos(b))*v;
        energy=(.26+wave*1.82)*(.46+position.z)*(.73-.4*c);
        if(s<0.&&length(p)<1.)energy=0.;
        gl_Position=vec4(((pole+p*radius)/extent-.5)*vec2(2.,-2.),.99997,1.);
        gl_PointSize=1.+position.z*position.z*1.8+wave*4.;
      }`,
    fragmentShader:`varying float energy;void main(){
      vec2 uv=gl_PointCoord-.5;
      gl_FragColor=vec4(1.,.63,.32,energy*max(0.,1.-4.*dot(uv,uv)));
    }`
  }))
  ash.frustumCulled=false;ash.renderOrder=-10;scene.add(ash)
}

// A small rocky satellite crosses the lit rim. Its rotation and parallax are
// independent of the distant disk. The star-facing dome scatters in blue.
export function satellite(scene,map,u){
  const body=new T.Mesh(new T.SphereGeometry(1,84,48),new T.ShaderMaterial({
    uniforms:{...u,stone:{value:map},star:{value:new T.Vector3()}},
    vertexShader:`varying vec3 n,eye;varying vec2 tex;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=-p.xyz;n=normalMatrix*normal;tex=uv;gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec3 n,eye;varying vec2 tex;
      uniform sampler2D stone;uniform vec3 star;uniform float pulse;
      void main(){
        vec3 N=normalize(n),V=normalize(eye);
        float h=texture2D(stone,tex).g;
        vec2 d=vec2(.0022,0.);
        vec2 relief=vec2(texture2D(stone,tex+d.xy).g-texture2D(stone,tex-d.xy).g,
                         texture2D(stone,tex+d.yx).g-texture2D(stone,tex-d.yx).g);
        float nl=dot(N,normalize(star))+.83*dot(relief,vec2(.91,-.48));
        float day=smoothstep(-.055,.07,nl)*pow(max(0.,nl),.53);
        float grazing=pow(max(0.,1.-dot(V,N)),3.);
        float rim=smoothstep(-.61,.22,nl)*grazing;
        vec3 c=vec3(.026,.04,.071)+h*vec3(.052,.07,.1);
        c+=day*vec3(1.22,1.14,1.05)*(.95*h+.09);
        c+=vec3(.54,.72,1.)*.23*grazing+vec3(1.,.73,.5)*rim*.54;
        gl_FragColor=vec4(c,1.);
      }`
  }))
  scene.add(body)
  return body
}
