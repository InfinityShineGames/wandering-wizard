import test from 'node:test'
import assert from 'node:assert/strict'
import {start,lift,play,duration} from './shared/reach.mjs'
const hold={op:'lift',id:0,u:0},aim={op:'aim',x:1},pull={op:'pull'}
const run=(config={},actions=[hold,aim,pull])=>play({config,actions})

test('arm range matches the two public distances; contact and holding are distinct',()=>{
  assert.equal(run({distance:.7},[aim]).final.other,-1)
  assert.equal(run({distance:3},[aim]).final.other,null)
  assert.equal(run({respond:false},[hold,aim]).final.other,null)
  assert.equal(run({},[hold,aim]).final.other,0)
})
test('holding point matters only if the reach boundary lies between the two tips',()=>{
  for(const distance of [2.25,2.9]){
    const get=u=>run({distance},[hold,{op:'slide',u},aim]).final
    assert.equal(get(0).other,0)
    assert.equal(get(.5).other,distance===2.25?0:null)
  }
  assert.equal(run({length:1.35},[hold,aim]).final.gap,0)
  assert.equal(run({length:1.34},[hold,aim]).final.other,null)
})
test('grip respects distance and weight and ignores the label',()=>{
  const s=start()
  s.items[0].name='쇠막대'
  assert.equal(lift(s,0,.5),'팔이 닿지 않음')
  assert.equal(lift(s,2,0),'들 힘 부족')
  assert.equal(lift(s,0,0),'잡음')
})
test('slack before load, open hands and release stop transmission',()=>{
  const r=run(),t=r.events.find(f=>f.force>0)
  assert.ok(t.tick>2*duration)
  assert.ok(r.final.b[0]<2.4)
  for(const x of [run({respond:false}),run({},[hold,aim,{op:'release'},pull]),run({},[hold,aim,{op:'other'},pull])]){
    assert.equal(x.final.b[0],2.4)
    assert.equal(x.events.some(f=>f.force>0),false)
  }
})
test('weak grip and weak footing have separate traces',()=>{
  const r=run({grip:60}),e=r.events.find(f=>f.load>60)
  assert.equal(e.other,null);assert.equal(e.force,0)
  const ice=run({friction:.06},[hold,aim,pull,pull])
  assert.ok(ice.events.some(f=>f.slip&&f.force>f.brace))
  assert.ok(ice.final.a[0]>run({},[hold,aim,pull,pull]).final.a[0])
})
test('reach bounds throughout a crossing, deterministic replay and trace neutrality',()=>{
  const input={actions:[hold,aim,...Array(6).fill(pull)]}
  const r=play(input)
  for(const f of [...r.frames,...r.events]){
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
    assert.ok(dist(f.a,f.hand)<.802)
    if(f.end)assert.ok(dist(f.b,f.end)<.752)
  }
  assert.ok(r.final.b[0]<0)
  assert.deepEqual(play(input,false).final,r.final)
  assert.deepEqual(play(input),r)
})
test('aim changes direction, lift and throw depend on location and release speed',()=>{
  const aimed=run({},[hold,{op:'aim',x:0,y:1}]).final
  assert.ok(aimed.bars[0][3]>1)
  const fly=run({},[hold,{op:'throw'}]).final
  assert.equal(fly.held,null)
  assert.ok(fly.bars[0][0]<-1.5)
})
test('paired event time is exact even between normal playback samples',()=>{
  const r=run()
  const sampleTicks=r.events.map(f=>f.tick)
  const paired=play({config:{respond:false},actions:[hold,aim,pull],sampleTicks})
  assert.equal(paired.samples.find(f=>f.tick===181).force,0)
  assert.deepEqual(paired.final,run({respond:false}).final)
})
test('a joined hand cannot rotate through the partner to teleport the player',()=>{
  const r=run({},[hold,aim,{op:'aim',x:-1}])
  assert.deepEqual(r.final.a,[-.5,0])
  assert.ok(r.final.other!==null)
})
