import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,rmSync,symlinkSync,writeFileSync} from 'node:fs'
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
  mkdirSync(join(root,'003.md'))
  assert.deepEqual(readProject('observatory',undefined,root).cycles,[])
  assert.deepEqual(readProject('engine',undefined,root).cycles,[{file:'001.md',title:'001 · 엔진'}])
  assert.equal(readProject('engine','002.md',root).log,null)
  for(const project of ['..','constructor','',null])assert.throws(()=>readProject(project,undefined,root),/프로젝트/)
  for(const file of ['../001.md','observatory/001.md','001Xmd','notes.md','',null,['001.md']])
    assert.throws(()=>readProject('engine',file,root),/번호/)
})
