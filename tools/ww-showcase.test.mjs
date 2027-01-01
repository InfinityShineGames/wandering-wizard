import test from 'node:test'
import assert from 'node:assert/strict'
import {showcase} from '../observatory/shared/showcase.mjs'

const checked = (id,version='v1') => [
  {step:3,state:'자기보고',title:id+' · '+version+' · 확인',lines:['위치 변경','근거 — 기록']},
  {step:3,state:'기획 감사',title:id+' · '+version+' · 통과',lines:['위치 확인','근거 — 대조']},
]
const scope = {step:1,state:'작업 범위',title:'작업',lines:['이번 요구 — T1 T2','관련 목표 — T3']}
const record = {
  step:3,state:'직접 해보기',title:'두 사람을 바꿔 볼까?',
  lines:['대상 — 세계 저작','판본 — T2 v2 T1 v1','변화 — 자리 교체','근거 — 빈 자리 비교','조작 — 두 번 누르세요.','한계 — 화면만 연결'],
}
const entries = [
  ...['T1','T2','T3'].map(id=>({step:1,state:'기획',title:id+' · 자리',lines:['자리 변경','판정 기준 — 위치']})),
  scope,...checked('T1'),...checked('T2'),...checked('T2','v2'),record,
]

test('O4 · 이번 요구의 판본을 모두 확인하고 최신 소개 문구를 쓴다',()=>{
  const changed={...record,title:'새 제목',lines:record.lines.map(s=>s.replace('빈 자리 비교','양쪽 대조'))}
  const result=showcase([...entries,changed,...checked('T3')])
  assert.equal(result.title,changed.title)
  assert.equal(result.evidence,'양쪽 대조')
  assert.equal(result.change,'자리 교체')
  assert.equal(result.hint,'두 번 누르세요.')
  assert.equal(result.limit,'화면만 연결')
})

test('O4 · 같은 저작 대상이라도 선택한 그림만 표시한다',()=>{
  const story=lines=>showcase([...entries,{...record,lines:[...record.lines,...lines]}])
  assert.equal(story([]).picture,undefined)
  assert.equal(story(['그림 — 베른 두 명']).picture,'베른 두 명')
  assert.equal(story(['그림 — 통나무']).picture,undefined)
  assert.equal(story(['그림 — 베른 두 명','그림 — 통나무']),null)
})

test('O4 · 새 범위와 새 판본, 감사 대기, 오류, 빈 기록에는 이전 소개를 붙이지 않는다',()=>{
  for(const log of [[],[record],entries.slice(0,-1),[...entries,scope],
    [...entries,checked('T1','v2')[0]],[...entries,...checked('T1','v2')],
    [...entries,checked('T1')[1]],[...entries,{...scope,lines:['이번 요구 — T1 T2 T9']},record]]){
    assert.equal(showcase(log),null)
  }
})

test('O4 · 중복·누락·임의 대상·다른 판본이 섞인 소개는 열지 않는다',()=>{
  for(const lines of [
    record.lines.slice(0,-1),[...record.lines,'대상 — 세계 저작'],
    ['대상 — 실행',...record.lines.slice(1)],
    ...['T2 v2','T1 v1 T1 v1','T1 v1 T2 v2 T3 v1','T2 v1 T1 v1','T2 v2 T1 v1 T2'].map(ids=>
      [record.lines[0],'판본 — '+ids,...record.lines.slice(2)]),
  ])assert.equal(showcase([...entries,{...record,lines}]),null)
})
