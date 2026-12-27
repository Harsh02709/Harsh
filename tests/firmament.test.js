import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {cameraAxes,steadySky} from '../src/firmament.js'

test('flight ray projection is invertible through turns and pitch extrema',()=>{
  for(const a of [-2.5,0,1.71,2*Math.PI])for(const b of [-1.48,.3,1.48]){
    const basis=new T.Matrix3().fromArray(cameraAxes(a,b))
    assert.ok(Math.abs(basis.determinant()-1)<1e-10)
    const ray=new T.Vector3(.32,-.17,1)
    const world=ray.clone().applyMatrix3(basis)
    assert.ok(ray.distanceTo(world.applyMatrix3(basis.clone().transpose()))<1e-10)
  }
})

import {flyby,firstContact,intercept,nextDestination,tourRoute} from '../src/flyby.js'
import {neighbourhood,sightlines,projectBody} from '../src/flight.js'
import {swipeYaw} from '../src/pilot.js'
import {initEngine} from '../src/worlds.js'
import {readFileSync} from 'node:fs'
test('a guided leg starts on pose, clears the rings and completes one full orbit',()=>{
  const pose={x:-30,y:5,z:125,yaw:14,pitch:-.5}
  const path=flyby(pose,{centre:[123,-90,630],radius:130})
  for(const k in pose)assert.ok(Math.abs(path(0)[k]-pose[k])<.000001)
  for(let i=0;i<2500;i++){
    const a=path(i/100)
    assert.ok(Math.hypot(a.x-123,a.y+90,a.z-630)>=130*2.33)
    assert.ok(Number.isFinite(a.yaw+a.pitch+a.bank))
  }
  assert.ok(!path(0).orbiting&&path(8).orbiting&&path(18).orbiting)
  const end=path(30)
  assert.ok(end.done&&!end.orbiting)
  const start=path(3.5)
  assert.ok(start.orbiting)
  assert.ok(Math.abs(end.yaw-start.yaw-Math.PI*2)<.03)
  assert.ok(Math.abs(end.bank)<1e-12)
})

test('a stable bearing resolves once and turning or resizing invalidates the cached projection',()=>{
  const choose=steadySky()
  assert.equal(choose('north',20),'direct')
  assert.equal(choose('north',120),'direct')
  assert.equal(choose('north',212),'resolve')
  assert.equal(choose('north',220),'reuse')
  assert.equal(choose('east',221),'direct')
  assert.equal(choose('west',222),'direct')
  assert.equal(choose('north',230),'direct')
  assert.equal(choose('north',420),'resolve')
  assert.equal(choose('portrait',600),'direct')
})


test('horizontal swipes turn in the same direction as the stick, including across north',()=>{
  assert.equal(swipeYaw(0,50),.2)
  assert.equal(swipeYaw(0,-50),-.2)
  assert.equal(swipeYaw(swipeYaw(6.26,50),-50),6.26)
})

test('contact uses the first physical hit even for reverse flight or a skipped frame',()=>{
  const left=[-40,0,0,5,2],right=[25,0,0,8,12]
  const point=(x,y=0)=>({x,y,z:0})
  assert.equal(firstContact(point(-90),point(90),[right,left]),left)
  assert.equal(firstContact(point(90),point(-90),[left,right]),right)
  assert.equal(firstContact(point(40,9),point(25,9),[right]),right)
  assert.equal(firstContact(point(40,10),point(25,10),[right]),null)
  assert.equal(firstContact(point(34),point(36),[right]),null)
  assert.equal(firstContact(point(26),point(26),[right]),null)
})

test('continuous Auto transfers keep their pose, avoid neighbouring bodies and move to other worlds',()=>{
  for(const portrait of [false,true]){
    let pose={x:0,y:0,z:54,yaw:0,pitch:0}
    const recent=[]
    for(let leg=0;leg<24;leg++){
      const cluster=neighbourhood(...[pose.x,pose.y,pose.z].map(v=>Math.round(v/680)),2,portrait)
      const target=nextDestination(pose,cluster,recent)
      assert.ok(target)
      if(!leg)assert.equal(target.id,2)
      assert.ok(!recent.includes(target.id))
      recent.push(target.id)
      if(recent.length>10)recent.shift()
      const path=flyby(pose,target)
      for(const k of ['x','y','z','yaw','pitch'])assert.ok(Math.abs(path(0)[k]-pose[k])<1e-6)
      for(let t=0;t<30;t+=.25){
        const next=path(t)
        assert.equal(firstContact(pose,next,cluster),null)
        pose=next
        if(pose.done)break
      }
      assert.ok(pose.done)
    }
  }
})

test('loading the native engine mid-flight cannot reseed the scene',async()=>{
  const before=neighbourhood(2,-5,6,2,true)
  await initEngine(readFileSync('public/sky.wasm'))
  assert.deepEqual(neighbourhood(2,-5,6,2,true),before)
})

test('an off-axis projected disc cannot replace the subject of an Auto orbit',()=>{
  const near={id:4,x:-180,y:285,r:255,d:230}
  const subject={id:2,x:190,y:285,r:126,d:370}
  assert.equal(sightlines([near,subject],400,subject)[0].id,2)
  assert.equal(sightlines([near,subject],400)[0].id,4)
})


test('turning past nearby Earth clears the screen once without a second limb or a radius spike',()=>{
  const w=390,h=744,f=w*1.08
  for(const side of [-1,1])for(const distance of [135,200,255,360]){
    let initial,exited=false
    for(let i=0;i<=899;i++){
      const a=i*Math.PI/1800
      const p=projectBody([w/2+side*f*Math.tan(a),h/2,distance*Math.cos(a)],106,distance,w,h,f)
      if(!p){exited=true;continue}
      assert.equal(exited,false)
      initial??=p.r
      assert.equal(p.r,initial)
      assert.equal(p.d,distance)
    }
    assert.ok(initial&&exited)
  }
})

test('impact pose stays on the capture boundary even at boost speed',()=>{
  const earth=[16,84,408,106,2]
  for(const direction of [-1,1]){
    const from={x:16,y:84,z:408-direction*146}
    const to={...from,z:408-direction*109}
    const hit=intercept(from,to,[earth])
    assert.equal(hit.body,earth)
    assert.ok(Math.abs(hit.z-(408-direction*106*1.18))<1e-8)
    assert.equal(hit.x,16)
    assert.equal(hit.y,84)
  }
})

test('Auto lets the pilot skip, retrace the last transfer and resume the same sequence',()=>{
  for(const compact of [true,false]){
    let pose={x:0,y:0,z:54,yaw:0,pitch:0}
    const tour=tourRoute(),ids=[]
    const travel=(direction,wait)=>{
      const cluster=neighbourhood(...[pose.x,pose.y,pose.z].map(v=>Math.round(v/680)),2,compact)
      const leg=tour(pose,cluster,direction,null,true)
      assert.ok(leg)
      const first=leg.path(0)
      for(const k of ['x','y','z','yaw','pitch'])assert.ok(Math.abs(first[k]-pose[k])<1e-6,k)
      let arrival=null
      for(let i=1;i<=2200;i++){
        const next=leg.path(i/100)
        assert.equal(firstContact(pose,next,cluster),null)
        assert.ok(Math.hypot(pose.x-next.x,pose.y-next.y,pose.z-next.z)<20)
        pose=next
        if(pose.orbiting)arrival??=i
        if(arrival&&i>=arrival+wait)break
      }
      assert.ok(arrival&&arrival<440)
      return leg
    }
    const first=travel(1,730)
    assert.equal(first.canBack,false)
    assert.equal(tour(pose,[],-1),null)
    ids.push(first.target.id)
    for(let i=0;i<6;i++)ids.push(travel(1,680).target.id)
    for(let i=5;i>=0;i--)assert.equal(travel(-1,900).target.id,ids[i])
    for(let i=1;i<=6;i++)assert.equal(travel(1,180).target.id,ids[i])
  }
})
