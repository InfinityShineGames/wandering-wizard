import test from 'node:test'
import assert from 'node:assert/strict'
import * as engine from './shared/world.mjs'

const box = (x=0,y=0.5,z=0) => ({
  p:[x,y,z], v:[0,0,0], size:[1,1,1], density:100, bounce:0, friction:0,
})
function run(bodies, ticks=120, gravity=9.81) {
  assert.equal(typeof engine.simulate, 'function', '새 물리 엔진이 필요함')
  return engine.simulate({ bodies, gravity },ticks)
}
function near(x,want,tol=1e-5){assert.ok(Math.abs(x-want)<tol, x+' vs '+want)}

test('10m 자유 낙하 1초 후 위치와 속도, 질량 무관',()=>{
  const b=box(0,10), c={...box(3,10),density:8000}
  const {frames}=run([b,c])
  for (const [,y,, ,vy] of frames.at(-1).state) { near(y,5.095); near(vy,-9.81) }
  assert.equal(b.p[1],10)
})
test('바닥에 닿은 뒤 안정적으로 정지하며 실제 첫 충격이 기록된다',()=>{
  const {frames,events}=run([box(0,2.5)],480)
  near(frames.at(-1).state[0][1],.5,.001)
  near(frames.at(-1).state[0][4],0)
  assert.equal(events[0].tick,77)
  assert.equal(events[0].b,-1)
  near(events[0].impulse,100*9.81*77/120,.001)
})
test('탄성 충돌에서 질량과 부피에 따른 운동량 전달',()=>{
  const a={...box(-1,1),v:[2,0,0],bounce:1}
  const b={...box(1,1),size:[1,2,1],bounce:1}
  const {frames}=run([a,b],120,0)
  const [left,right]=frames.at(-1).state
  near(left[3],-2/3); near(right[3],4/3)
})
test('다른 깊이에 있는 물체는 통과하고 같은 깊이에서는 충돌한다',()=>{
  const a={...box(0,1,-2),v:[0,0,3]}
  const b=box(0,1,0)
  assert.equal(run([a,b],120,0).events[0].axis,2)
  assert.equal(run([a,box(2,1,0)],120,0).events.length,0)
})
test('마찰, 반발, 중력은 데이터로 결정된다',()=>{
  const a={...box(),v:[1,0,0]}
  near(run([a]).frames.at(-1).state[0][3],1)
  near(run([{...a,friction:0.8}]).frames.at(-1).state[0][3],0)
  assert.ok(run([{...box(0,2.5),bounce:0.8}]).frames.at(-1).state[0][1]>1)
  near(run([box(0,2.5)],120,0).frames.at(-1).state[0][1],2.5)
})
test('다섯 상자가 4초 후에도 쌓여 있고 반복 실행이 일치한다',()=>{
  const bodies=Array.from({length:5},(_,i)=>box(0,i+.5))
  const result=run(bodies,480)
  assert.deepEqual(run(bodies,480),result)
  result.frames.at(-1).state.forEach((s,i)=>near(s[1],i+.5,.01))
})
test('허용 범위 밖 입력과 중첩 배치를 거부한다',()=>{
  for(const list of [[box(),box()],[{...box(),density:0}],[box(0,NaN)],Array(20).fill(box())]){
    assert.throws(()=>run(list),RangeError)
  }
})
