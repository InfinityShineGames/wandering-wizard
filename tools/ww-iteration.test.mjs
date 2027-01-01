import test from 'node:test'
import assert from 'node:assert/strict'
import {requirements} from '../observatory/shared/requirements.mjs'
import {iteration} from '../observatory/shared/iteration.mjs'

const plan = id => ({step:1, state:'기획', title:id+' · 이동', lines:['위치를 바꾼다.', '판정 기준 — 위치 변경']})
const scope = (...lines) => ({step:1, state:'작업 범위', title:'이번 작업', lines})
const report = {step:3, state:'자기보고', title:'R1 · v1 · 확인', lines:['이동했다.', '근거 — 이동 기록']}
const audit = {...report, state:'기획 감사', title:'R1 · v1 · 통과'}
const old = {...scope('이번 요구 — R3'), title:'이전 작업'}
const latest = scope('이번 요구 — R2  R1', '관련 목표 — G1')
const read = entries => iteration(entries, requirements(entries).items)
const ids = items => items.map(item=>item.id)

test('O2 · 등록 순서와 이전 작업의 새 보고에 관계없이 최신 1단계 범위의 순서로 표시한다', () => {
  for (const order of [['R1','R2'], ['R2','R1']]) {
    const entries = [...order.map(plan), plan('G1'), plan('R3'), old, latest,
      {...report, title:'R3 · v1 · 확인'}, {...old, step:3}]
    const {items} = requirements(entries)
    const result = iteration(entries, items)
    assert.equal(result.title, latest.title)
    assert.deepEqual(ids(result.current), ['R2','R1'])
    assert.deepEqual(ids(result.related), ['G1'])
    assert.deepEqual(result.warnings, [])
    assert.deepEqual(ids(items), [...order, 'G1', 'R3'])
    assert.equal(result.current[1], items.find(item=>item.id==='R1'))
  }
})

test('O2 · 같은 번호의 다른 과제나 이전 판본의 감사를 가져오지 않는다', () => {
  const entries = [plan('R1'), scope('이번 요구 — R1'), report, audit]
  assert.equal(read(entries).current[0].status, '통과')
  const next = read([...entries, {...report, title:'R1 · v2 · 확인'}]).current[0]
  assert.equal(next.status, '감사 대기')
  assert.equal(next.audit, null)
  assert.equal(read([plan('R1'), scope('이번 요구 — R1')]).current[0].status, '미보고')
  const other = iteration([plan('R1'), scope('이번 요구 — R1')], requirements(entries).items)
  assert.deepEqual(other.current, [])
  assert.ok(other.warnings.length)
  assert.equal(read([plan('R1'), {...old, step:2}]), null)
  assert.equal(read([]), null)
})

test('O2 · 범위를 쓴 뒤 등록한 번호는 새 범위로 정정해야 연결된다', () => {
  const entries = [old, plan('R3')]
  assert.deepEqual(read(entries).current, [])
  assert.deepEqual(ids(read([...entries, scope('이번 요구 — R3')]).current), ['R3'])
})

test('O2 · 겹치거나 잘못된 번호를 알리고 유효한 요구는 한 번만 보여 준다', () => {
  const result = read([plan('R1'), plan('G1'), scope('관련 목표 — R1 G1 G1', '이번 요구 — R1 R1 X9')])
  assert.deepEqual(ids(result.current), ['R1'])
  assert.deepEqual(ids(result.related), ['G1'])
  for (const error of [/R1.*중복/, /G1.*중복/, /R1.*겹침/, /X9.*미등록/]) {
    assert.ok(result.warnings.some(message=>error.test(message)))
  }
})

test('O2 · 최신 범위의 본문이 비었거나 잘못돼도 과거 묶음을 되살리지 않는다', () => {
  for (const lines of [[], ['이번 요구 —'], ['관련 목표 — R3'], ['이번 요구 - R3'], ['이번 요구 — R9']]) {
    const result = read([plan('R3'), old, scope(...lines)])
    assert.equal(result.title, '이번 작업')
    assert.deepEqual(result.current, [])
    assert.ok(result.warnings.length > 0)
  }
})
