import {test} from 'node:test'
import assert from 'node:assert/strict'
import {copyFileSync,mkdirSync,mkdtempSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {readCycle,readProject} from '../observatory/server/cycle.mjs'

function setup(t) {
  const root=mkdtempSync(join(tmpdir(),'ww-projects-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  return root
}

function record(dir,id,name) {
  mkdirSync(dir,{recursive:true})
  writeFileSync(join(dir,id+'.md'),'# '+id+' · '+name+'\r\n\r\n## 1 | 확인 | 내용\r\n'+name)
}

test('프로젝트별 같은 번호, 최신순 목록, 이전 과제 지정과 갱신',t=>{
  const root=setup(t), obs=join(root,'observatory')
  record(root,'001','엔진')
  record(obs,'001','관측소')
  record(join(root,'method'),'001','방법론')
  record(obs,'010','새 과제')
  assert.deepEqual(readProject(undefined,undefined,root).log,readCycle(root))
  const latest=readProject('observatory',undefined,root)
  assert.deepEqual(latest.cycles,[{file:'010.md',title:'010 · 새 과제'},{file:'001.md',title:'001 · 관측소'}])
  assert.deepEqual(latest.log,readCycle(obs))
  for(const [project,name] of [['engine','엔진'],['observatory','관측소'],['method','방법론']]){
    const result=readProject(project,'001.md',root)
    assert.equal(result.project,project)
    assert.deepEqual(result.log.entries[0].lines,[name])
  }
  record(obs,'001','정정')
  assert.equal(readProject('observatory',undefined,root).cycles[1].title,'001 · 정정')
  assert.equal(readProject('observatory','001.md',root).log.title,'001 · 정정')
})

test('현재판을 우선하고 보관본은 같은 프로젝트에서 지정해야 열린다',t=>{
  const root=setup(t)
  record(root,'001','재기획')
  record(root,'001-v1','첫 판')
  record(root,'999-v2','이전 판')
  record(root,'999-v10','이전 판 10')
  record(join(root,'method'),'001-v1','방법론 첫 판')
  const latest=readProject('engine',undefined,root)
  assert.deepEqual(latest.log.entries[0].lines,['재기획'])
  assert.deepEqual(readCycle(root),latest.log)
  assert.deepEqual(latest.cycles.map(c=>c.file),['001.md','999-v10.md','999-v2.md','001-v1.md'])
  assert.deepEqual(readProject('engine','001-v1.md',root).log.entries[0].lines,['첫 판'])
  assert.deepEqual(readProject('method','001-v1.md',root).log.entries[0].lines,['방법론 첫 판'])
  assert.equal(readProject('observatory','001-v1.md',root).log,null)
  record(root,'002','다음')
  assert.equal(readProject('engine',undefined,root).log.file,'002.md')
  assert.equal(readCycle(root).file,'002.md')
})

test('보관본만 있을 때도 목록에는 남고 기본 선택은 비어 있다',t=>{
  const root=setup(t)
  record(root,'001-v1','첫 판')
  assert.equal(readCycle(root),null)
  const latest=readProject('engine',undefined,root)
  assert.equal(latest.log,null)
  assert.deepEqual(latest.cycles,[{file:'001-v1.md',title:'001-v1 · 첫 판'}])
  assert.equal(readProject('engine','001-v1.md',root).log.file,'001-v1.md')
})

test('빈 프로젝트와 없는 번호, 선택한 기록 오류에 대체 기록이 없다',t=>{
  const root=setup(t)
  record(root,'001','유효')
  assert.deepEqual(readProject('method',undefined,root),{project:'method',cycles:[],log:null})
  writeFileSync(join(root,'002.md'),'# 002 · 불완전\n\n## 9 | 오류 | 단계')
  writeFileSync(join(root,'003.md'),'X'.repeat(128*1024+1))
  for(const file of [undefined,'002.md','003.md','004.md']){
    const result=readProject('engine',file,root)
    assert.equal(result.log,null)
    assert.ok(result.error)
    assert.deepEqual(result.cycles.map(c=>c.file),['003.md','002.md','001.md'])
  }
  assert.equal(readProject('engine','001.md',root).log.title,'001 · 유효')
})

test('허용되지 않은 프로젝트, 경로, 파일 및 폴더 링크를 따라가지 않는다',t=>{
  const root=setup(t)
  record(root,'001','엔진')
  symlinkSync(root,join(root,'observatory'),'dir')
  symlinkSync(join(root,'001.md'),join(root,'002.md'))
  symlinkSync(join(root,'001.md'),join(root,'001-v1.md'))
  mkdirSync(join(root,'003.md'))
  assert.deepEqual(readProject('observatory',undefined,root).cycles,[])
  assert.deepEqual(readProject('engine',undefined,root).cycles,[{file:'001.md',title:'001 · 엔진'}])
  assert.equal(readProject('engine','002.md',root).log,null)
  assert.equal(readProject('engine','001-v1.md',root).log,null)
  for(const project of ['..','constructor','__proto__','unknown','method/../engine',['engine'],'',null])assert.throws(()=>readProject(project,undefined,root),/프로젝트/)
  for(const file of ['../001.md','observatory/001.md','001Xmd','notes.md','',null,['001.md'],
    '../001-v1.md','001-v0.md','001-v01.md','001-v1/002.md','001-v1Xmd','001-v1.md.bak'])
    assert.throws(()=>readProject('engine',file,root),/번호/)
})

test('별도 사본에서 공유 목록만 바꾸면 서버도 변경된 프로젝트만 읽는다',async t=>{
  const root=setup(t)
  mkdirSync(join(root,'server'))
  mkdirSync(join(root,'shared'))
  copyFileSync(new URL('../observatory/server/cycle.mjs',import.meta.url),join(root,'server/cycle.mjs'))
  writeFileSync(join(root,'shared/projects.mjs'),"export const projectNames={extra:'추가'}")
  record(join(root,'extra'),'001','추가 과제')
  const {readProject}=await import(join(root,'server/cycle.mjs'))
  assert.equal(readProject('extra','001.md',root).log.title,'001 · 추가 과제')
  assert.throws(()=>readProject('method',undefined,root),/프로젝트/)
})
