import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initial,update} from '../observatory/client/river/author.ts'

const tap=(x,y,id=null)=>({type:'tap',point:{x,y},id})
const tool=kind=>({type:'tool',kind})
const apply=(s,...inputs)=>inputs.reduce(update,s)
const bank=tap(.1,.3), water=tap(.5,.7), right=tap(.91,.48)
const place=()=>apply(initial,tool('bern'),bank,tool('log'),right,tool('rienne'),water)

test('빈 강에서 물과 강둑 어느 쪽이든 먼저 놓고 번호와 위치만 붙인다',()=>{
  assert.deepEqual(initial.pieces,[])
  for(const kind of ['rienne','bern','log']){
    for(const first of [water,bank]){
      const s=apply(initial,tool(kind),first)
      assert.deepEqual(s.pieces,[{id:'1',kind,...first.point}])
      assert.equal(s.selected,'1')
      assert.equal(s.tool,null)
    }
  }
})

test('한 자리에서 새 인물로 교체하고 동명이인 하나만 옮기고 지운다',()=>{
  const s=place()
  const before=structuredClone(s.pieces)
  const swap=update(s,{type:'replace',kind:'bern'})
  assert.deepEqual(s.pieces,before)
  assert.deepEqual(swap.pieces,[before[0],before[1],{id:'4',kind:'bern',...water.point}])
  assert.equal(swap.selected,'4')
  const moved=apply(swap,tap(.1,.3,'1'),{type:'move'},tap(.7,.2))
  assert.equal(moved.moving,false)
  assert.equal(moved.selected,'1')
  assert.deepEqual(moved.pieces,[{id:'1',kind:'bern',x:.7,y:.2},...swap.pieces.slice(1)])
  const removed=update(moved,{type:'remove'})
  assert.deepEqual(removed.pieces,swap.pieces.slice(1))
  assert.equal(removed.selected,null)
  assert.deepEqual(apply(removed,tool('rienne'),bank).pieces.at(-1),{id:'5',kind:'rienne',...bank.point})
})

test('점유된 자리로 이동이 거절되면 다시 시도하거나 취소할 수 있다',()=>{
  const s=place()
  const blocked=apply(s,{type:'move'},tap(.91,.48,'2'))
  assert.deepEqual(blocked.pieces,s.pieces)
  assert.equal(blocked.selected,'3')
  assert.equal(blocked.moving,true)
  assert.ok(blocked.notice)
  const cancelled=update(blocked,{type:'cancel'})
  assert.equal(cancelled.moving,false)
  assert.deepEqual(update(cancelled,tap(.7,.2)).pieces,s.pieces)
  const moved=update(blocked,tap(.7,.2))
  assert.deepEqual(moved.pieces[2],{id:'3',kind:'rienne',x:.7,y:.2})
})

test('배치 취소와 기존 통나무 선택은 새 개체를 만들지 않는다',()=>{
  const s=place()
  const cancelled=apply(s,tool('bern'),{type:'cancel'},tap(.8,.1))
  assert.deepEqual(cancelled.pieces,s.pieces)
  const hit=apply(s,tool('bern'),tap(.91,.48,'2'))
  assert.deepEqual(hit.pieces,s.pieces)
  assert.equal(hit.selected,'2')
  assert.deepEqual(update(hit,{type:'replace',kind:'bern'}).pieces,s.pieces)
})
