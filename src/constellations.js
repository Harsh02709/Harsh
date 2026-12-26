import * as T from 'three'
import {catalogue} from './radiance.js'
import {softwareGL} from './quality.js'

// Both layouts share particle identity. The name layer projects a subset
// with the same camera using projectSky, without any GPU position readback.
export function planetarium(canvas,dots){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false})
  const soft=softwareGL(renderer.getContext())
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.05,10)
  camera.position.z=3.6
  const shell=new T.Group()
  scene.add(shell)
  const sphere=[],arms=[],luminosity=[]
  const stars=dots.concat(catalogue(soft?11600:28300))
  for(const [i,p] of stars.entries()){
    const q=i<dots.length?1:.976+.024*p.weight
    const radius=i<dots.length?1:.27+p.weight*.81
    sphere.push(q*p.x,-q*p.y,q*p.z)
    arms.push(p.u*radius,-p.v,p.w*radius)
    luminosity.push(p.weight,p.phase,Number(i<dots.length&&i%11===0))
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(sphere,3))
  geometry.setAttribute('galaxy',new T.Float32BufferAttribute(arms,3))
  geometry.setAttribute('source',new T.Float32BufferAttribute(luminosity,3))
  const u={mixing:{value:0},time:{value:0},pixel:{value:1}}
  const starfield=new T.Points(geometry,new T.ShaderMaterial({
    uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`attribute vec3 galaxy,source;
      uniform float mixing,time,pixel;
      varying vec3 radiance;
      void main(){
        vec3 p=mix(position,galaxy,mixing);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        float nearSide=1.-smoothstep(2.5,4.74,-eye.z);
        float bright=pow(source.x,6.);
        float core=exp(-length(p.xz)*3.7)*mixing;
        float f=3.6/max(.1,-eye.z);
        float intensity=.13+.5*bright+.08*cos(source.y+time*1.6)+source.z*.9;
        vec3 tint=mix(vec3(.23,.51,1.),vec3(.67,.95,1.),source.x);
        tint=mix(tint,vec3(1.,.49,.19),max(core,source.z));
        radiance=tint*intensity*(.3+.9*nearSide+.61*mixing);
        gl_PointSize=max(1.,pixel*f*(1.6+2.7*bright+source.z*6.+core*8.));
      }`,
    fragmentShader:`varying vec3 radiance;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=dot(p,p);
        float alpha=max(0.,1.-r)/(1.+6.*r);
        gl_FragColor=vec4(radiance,alpha);
      }`
  }))
  starfield.renderOrder=2
  shell.add(starfield)

  // A graticule lives just inside the star shell. Fade the reference
  // surface as the catalogue collapses into the plane of the galaxy.
  const grid=new T.Mesh(new T.SphereGeometry(.967,72,48),new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,
    vertexShader:`varying vec3 axis,eye;varying vec2 location;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        axis=normalMatrix*normal;eye=-p.xyz;location=uv;
      }`,
    fragmentShader:`varying vec3 axis,eye;varying vec2 location;
      uniform float mixing;
      void main(){
        vec3 n=normalize(axis);
        float mu=max(0.,dot(n,normalize(eye)));
        float edge=1.-mu;
        vec2 div=location*vec2(24.,12.);
        vec2 line=abs(fract(div-.5)-.5)/max(fwidth(div),vec2(.0001));
        float meridian=1.-smoothstep(.0,.9,min(line.x,line.y));
        float arc=max(0.,dot(normalize(vec3(-.57,.74,.15)),n));
        vec3 pigment=mix(vec3(.009,.029,.074),vec3(.042,.13,.245),arc);
        pigment+=vec3(.17,.56,.97)*(pow(edge,3.)*(.4+1.1*arc)+meridian*.21);
        gl_FragColor=vec4(pigment,1.-smoothstep(.0,.51,mixing));
      }`
  }))
  shell.add(grid)

  const rails=[]
  for(let i=0;i<3;i++){
    const rail=new T.Group()
    rail.rotation.set(-1.31+.064*i,.021*i,.44,'ZYX')
    const radius=1.23+.065*i
    const loop=new T.EllipseCurve(0,0,radius,radius).getPoints(192)
    const line=new T.Line(new T.BufferGeometry().setFromPoints(loop),new T.LineBasicMaterial({
      color:i===0?0xf9bc80:0x76baff,transparent:true,opacity:i===1?.38:.25,depthWrite:false
    }))
    line.renderOrder=1
    const beacon=new T.Mesh(new T.SphereGeometry(i===1?.021:.012,10,8),new T.MeshBasicMaterial({color:i===1?0xffc591:0xa0e8ff}))
    rail.add(line,beacon);scene.add(rail)
    rails.push({beacon,radius})
  }
  return {
    paint(w,h,r,time,spin,tilt,mix){
      const density=Math.min(devicePixelRatio,soft?1:1.6,1640/w)
      if(canvas.width!==Math.floor(w*density)||canvas.height!==Math.floor(h*density)){
        renderer.setSize(w*density,h*density,false)
        camera.aspect=w/h
        camera.fov=T.MathUtils.radToDeg(2*Math.atan(.5*h/(3.6*r)))
        camera.updateProjectionMatrix()
      }
      u.pixel.value=density;u.time.value=time;u.mixing.value=mix
      shell.rotation.set(-tilt,-spin,.19,'ZXY')
      grid.visible=mix<.52
      grid.material.depthWrite=mix<.02
      for(const [i,{beacon,radius}] of rails.entries()){
        const angle=i*1.86+time*.27/(radius**1.5)
        beacon.position.set(radius*Math.cos(angle),radius*Math.sin(angle),0)
      }
      renderer.render(scene,camera)
    },
    dispose(){
      scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
      renderer.dispose()
      if(!canvas.isConnected)renderer.forceContextLoss()
    }
  }
}
