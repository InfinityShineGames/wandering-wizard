import {closeSync, constants, fstatSync, lstatSync, openSync, readdirSync, readFileSync, readSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {projectNames} from '../shared/projects.mjs'

const cycleRoot=join(homedir(),'wandering-wizard','mage/docs/ww-cycles')
const cycleName=/^\d{3}(?:-v[1-9]\d*)?\.md$/
const isCurrent=name=>/^\d{3}\.md$/.test(name)
const byNumber=new Intl.Collator('en',{numeric:true})

function filesIn(dir) {
  try {
    if(!lstatSync(dir).isDirectory())throw Error('과제 폴더 확인 필요')
    return readdirSync(dir,{withFileTypes:true})
      .filter(f=>f.isFile() && cycleName.test(f.name)).map(f=>f.name)
      .sort((a,b)=>Number(isCurrent(b))-Number(isCurrent(a)) || byNumber.compare(b,a))
  } catch(e) { if(e.code==='ENOENT')return []; throw e }
}

function readRecord(dir,file,preview=false) {
  const fd=openSync(join(dir,file),constants.O_RDONLY|constants.O_NOFOLLOW)
  try {
    const stat=fstatSync(fd)
    if(!stat.isFile() || stat.size>128*1024)throw Error('과제 기록 크기 초과')
    if(preview) {
      // 목록에는 첫 줄만 필요하다. 본문 크기와 무관하게 읽는 양을 제한한다.
      const buf=Buffer.alloc(1024)
      const prefix=buf.toString('utf8',0,readSync(fd,buf))
      return prefix.split(/\r?\n/,1)[0].replace(/^# /,'').trim() || file
    }
    return parseCycle(file,stat,readFileSync(fd,'utf8'))
  } finally { closeSync(fd) }
}

function parseCycle(file,stat,source) {
  const [head,...parts]=source.trim().split(/^## /m)
  const entries=parts.map(block=>{
    const [label,...lines]=block.trim().split(/\r?\n/)
    const [step,state,title]=label.split(' | ')
    if(!/^[1-7]$/.test(step)||!state||!title)throw Error('과제 단계 확인 필요')
    return {step:Number(step),state,title,lines:lines.filter(Boolean)}
  })
  if(!entries.length)throw Error('과제 기록 없음')
  return {file,title:head.replace(/^# /,'').trim(),modified:stat.mtimeMs,entries}
}

export function readCycle(dir=cycleRoot) {
  const file=filesIn(dir).find(isCurrent)
  return file ? readRecord(dir,file) : null
}

export function readProject(project='engine',file=undefined,root=cycleRoot) {
  if(typeof project!=='string'||!Object.hasOwn(projectNames,project))throw Error('프로젝트 확인 필요')
  if(file!==undefined && (typeof file!=='string'||!cycleName.test(file)))throw Error('과제 번호 확인 필요')
  const dir=project==='engine' ? root : join(root,project)
  let files
  try { files=filesIn(dir) }
  catch { return {project,cycles:[],log:null,error:'과제 목록을 읽을 수 없습니다.'} }
  const selected=file ?? files.find(isCurrent)
  let log=null, error
  if(selected && !files.includes(selected))error='선택한 과제가 없습니다.'
  const cycles=files.map(name=>{
    let title=name
    try {
      if(name===selected) {
        log=readRecord(dir,name)
        title=log.title
      } else title=readRecord(dir,name,true)
    } catch {
      if(name===selected)error='선택한 과제 기록을 읽을 수 없습니다.'
    }
    return {file:name,title}
  })
  return {project,cycles,log,...(error ? {error} : {})}
}
