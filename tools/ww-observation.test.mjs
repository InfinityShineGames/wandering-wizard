import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,appendFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {readCycle} from '../observatory/server/cycle.mjs'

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
