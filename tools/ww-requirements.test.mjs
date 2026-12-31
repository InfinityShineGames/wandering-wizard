import test from 'node:test'
import assert from 'node:assert/strict'
import {requirements} from '../observatory/shared/requirements.mjs'

const plan = {step:1, state:'기획', title:'R1 · 손을 놓기', lines:['놓으면 당김이 끊긴다.', '판정 기준 — 놓은 뒤 상대 변위는 0cm']}
const report = {step:3, state:'자기보고', title:'R1 · v1 · 확인', lines:['놓고 당기면 0cm', '근거 — 공개 시험 1번']}

test('O1 · 기획만 있어도 전체 원문과 순서를 보존하고 사후 점검을 분리한다', () => {
  const other = {...plan, title:'P10 · 새 조건'}
  const history = {step:7, state:'사후 점검', title:'R2 · 위반 · 후보 누락', lines:['실패']}
  const {items, warnings} = requirements([history, plan, other])
  assert.deepEqual(warnings, [])
  assert.deepEqual(items.map(x => x.plan), [plan, other])
  assert.deepEqual(items.map(x => [x.id,x.status]), [['R1','미보고'], ['P10','미보고']])
  assert.deepEqual(requirements([history]), {items:[], warnings:[]})
})

test('O1 · 중복과 미등록, 선보고, 불완전한 기획은 경고하고 덮어쓰지 않는다', () => {
  const {items, warnings} = requirements([plan, {...plan, title:'R1 · 바뀐 제목'}, {...report, title:'N9 · v1 · 확인'}])
  assert.equal(items.length, 1)
  assert.equal(items[0].title, '손을 놓기')
  assert.equal(items[0].status, '오류')
  assert.match(warnings[0], /N9/)
  assert.equal(requirements([report, plan]).items[0].status, '오류')
  for (const lines of [[plan.lines[0]], [plan.lines[1]], ['원문','판정 기준 — ']]) {
    assert.equal(requirements([{...plan, lines}]).items[0].status, '오류')
  }
})

const audit = {step:3, state:'기획 감사', title:'R1 · v1 · 통과', lines:['놓은 뒤에만 힘이 끊겼다.', '근거 — 재실행 1번']}
const report2 = {...report, title:'R1 · v2 · 확인'}
const audit2 = {...audit, title:'R1 · v2 · 통과'}
const current = (...records) => requirements([plan, ...records]).items[0]

test('O2 · 최신판 보고 뒤 해당 판본을 감사해야 하고 요구 간에 섞이지 않는다', () => {
  const entries = [plan, {...plan,title:'Q12 · 길이'}, report]
  const {items} = requirements(entries)
  assert.deepEqual(items.map(i=>i.status), ['감사 대기', '미보고'])
  assert.equal(current(report,audit).status, '통과')
  const updated = current(report,audit,report2)
  assert.equal(updated.report.version, 'v2')
  assert.equal(updated.audit, null)
  assert.equal(updated.status, '감사 대기')
  assert.equal(current(report,audit,report2,audit2).status, '통과')
})

test('O2 · 모든 판정 조합에서 일치 여부와 근거를 보존한다', () => {
  const pairs = {확인:'통과', 부분:'부분', 위반:'위반', 미검증:'보류'}
  for (const [self, expected] of Object.entries(pairs)) {
    for (const verdict of Object.values(pairs)) {
      const item = current({...report,title:'R1 · v1 · '+self}, {...audit,title:'R1 · v1 · '+verdict})
      assert.equal(item.status, verdict === expected ? expected : '불일치')
      assert.equal(item.report.verdict, self)
      assert.equal(item.audit.verdict, verdict)
      assert.deepEqual(item.audit.lines, audit.lines)
    }
  }
})

test('O2 · 순서·판본·본문·근거·단계·중복 오류로는 통과할 수 없다', () => {
  for (const records of [
    [audit, report], [report, audit2], [report, report2, audit], [report2, audit2],
    [report, report2, report, audit],
    [report, report, audit], [report, audit, audit], [report, audit, plan],
    [report, {...audit,step:7}], [report, {...audit,title:'R1 · 확인'}],
    [report, audit, {...report2, lines:['근거 — 실행']}],
    [{...report,lines:['실행함']}, audit], [report, {...audit,lines:['확인','근거 —  ']}],
    [{...report, title:'R1 · v1 · 통과'}, audit], [report, {...audit, title:'R1 · v1 · 확인'}],
  ]) {
    const item = current(...records)
    assert.equal(item.status, '오류', JSON.stringify(records))
    assert.ok(item.errors.length > 0)
  }
})
