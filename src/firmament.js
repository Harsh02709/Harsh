import * as T from 'three'
import {rng} from './worlds.js'

// Columns are right, up and forward in the flight coordinate system (+Z).
// The same basis drives the dome, local particles and the projection in flight.js.
export function cameraAxes(yaw,pitch){
  const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(pitch),b=Math.sin(pitch)
  return [c,0,-s,-s*b,a,-c*b,s*a,b,c*a]
}

// Translation has no effect on an infinitely distant sky. During a turn
// render directly, then resolve the static layer once the bearing settles.
export function steadySky(){
  let lastKey,changedAt,cached=false
  return (key,now)=>{
    if(lastKey!==key){
      changedAt=now;cached=false;lastKey=key
    }
    if(now-changedAt<185)return 'direct'
    if(cached)return 'reuse'
    cached=true;return 'resolve'
  }
}

export function firmament(scene,art,sky){
  const texture=new T.Texture(sky)
  texture.wrapS=T.RepeatWrapping
  const basis=new T.Matrix3(),extent=new T.Vector2(),origin=new T.Vector3()
  const shared={basis:{value:basis},extent:{value:extent},clock:{value:0},origin:{value:origin},
    pixel:{value:1},speed:{value:0},offset:{value:0}}
  // Render the distant background after opaque bodies. Depth rejection
  // avoids evaluating the sky underneath a planet during close approaches.
  const dome=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{...shared,panorama:{value:texture},ink:{value:art}},
    depthWrite:false,
    vertexShader:`uniform vec2 extent;uniform mat3 basis;
      varying vec3 ray;
      void main(){
        ray=basis*vec3(position.xy*extent,1.);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`varying vec3 ray;
      uniform sampler2D panorama;
      uniform float offset;
      uniform bool ink;
      uniform vec2 extent;
      void main(){
        vec3 d=normalize(ray);
        vec2 uv=vec2(.54+offset+atan(d.x,d.z)*.15915494,.48+asin(clamp(d.y,-1.,1.))*.31830989);
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
        vec3 field=textureGrad(panorama,uv,dx,dy).rgb;
        vec3 c=vec3(.003,.007,.019)+max(field-.023,0.)*vec3(.48,.59,.8);
        // A warmer companion star stays fixed in world space as the pilot turns.
        vec3 star=normalize(vec3(-.238,extent.y>.74?.397:.242,1.));
        vec3 p=d-star;
        float r2=dot(p,p);
        float disc=1.-smoothstep(.000011,.000024,r2);
        float corona=.00027/(.00008+r2)+.0024/(.012+r2);
        float streak=.28/((1.+p.y*p.y*520000.)*(1.+r2*31.));
        vec3 sun=vec3(1.,.59,.28)*corona+vec3(1.,.86,.68)*(disc+streak);
        c+=sun+.16*field*field;
        if(ink)c=c*vec3(1.07,.63,.67)+vec3(.044,.012,.05);
        gl_FragColor=vec4(c,1.);
      }`
  }))
  dome.frustumCulled=false;dome.renderOrder=12;scene.add(dome)

  // A distant stellar sphere and a continuously wrapping local volume.
  // Each dust trail spans two positions of the same grain during exposure.
  const random=rng(14408),stars=[],grains=[]
  for(let i=0;i<12200;i++){
    const a=random()*Math.PI*2,y=random()*2-1,r=Math.sqrt(1-y*y)
    stars.push(Math.sin(a)*r,y,Math.cos(a)*r,random())
  }
  for(let i=0;i<970;i++)grains.push(random(),random(),random(),random())
  const starGeo=new T.BufferGeometry()
  const positions=new T.InterleavedBuffer(new Float32Array(stars),4)
  starGeo.setAttribute('position',new T.InterleavedBufferAttribute(positions,3,0))
  starGeo.setAttribute('magnitude',new T.InterleavedBufferAttribute(positions,1,3))
  const starsLayer=new T.Points(starGeo,new T.ShaderMaterial({
    uniforms:shared,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform mat3 basis;uniform vec2 extent;uniform float pixel;
      attribute float magnitude;varying vec4 energy;
      void main(){
        vec3 p=position*basis;
        gl_Position=vec4(p.xy/extent,p.z*.99999,p.z);
        float power=pow(magnitude,17.);
        gl_PointSize=max(1.,pixel*(1.32+power*3.8));
        energy=vec4(mix(vec3(.46,.67,1.),vec3(1.,.8,.58),fract(position.y*154.8)),.19+power*.76);
      }`,
    fragmentShader:`varying vec4 energy;
      void main(){
        vec2 q=gl_PointCoord-.5;
        gl_FragColor=vec4(energy.rgb,energy.a*exp(-12.*dot(q,q)));
      }`
  }))
  const nearGeo=new T.InstancedBufferGeometry()
  nearGeo.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,0,1,0,1,1,0,1,-1,0],3))
  nearGeo.setAttribute('grain',new T.InstancedBufferAttribute(new Float32Array(grains),4))
  nearGeo.setIndex([0,1,2,0,2,3]);nearGeo.instanceCount=grains.length/4
  const drift=new T.Mesh(nearGeo,new T.ShaderMaterial({
    uniforms:shared,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`uniform mat3 basis;uniform vec2 extent;
      uniform vec3 origin;uniform float speed,clock;
      attribute vec4 grain;varying vec4 energy;
      void main(){
        vec3 q=mod(grain.xyz*540.-origin-vec3(0.,0.,clock*1.7),540.)-270.;
        vec3 p=q*basis;
        float dist=length(p);
        float brightness=smoothstep(4.,21.,dist)*(1.-smoothstep(140.,258.,dist));
        vec2 dir=normalize(p.xy+vec2(.00001));
        float size=.038+.074*grain.w;
        p.xy+=vec2(dir.y,-dir.x)*position.y*size;
        p.z+=position.x*(.42+speed*.032);
        gl_Position=vec4(p.xy/extent,.42*p.z,p.z);
        energy=vec4(mix(vec3(.39,.73,1.),vec3(1.,.72,.51),grain.w),brightness*(.28+.54*grain.w)*(1.-position.x));
      }`,
    fragmentShader:`varying vec4 energy;void main(){gl_FragColor=energy;}`
  }))
  drift.material.forceSinglePass=true
  for(const obj of [starsLayer,drift]){
    obj.frustumCulled=false;obj.renderOrder=obj===drift?5:-5;scene.add(obj)
  }
  // Only the distant field and the reference sun are cached. A depth
  // tested copy behind opaque bodies keeps the same foreground occlusion.
  const mode=steadySky(),far=new T.Scene()
  const film=new T.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false})
  const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{sky:{value:film.texture}},depthWrite:false,
    vertexShader:`varying vec2 q;
      void main(){q=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`uniform sampler2D sky;varying vec2 q;
      void main(){gl_FragColor=texture2D(sky,q);}`
  }))
  backdrop.frustumCulled=false;backdrop.renderOrder=12;backdrop.visible=false
  scene.add(backdrop)
  let ready=false
  return {
    update(w,h,f,t,{yaw,pitch,ux,uy,uz,speed,pixel,offset,still},renderer,camera){
      if(!ready&&sky.naturalWidth){texture.needsUpdate=true;ready=true}
      dome.visible=ready
      basis.fromArray(cameraAxes(yaw,pitch));extent.set(.5*w/f,.5*h/f)
      origin.set(ux,uy,uz)
      shared.clock.value=t;shared.speed.value=speed;shared.pixel.value=pixel
      shared.offset.value=offset;drift.visible=!still
      if(!ready)return
      const width=renderer.domElement.width,height=renderer.domElement.height
      const state=mode([w,h,f,yaw,pitch,pixel,offset,width,height].join(','),performance.now())
      backdrop.visible=state!=='direct'
      if(state==='direct'){
        if(dome.parent!==scene)scene.add(dome,starsLayer)
      }else if(state==='resolve'){
        far.add(dome,starsLayer)
        film.setSize(width,height)
        renderer.setRenderTarget(film)
        renderer.render(far,camera)
        renderer.setRenderTarget(null)
      }
    },
    dispose(){
      for(const obj of [dome,starsLayer,drift,backdrop]){obj.geometry.dispose();obj.material.dispose()}
      film.dispose();texture.dispose()
    }
  }
}
