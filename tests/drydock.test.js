import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stationMesh,stationPose} from '../src/drydock.js'

test('the launch station keeps a navigable centre line and all indexed plates intact',()=>{
  const {vertices,faces}=stationMesh()
  assert.ok(vertices.every(v=>v.every(Number.isFinite)))
  assert.ok(faces.every(([p])=>p.length===4&&p.every(i=>!!vertices[i])))
  const span=Math.max(...vertices.map(([x,y,z])=>Math.hypot(x,y,z)))
  for(const phone of [true,false])for(let i=0;i<600;i++){
    const [x,y,z]=stationPose(phone,i)
    assert.ok(Math.hypot(x,y)>span*(phone?.68:1.26))
    assert.ok(z>0)
  }
})
