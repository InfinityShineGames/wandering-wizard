import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initial, update} from '../observatory/client/river/controls.ts'
import {examples, arrivals, arrivalExample} from '../observatory/client/river/examples.ts'

const tap=(x,y,id=null)=>({type:'tap',point:{x,y},id,area:x<.18||x>.82?'bank':'water'})
const left=tap(.08,.41),right=tap(.9,.69)
const edit=(...actions)=>actions.reduce(update,initial)

test('깃발·선택·근거·예상이 독립적이고, 단서가 없어도 직접 짚는다',()=>{
  const state=edit(left,tap(.3,.4),tap(.535,.25,'log'),{type:'evidence'},{type:'forecast'},right)
  assert.equal(state.selected,'log')
  assert.equal(state.evidence,true)
  assert.equal(state.forecast,true)
  assert.deepEqual(state.first,left.point)
  assert.deepEqual(state.flag,right.point)
  const changed=update(state,{type:'example',key:'edgeOnly'})
  assert.equal(changed.forecast,false)
  assert.equal(examples[changed.key].forecast,null)
  assert.deepEqual(update(changed,left).flag,left.point)
  assert.equal(examples.edgeOnly.pieces.some(p=>p.id==='center'),false)
  assert.deepEqual(examples.newcomer.pieces,examples.both.pieces)
  assert.notEqual(examples.newcomer.water,examples.both.water)
  assert.notEqual(examples.stream.log,examples.both.log)
})
test('진행 입력은 예시를 전환하지 않고 결과 비교 중 원래 선택을 보존한다',()=>{
  const before=edit(left,right,{type:'forecast'})
  const request=update(before,{type:'advance'})
  assert.equal(request.scene,'watch')
  assert.match(request.notice,/4초.*미연결/)
  const result=update(request,{type:'scene',scene:'arrival'})
  const change=update(result,{type:'scene',scene:'weaker'})
  assert.notDeepEqual(arrivals[change.scene].pieces,arrivals[result.scene].pieces)
  assert.deepEqual(update(change,left).flag,right.point)
  assert.deepEqual(update(change,{type:'scene',scene:'watch'}),before)
})
test('빈 강은 둑에 놓기를 거절하고 선택한 한 개만 제거한다',()=>{
  const empty=edit(left,{type:'scene',scene:'edit'},{type:'tool',kind:'leaf'})
  const denied=update(empty,right)
  assert.match(denied.notice,/강둑/)
  assert.deepEqual(denied.pieces,[])
  const leaf=update(denied,tap(.4,.3))
  const both=update(update(leaf,{type:'tool',kind:'log'}),tap(.6,.7))
  const only=update(update(both,tap(.4,.3,leaf.selected)),{type:'remove'})
  assert.deepEqual(only.pieces,[both.pieces[1]])
  assert.equal(only.pieces[0].kind,'log')
  assert.match(only.notice,/미연결/)
  assert.deepEqual(update(only,{type:'scene',scene:'watch'}).flag,left.point)
})
test('관찰 전후 제거 시 도착 예시에도 중앙 잎은 돌아오지 않는다',()=>{
  for(const key of ['edgeOnly','after','both'])for(const scene of ['arrival','weaker']){
    assert.deepEqual(arrivalExample(scene,key).pieces.map(p=>p.id),examples[key].pieces.map(p=>p.id))
  }
  assert.equal(examples.after.forecast,examples.both.forecast)
})
test('빈 강과 관찰 화면을 오가도 각 화면의 선택 기록을 잃지 않는다',()=>{
  const watch=edit(left,tap(.5,.25,'log'),{type:'evidence'},{type:'forecast'})
  const editScene={type:'scene',scene:'edit'}
  const leave={type:'scene',scene:'watch'}
  const state=[editScene,{type:'tool',kind:'leaf'},tap(.5,.5),leave].reduce(update,watch)
  assert.equal(state.selected,'log')
  assert.equal(state.evidence,true)
  assert.equal(state.forecast,true)
  assert.equal(state.flag,left.point)
  assert.deepEqual(update(state,editScene).pieces,state.pieces)
})
