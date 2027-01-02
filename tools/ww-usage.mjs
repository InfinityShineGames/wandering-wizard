import {createReadStream} from 'node:fs'
import {createInterface} from 'node:readline'
import {parseArgs} from 'node:util'
import {pathToFileURL} from 'node:url'

const help='node tools/ww-usage.mjs [--weekly-tokens N] [--json] FILE...'
const count=n=>Number.isSafeInteger(n)&&n>=0

// Shared account snapshots overlap across agents; never sum individual rate changes.
function interval(points) {
  points.sort((a,b)=>Date.parse(a.timestamp)-Date.parse(b.timestamp))
  const first=points[0]??null, last=points.at(-1)??null
  let status='ok'
  if (!first || Date.parse(first.timestamp)===Date.parse(last.timestamp)) status='insufficient'
  // Concurrent clients round server reset times to whole seconds.
  else if (points.some(p=>Math.abs(p.resets_at-first.resets_at)>2)) status='reset'
  else if (points.some((p,i)=>i && p.used_percent<points[i-1].used_percent)) status='decrease'
  else if (first.used_percent===last.used_percent) status='unchanged'
  const dailyPercent=status==='ok'?Number(((last.used_percent-first.used_percent)*7).toPrecision(12)):null
  return {status,first,last,dailyPercent}
}

async function readSession(file,points) {
  let id,agent_path=null,latest
  const lines=createInterface({input:createReadStream(file),crlfDelay:Infinity})
  for await (const line of lines) {
    if (!line.trim()) continue
    let e
    try { e=JSON.parse(line) } catch { throw Error('JSONL 파싱 실패') }
    const p=e?.payload
    if (e?.type==='session_meta') {
      if (!p?.id || typeof p.id!=='string' || (id && id!==p.id)) throw Error('세션 ID 누락 또는 혼합')
      id=p.id
      agent_path=p.agent_path??null
    }
    if (e?.type!=='event_msg'||p?.type!=='token_count') continue
    const time=Date.parse(e.timestamp)
    if (!Number.isFinite(time)) throw Error('시각 누락')
    const usage=p.info?.total_token_usage
    if (usage && (!latest || time>=latest.time)) latest={time,usage}
    const limits=p.rate_limits
    if (!limits || limits.limit_id!=='codex') continue
    for (const s of [limits.primary,limits.secondary]) {
      if (s?.window_minutes!==10080 || !Number.isFinite(s.used_percent) ||
          s.used_percent<0 || s.used_percent>100 || !count(s.resets_at) || !s.resets_at) continue
      points.push({timestamp:e.timestamp,used_percent:s.used_percent,resets_at:s.resets_at})
    }
  }
  if (!id || !latest) throw Error('세션 ID 또는 누적 토큰 기록 누락')
  const {input_tokens:input,cached_input_tokens:cached,output_tokens:output,total_tokens:total}=latest.usage
  if (![input,cached,output,total].every(count) || cached>input || input+output!==total)
    throw Error('누적 토큰 기록 오류')
  return {id,agent_path,time:latest.time,input,cached,output,total}
}

export async function measure(files,weeklyTokens=null) {
  if (!files.length || (weeklyTokens!==null && (!count(weeklyTokens)||weeklyTokens===0))) throw Error(help)
  const byId=new Map(), points=[]
  for (const file of new Set(files)) {
    const s=await readSession(file,points)
    const prior=byId.get(s.id)
    if (!prior || s.time>prior.time || (s.time===prior.time && s.total>prior.total)) byId.set(s.id,s)
  }
  const sessions=Array.from(byId.values(),({time,...record})=>record)
  const task={input:0,cached:0,output:0,total:0}
  for (const s of sessions) for (const k of Object.keys(task)) task[k]+=s[k]
  const dailyTokens=weeklyTokens===null?null:weeklyTokens/7
  const dailyPercent=dailyTokens===null?null:task.total*700/weeklyTokens
  return {sessions,task:{...task,weeklyTokens,dailyTokens,dailyPercent},account:interval(points)}
}

const reasons={insufficient:'주간 표본 부족',reset:'주간 초기화 경계',decrease:'소진율 역행',unchanged:'표시값 동일 · 사용량 0으로 단정할 수 없음'}
function show({sessions,task,account}) {
  const n=v=>v.toLocaleString('ko-KR',{maximumSignificantDigits:8})
  for (const s of sessions) console.log(s.agent_path??s.id,n(s.total),'토큰')
  console.log('작업 합계',n(task.total),'토큰 · 비캐시 입력',n(task.input-task.cached),'· 캐시 입력',n(task.cached),'· 출력',n(task.output))
  console.log(task.dailyPercent===null?'작업 비율 미계산 · --weekly-tokens 로 주간 토큰 예산 지정':
    '작업 비율 · 직접 지정한 하루 예산 '+n(task.dailyTokens)+' 토큰의 '+n(task.dailyPercent)+'%')
  const {first,last,status,dailyPercent}=account
  if (first) console.log('계정 관측 구간',first.timestamp,first.used_percent+'% →',last.timestamp,last.used_percent+'%')
  console.log('계정 소진율 변화 · 다른 작업 포함 가능 · 표시 정밀도 제한')
  console.log(status==='ok'?'주간 한도 1/7 대비 약 '+n(dailyPercent)+'%':'환산 보류 · '+reasons[status])
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try {
    const {values,positionals}=parseArgs({allowPositionals:true,options:{
      'weekly-tokens':{type:'string'},json:{type:'boolean'},help:{type:'boolean'}
    }})
    if (values.help) console.log(help)
    else {
      const raw=values['weekly-tokens']
      const result=await measure(positionals,raw===undefined?null:Number(raw))
      if (values.json) console.log(JSON.stringify(result))
      else show(result)
    }
  } catch (e) {
    console.error(e.code?'입력 파일 또는 옵션 오류 · '+help:e.message)
    process.exitCode=1
  }
}
