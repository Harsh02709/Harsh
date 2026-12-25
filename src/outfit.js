import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

// All dimensions are local to Coat in expedition.glb. Batch the hardware into
// one draw and let the joint carry it through breathing, flight and landing.
export function equip(coat,flying){
  const pieces=[],vents=[]
  const brass=0xe9ae67,enamel=0x243950,steel=0x7494a5
  function plate(geometry,tint){
    const color=new T.Color(tint),n=geometry.attributes.position.count
    const colors=new T.BufferAttribute(new Float32Array(3*n),3)
    for(let i=0;i<n;i++)colors.setXYZ(i,color.r,color.g,color.b)
    geometry.setAttribute('color',colors)
    pieces.push(geometry)
  }
  // A domed, ringed planet lapel pin on the clear side of the diagonal strap.
  const mount=g=>g.rotateY(-.37).translate(-.13,.527,.228)
  plate(mount(new T.SphereGeometry(.052,16,8).scale(1,1,.39)),enamel)
  plate(mount(new T.TorusGeometry(.05,.006,5,20)),brass)
  plate(mount(new T.SphereGeometry(.027,12,8).scale(1,1,.53).translate(0,0,.016)),brass)
  plate(mount(new T.TorusGeometry(.044,.005,5,20).rotateX(-1.16).rotateZ(.5).translate(0,0,.022)),steel)

  // Recessed pressure vessels sit against the existing brass frame rails.
  // Each flared bell has a darker throat and two machined retaining collars.
  for(const side of [-1,1]){
    const place=g=>g.translate(side*.302,0,-.38)
    plate(place(new T.CylinderGeometry(.061,.062,.345,12).translate(0,.406,0)),enamel)
    plate(place(new T.SphereGeometry(.061,12,6).translate(0,.579,0)),steel)
    for(const y of [.261,.549]){
      plate(place(new T.CylinderGeometry(.065,.065,.026,12).translate(0,y,0)),brass)
    }
    plate(place(new T.CylinderGeometry(.043,.064,.078,12).translate(0,.198,0)),steel)
    plate(place(new T.TorusGeometry(.059,.009,5,16).rotateX(Math.PI/2).translate(0,.158,0)),brass)
    const throat=place(new T.CircleGeometry(.05,16).rotateX(Math.PI/2).translate(0,.156,0))
    if(flying)vents.push(throat)
    else plate(throat,enamel)
  }
  const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.37,metalness:.53})
  metal.name='Brass'
  const hardware=new T.Mesh(mergeGeometries(pieces),metal)
  hardware.name='Expedition hardware'
  coat.add(hardware)
  if(!flying)return

  const glow=new T.MeshBasicMaterial({color:0xb4e0ff})
  const exhaust=new T.Mesh(mergeGeometries(vents),glow)
  exhaust.name='Drive throats'
  coat.add(exhaust)
  return thrust=>glow.color.setRGB(.29+.9*thrust,.58+1.3*thrust,.97+1.7*thrust)
}
