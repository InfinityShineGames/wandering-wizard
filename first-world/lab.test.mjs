import test from 'node:test'
import assert from 'node:assert/strict'
import * as lab from './shared/lab.mjs'
import {mass,simulate,validate} from './shared/world.mjs'

test('실험 장면은 입력 데이터만 주며 실제 물리 결과로 구분된다',()=>{
  assert.equal(typeof lab.scenes,'object')
  const [drop,stack,hit]=lab.scenes.map(s=>simulate(s))
  assert.equal(drop.events[0].tick,77)
  assert.ok(stack.frames.at(-1).state[2][1]>2)
  assert.ok(hit.events.some(e=>e.b>=0 && e.axis===0))
  assert.ok(hit.frames.some(f=>f.state[1][3]>0))
})
test('재질 변경은 밀도에 따라 질량과 실제 충돌 결과를 바꾼다',()=>{
  assert.ok(lab.materials?.length>2)
  const s=lab.scenes[2]
  const other={...s,bodies:[{...s.bodies[0],...lab.materials[2]},s.bodies[1]]}
  assert.ok(mass(other.bodies[0])>mass(s.bodies[0]))
  const max=o=>Math.max(...simulate(o).frames.map(f=>f.state[1][3]))
  assert.ok(max(other)>max(s))
})
test('여러 시점과 배율에서 화면 드래그를 지면 이동으로 되돌릴 수 있다',()=>{
  assert.equal(typeof lab.camera,'function')
  for(const angle of [0,.3,1.7,3,5]){
    const cam=lab.camera(375,280,angle,1.25)
    const a=cam.point([0,2,0]), b=cam.point([-2,2,3])
    const [x,z]=cam.move(b[0]-a[0],b[1]-a[1])
    assert.ok(Math.abs(x+2)<1e-6 && Math.abs(z-3)<1e-6)
  }
})
test('상자를 위에 추가하고 실제 크기에 맞춰 겹치지 않게 배치한다',()=>{
  assert.equal(typeof lab.stackAbove,'function')
  const s=lab.scenes[0]
  const b=lab.stackAbove(s.bodies,0)
  validate({...s,bodies:[...s.bodies,b]})
  assert.equal(b.p[1],s.bodies[0].p[1]+1)
})

test('면의 회전과 배율을 합치면 두 변이 투영한 좌표와 일치한다',()=>{
  assert.equal(typeof lab.transformFace,'function')
  for (const [x,y,u,v] of [[-44,-12,27,-20],[0,42,-17,-15],[13,25,7,1]]){
    const {a,b,sx,sy}=lab.transformFace(x,y,u,v)
    for(const [angle,X,Y] of [[b,x,y],[b+Math.PI/2,u,v]]){
      const mx=sx*Math.cos(angle),my=sy*Math.sin(angle)
      assert.ok(Math.abs(mx*Math.cos(a)-my*Math.sin(a)-X)<1e-6)
      assert.ok(Math.abs(mx*Math.sin(a)+my*Math.cos(a)-Y)<1e-6)
    }
  }
})
test('밀기에서 처음부터 바닥에 놓인 정상 하중을 충돌로 집계하지 않는다',()=>{
  const r=simulate(lab.scenes[2])
  assert.equal(r.events[0].axis,0)
  assert.ok(r.events[0].tick>1)
})
test('밀도의 효과만 비교할 때 마찰과 반발은 고정한다',()=>{
  assert.equal(typeof lab.withDensity,'function')
  const s=lab.scenes[2],a=s.bodies[0]
  const b=lab.withDensity(a,7800)
  assert.deepEqual(b,{...a,density:7800})
  const old=simulate(s), next=simulate({...s,bodies:[b,s.bodies[1]]})
  assert.equal(old.events[0].tick,next.events[0].tick)
  assert.ok(next.frames.at(-1).state[1][0]>old.frames.at(-1).state[1][0])
})

test('바닥 탭은 카메라 방향과 배율에 맞게 이동하며 공중의 높이를 유지한다',()=>{
  for (const a of [0, .57, Math.PI / 2, 3.6]) for(const zoom of [.5,1,2]){
    const cam=lab.camera(355,260,a,zoom)
    assert.equal(typeof cam.place,'function')
    assert.deepEqual(cam.place(...cam.point([-1.25,0,2]),2.5),[-1.25,2.5,2])
    assert.deepEqual(cam.place(...cam.point([9,0,-8]),.5),[5,.5,-5])
    assert.deepEqual(cam.place(...cam.point([.37,0,-.41]),1),[.25,1,-.5])
  }
})
