import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,appendFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {readCycle} from '../observatory/server/cycle.mjs'
import {play} from '../first-world/shared/reach.mjs'

test('새 기록과 수정 내역을 재시작 없이 읽고, 번호가 가장 큰 과제를 연다',()=>{
  const dir=mkdtempSync(join(tmpdir(),'ww-log-'))
  const file=join(dir,'009.md')
  writeFileSync(join(dir,'notes.md'),'unrelated')
  assert.equal(readCycle(dir),null)
  writeFileSync(file,'# 009 · 시험\n\n## 3 | 진행 | 예측\nA\n')
  assert.equal(readCycle(dir).entries[0].lines[0],'A')
  appendFileSync(file,'\n## 3 | 수정 | 관측\nB\n')
  assert.deepEqual(readCycle(dir).entries.map(e=>e.state),['진행','수정'])
  writeFileSync(join(dir,'010.md'),'# 010 · 다음\n\n## 1 | 확정 | 새 과제\nC')
  assert.equal(readCycle(dir).file,'010.md')
  appendFileSync(join(dir,'010.md'),'\n## 9 | 미정 | 오류')
  assert.throws(()=>readCycle(dir),/단계/)
})

test('001의 간단 조작과 세부 0도·80cm의 결과를 동일 시각에 대조한다',()=>{
  const steps=[{op:'lift',id:0,u:0},{op:'aim',x:1,y:0},{op:'pull',power:180}]
  const direct=play({actions:steps})
  const precise=play({actions:[steps[0],{op:'aim',x:Math.cos(0),y:Math.sin(0)},steps[2]]})
  assert.deepEqual(precise,direct)
  const ticks=direct.events.map(e=>e.tick)
  assert.deepEqual(ticks,[1,144,181])
  const alt=play({actions:steps,config:{respond:false},sampleTicks:ticks})
  assert.equal(direct.events[2].force,180)
  assert.equal(alt.samples.find(f=>f.tick===181).force,0)
  assert.equal(direct.final.b[0],2.297)
  assert.equal(alt.final.b[0],2.4)
})
