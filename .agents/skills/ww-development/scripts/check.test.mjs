import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {checkDesign, checkRecord, manifest, score, suspect, checkRoutes} from './check.mjs'

const rows=['대상','수량','관계','확장','상태'].map(k=>'| '+k+' | 가정 | 바꿀 조건 | 유지할 동작 | 실패 관측값 |')
test('검토표의 누락·중복·빈칸을 구분하고 사유 있는 제외 허용',()=>{
  assert.deepEqual(checkDesign(rows.join('\n')),[])
  for (const bad of [[],[...rows,rows[0]],rows.slice(1),rows.map(s=>s.replace('바꿀 조건',' '))])
    assert.ok(checkDesign(bad.join('\n')).length)
  assert.deepEqual(checkDesign(['| 대상 | 제외 | 대상이 없는 상수 | — | — |',...rows.slice(1)].join('\n')),[])
})
test('현재 과제 고정, 빈 요구와 재감사 누락 및 계획 불일치 차단',()=>{
  const entry=(step,state,title)=>({step,state,title,lines:['내용','근거 — 대조','판정 기준 — 결과']})
  const entries=[entry(1,'기획','A1 · 테스트'),entry(3,'자기보고','A1 · v1 · 확인'),entry(3,'기획 감사','A1 · v1 · 통과')]
  const read=()=>({log:{file:'012.md',entries}})
  const run=(ids=['A1'])=>checkRecord('method/012.md',ids,read)
  assert.deepEqual(run(),[])
  assert.ok(run(['A2']).length)
  assert.throws(()=>checkRecord('method/013.md',['A1'],read))
  assert.throws(()=>checkRecord('../012.md',['A1'],read))
  entries.push(entry(3,'자기보고','A1 · v2 · 확인'))
  assert.ok(run().length)
  entries.length=0
  assert.ok(run().length)
})
test('동결한 폴더에서 추가·수정·삭제 감지',t=>{
  const root=mkdtempSync(join(tmpdir(),'ww-lock-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const a=join(root,'a')
  writeFileSync(a,'x')
  const before=manifest(root)
  assert.deepEqual(before,manifest(root))
  writeFileSync(join(root,'b'),'more')
  assert.notDeepEqual(before,manifest(root))
  rmSync(join(root,'b'))
  writeFileSync(a,'y')
  assert.notDeepEqual(before,manifest(root))
  rmSync(a)
  assert.notDeepEqual(before,manifest(root))
})
test('평가 쌍별 획득과 상실, 분모 오류',()=>{
  assert.deepEqual(score('010','100'),{total:3,before:1,after:1,gained:1,lost:1})
  for(const b of ['','?','10'])assert.throws(()=>score('0',b))
})
test('의심 분기는 경고용으로 추출',()=>{
  assert.equal(suspect("if(project === 'thing'){}\nif(index===0){}").length,2)
  assert.equal(suspect('if (ready) open()').length,0)
})
test('도달·복귀 불가능과 미등록 경로 구분',()=>{
  const routes=['a','b','c'], links=[['a','b'],['b','a'],['b','c'],['c','a']]
  assert.deepEqual(checkRoutes(routes,links),[])
  assert.match(checkRoutes(routes,links.slice(0,2)).join(),/도달/)
  assert.match(checkRoutes(routes,links.slice(0,3)).join(),/복귀/)
  assert.match(checkRoutes(routes,[...links,['c','d']]).join(),/미등록/)
})
