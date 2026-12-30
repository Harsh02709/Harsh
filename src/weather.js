import * as T from 'three'

// Ray march the finite thickness of a low moving cloud bank. The ray to
// the sun supplies a second density sample for self-shadowing. These clouds
// write no depth, but mountains, the lookout and Moth can all occlude them.
export function cloudDeck(scene,u,map,site){
  const deck=new T.Mesh(new T.PlaneGeometry(548,84),new T.ShaderMaterial({
    uniforms:{...u,field:{value:map},samples:{value:6},storm:{value:site.terrain==='halo'?1:0}},
    transparent:true,depthWrite:false,
    vertexShader:`varying vec3 ray;void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      ray=p.xyz-cameraPosition;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D field;
      uniform float clock,night,storm,flash;
      uniform int samples;
      uniform vec3 high,sunset;
      float density(vec3 p){
        vec2 q=p.xz*.0038+vec2(.00095,-.00061)*clock;
        float n=texture2D(field,q+p.y*.0025).r;
        float fine=texture2D(field,q*2.7+vec2(p.y*.006,-clock*.001)).r;
        return smoothstep(.088,.72,n+.49*fine+storm*.16);
      }
      void main(){
        vec3 V=normalize(ray);
        float path=smoothstep(.025,.11,V.y)*(1.-smoothstep(.21,.396,V.y));
        if(path<=.002)discard;
        vec3 L=normalize(vec3(-.3,.138,-1.));
        vec4 sum=vec4(0.);
        float glow=pow(max(0.,dot(V,L)),21.);
        for(int i=0;i<6;i++){
          if(i>=samples||sum.a>.965)break;
          float u=(float(i)+.5)/float(samples);
          vec3 p=cameraPosition+V*(66.+117.*u);
          float fog=density(p)*max(0.,1.-abs(p.y-19.)*.066);
          float alpha=(1.-exp(-fog*1.98/float(samples)))*(1.-sum.a);
          float key=exp(-2.4*density(p+7.*L));
          vec3 c=mix(high*.54,sunset*(.68+glow*.78),key*(.32+.68*glow));
          sum+=vec4(c,1.)*alpha;
        }
        vec3 lit=sum.rgb/max(sum.a,.001);
        gl_FragColor=vec4(lit*(1.-night*.54)+flash*vec3(.4,.62,1.),path*sum.a*.77);
      }`
  }))
  deck.position.set(0,23,-182);deck.renderOrder=3;scene.add(deck)
  return deck
}

export function weather(scene,u,site,random){
  if(site.weather==='Vacuum')return null
  const ember=site.terrain==='lava',rain=/rain|spray/i.test(site.weather)
  const count=rain?820:450
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:count*3},random),3))
  const motes=new T.Points(geo,new T.ShaderMaterial({
    uniforms:{...u,speed:{value:ember?-.11:rain?.92:site.ice?.063:.021},wind:{value:site.wind}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float speed,wind,clock,px;
      varying float fade;
      void main(){
        vec3 p=position;
        p.x=fract(p.x+clock*.014*wind+.008*sin(32.*p.z+clock));
        p.y=fract(p.y-clock*speed*(.57+.43*p.z));
        vec3 q=vec3((p.x-.5)*36.,(p.y-.5)*14.,-3.-p.z*21.);
        gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+q,1.);
        fade=sin(3.14159*p.y)*(.19+.57*position.y)*(.8-.63*p.z);
        gl_PointSize=(1.4+4.*pow(1.-p.z,4.))*px*(speed>.5?2.15:1.);
      }`,
    fragmentShader:`uniform float speed,heat;varying float fade;
      void main(){
        vec2 q=gl_PointCoord-.5;
        if(speed>.5)q.x=(q.x+q.y*.22)*6.;
        gl_FragColor=vec4(mix(vec3(.77,.88,1.),vec3(1.,.29,.058),heat),
          fade*max(0.,1.-4.*dot(q,q)));
      }`
  }))
  motes.frustumCulled=false;motes.renderOrder=6;scene.add(motes)
  return motes
}
