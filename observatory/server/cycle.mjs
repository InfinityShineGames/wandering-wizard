import {readdirSync, readFileSync, statSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'

export function readCycle(dir=join(homedir(),'wandering-wizard','mage/docs/ww-cycles')) {
  let file
  try { file=readdirSync(dir,{withFileTypes:true}).filter(f=>f.isFile() && /^\d{3}\.md$/.test(f.name)).map(f=>f.name).sort().at(-1) }
  catch(e) { if(e.code==='ENOENT')return null; throw e }
  if(!file)return null
  const src=join(dir,file), stat=statSync(src)
  if(stat.size>128*1024)throw Error('과제 기록 크기 초과')
  const [head,...parts]=readFileSync(src,'utf8').trim().split(/^## /m)
  const entries=parts.map(block=>{
    const [label,...lines]=block.trim().split(/\r?\n/)
    const [step,state,title]=label.split(' | ')
    if(!/^[1-7]$/.test(step)||!state||!title)throw Error('과제 단계 확인 필요')
    return {step:Number(step),state,title,lines:lines.filter(Boolean)}
  })
  if(!entries.length)throw Error('과제 기록 없음')
  return {file,title:head.replace(/^# /,'').trim(),modified:stat.mtimeMs,entries}
}
