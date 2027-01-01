import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stagePress} from '../observatory/client/river/stageGeometry.ts'

const authorPress=(event,w,h,items)=>stagePress(event,w,h,items,'author')
const pieces = [
  {id:'1',kind:'bern',x:.1,y:.4},
  {id:'2',kind:'bern',x:.4,y:.6},
  {id:'3',kind:'log',x:.9,y:.25},
]
test('강둑의 베른과 물 위의 베른, 강둑의 통나무를 각각 짚는다',()=>{
  for(const p of pieces){
    const {x,y,id}=p
    const hit=authorPress({offsetX:x*300,offsetY:y*250},300,250,pieces)
    assert.equal(hit[1],id)
    assert.deepEqual(hit[0],{x,y})
  }
})
test('겹치는 터치 영역에서 더 가까운 인물을 선택한다',()=>{
  const near={...pieces[0],id:'4',x:.2}
  const hit=authorPress({locationX:47,locationY:100},300,250,[...pieces,near])
  assert.equal(hit[1],'4')
})
test('바깥 입력은 무시하고 비어 있는 땅을 그대로 전달한다',()=>{
  assert.equal(authorPress({offsetX:-1,offsetY:20},300,250,pieces),null)
  assert.equal(authorPress({},300,250,pieces),null)
  assert.equal(authorPress({offsetX:4,offsetY:220},300,250,pieces)[1],null)
})
