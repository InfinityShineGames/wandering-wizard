import {readFileSync,readdirSync,lstatSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {readProject} from '../../../../observatory/server/cycle.mjs'
import {requirements} from '../../../../observatory/shared/requirements.mjs'

const read=file=>readFileSync(file,'utf8')
const root=fileURLToPath(new URL('../../../../mage/docs/ww-cycles/',import.meta.url))
const axes=['대상','수량','관계','확장','상태']
const blank=x=>!x||/^(-+|—|TBD|TODO|미정|없음)$/i.test(x)
export function checkDesign(text){
  const rows=text.split(/\r?\n/).filter(s=>/^\s*\|.*\|\s*$/.test(s))
    .map(s=>s.trim().slice(1,-1).split('|').map(x=>x.trim()))
  return axes.flatMap(axis=>{
    const found=rows.filter(r=>r[0]===axis)
    if(found.length!==1)return [axis+(found.length?' 중복':' 누락')]
    const [, ...fields]=found[0]
    if(fields.length!==4)return [axis+' 열 수 오류']
    if(fields[0]==='제외')return blank(fields[1])?[axis+' 제외 사유 누락']:[]
    return fields.flatMap((v,i)=>blank(v)?[axis+' '+['가정','조건','대응','실패'][i]+' 누락']:[])
  })
}

// Pass the actual record path relative to ww-cycles. Never infer the latest cycle.
export function checkRecord(path,ids,readProjectFn=readProject){
  const match=/^(?:([a-z][a-z0-9-]*)\/)?(\d{3}\.md)$/.exec(path)
  assert(match,'현재 과제 상대 경로 필요')
  const [,project,file]=match
  const {log,error}=readProjectFn(project,file,root)
  assert(log && log.file===file,error||'과제 불일치')
  if(readProjectFn===readProject){
    assert(lstatSync(join(root,path)).isFile(),"과제 파일 필요")
    assert.equal(read(join(root,path)).split(/\r?\n/,1)[0].replace(/^# /,'').trim(),log.title,'과제 제목 불일치')
  }
  const {items,warnings}=requirements(log.entries)
  console.log(path,log.title,log.entries.at(-1)?.title,items.length+'건')
  const errors=[...warnings]
  if(ids===null){
    console.table(items.map(({id,status,report,audit})=>({id,status,report:report?.version,audit:audit?.version})))
    return errors.concat(items.flatMap(x=>x.errors.map(e=>x.id+" "+e)))
  }
  if(!ids.length||!items.length)errors.push('요구 또는 계획 없음')
  if(new Set(ids).size!==ids.length)errors.push('계획 번호 중복')
  for(const id of ids)if(!items.some(x=>x.id===id))errors.push(id+' 미등록')
  for(const item of items){
    if(!ids.includes(item.id))errors.push(item.id+' 계획 누락')
    if(item.status!=='통과')errors.push([item.id,item.status,...item.errors].join(' '))
  }
  return errors
}

export function manifest(dir){
  const files=[]
  function walk(rel){
    for(const d of readdirSync(join(dir,rel),{withFileTypes:true})){
      const path=join(rel,d.name)
      if(d.isDirectory())walk(path)
      else{
        assert(d.isFile(),'일반 파일만 동결 가능 '+path)
        files.push([path,createHash('sha256').update(readFileSync(join(dir,path))).digest('hex')])
      }
    }
  }
  walk('')
  return files.sort(([a],[b])=>a<b?-1:a>b?1:0)
}
export function score(a,b){
  assert(a.length===b.length&&/^[01]+$/.test(a)&&/^[01]+$/.test(b),'같은 수의 유효 판정 필요')
  const count=(x,y)=>[...a].filter((v,i)=>v===x&&b[i]===y).length
  const gained=count('0','1'),lost=count('1','0'),same=count('1','1')
  return {total:a.length,before:same+lost,after:same+gained,gained,lost}
}
export function suspect(text){
  return text.split('\n').flatMap((line,i)=>/\b(?:if|switch)\s*\([^)]*={2,3}\s*['"\d]|\bcase\s+['"\d]|\b\w+\s*=\s*\[\s*['"]/.test(line)
    ?[(i+1)+' '+line.trim().slice(0,100)]:[])
}
export function checkRoutes(routes,edges){
  assert(routes.length>1 && new Set(routes).size===routes.length,'진입 및 고유 화면 목록 필요')
  const errors=[]
  for(const id of new Set(edges.flat()))if(!routes.includes(id))errors.push('미등록 '+id)
  for(const reverse of [false,true]){
    const seen=new Set([routes[0]])
    for(const id of seen)for(const [a,b] of edges){
      if(id===(reverse?b:a))seen.add(reverse?a:b)
    }
    for(const id of routes)if(!seen.has(id))errors.push((reverse?'복귀':'도달')+' 불가 '+id)
  }
  return errors
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [cmd,file,...args]=process.argv.slice(2)
  let errors=[]
  switch(cmd){
    case 'design': errors=checkDesign(read(file));break
    case 'inspect': errors=checkRecord(file,null);break
    case 'record': errors=checkRecord(file,args);break
    case 'warn': console.log(suspect(read(file)).join('\n'));break
    case 'freeze': {
      const files=manifest(file)
      assert(files.length,'빈 폴더')
      console.log(JSON.stringify(files,null,2));break
    }
    case 'verify': assert.deepEqual(manifest(file),JSON.parse(read(args[0])));break
    case 'score': console.log(score(file,args[0]));break
    default: throw Error('design / record / warn / freeze / verify / score 중 선택')
  }
  for(const msg of errors)console.error(msg)
  if(errors.length)process.exitCode=1
}
