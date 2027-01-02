import {homedir} from 'node:os'
import {join} from 'node:path'

const database = join(homedir(),'.local/state/ww-usage/usage.sqlite3')
const kst = 9 * 3600000
const localTime = utc => new Date(Date.parse(utc)+kst).toISOString().slice(11,16)
const number = n => n.toLocaleString('ko-KR')
const detail = (id,label,value) => ({id,label,value})
const report = details => ({status:'available', windows:[], details})

// Paseo's usage discovery does not supply the agent id. Only publish a repository total.
export async function discover(scope) {
  if (scope.kind!=='session' || scope.provider!=='codex' || scope.instance) return []
  return [{key:'ww',provider:'codex',harness:'codex',input:{}}]
}

function dailyBudget(rows) {
  const points = rows.filter(r=>Number.isFinite(r.used_percent) && r.resets_at>0)
  const first=points[0], last=points.at(-1)
  if (!first || first.timestamp===last.timestamp) return '표본 부족'
  if (points.some(p=>Math.abs(p.resets_at-first.resets_at)>2)) return '주간 초기화'
  if (points.some((p,i)=>i && p.used_percent<points[i-1].used_percent)) return '측정 불확실'
  const delta = last.used_percent-first.used_percent
  return delta>0 ? '약 '+number(delta*7)+'%' : '표시 변화 없음'
}

function summarize(rows) {
  if (!rows.length) return report([detail('state','오늘 기록','표본 없음')])
  const details=[detail('period','기록 구간 · KST',
    localTime(rows[0].timestamp)+'–'+localTime(rows.at(-1).timestamp))]
  const known=rows.filter(r=>r.total!=null)
  if (known.length) {
    const sum=key=>known.reduce((total,row)=>total+row[key],0)
    const main=known.reduce((total,row)=>total+(row.agent_path==='/root'?row.total:0),0)
    const total=sum('total'), cached=sum('cached')
    details.push(
      detail('total','기록 토큰 합계',number(total)),
      detail('main','메인',number(main)),
      detail('sub','하위 에이전트',number(total-main)),
      detail('input','새 입력',number(sum('input')-cached)),
      detail('cached','캐시 입력',number(cached)),
      detail('output','출력',number(sum('output')))
    )
  }
  if (known.length<rows.length) details.push(detail('partial','토큰 미확인',number(rows.length-known.length)+'건'))
  details.push(detail('budget','계정 하루분 대비',dailyBudget(rows)))
  return report(details)
}

export function readUsage(file=database,now=Date.now()) {
  let db
  try {
    // Resolve lazily so an older runtime cannot break the observatory's other features.
    const {DatabaseSync}=process.getBuiltinModule('node:sqlite')
    db=new DatabaseSync(file,{readOnly:true})
    const dayStart = Math.floor((now+kst)/86400000)*86400000-kst
    // The collector stores UTC timestamp strings with six fractional digits.
    const lower=new Date(dayStart).toISOString().slice(0,19)
    const upper=new Date(dayStart+86400000).toISOString().slice(0,19)
    const rows=db.prepare(`SELECT timestamp,agent_path,input,cached,output,total,used_percent,resets_at
      FROM samples WHERE timestamp>=? AND timestamp<? ORDER BY timestamp`).all(lower,upper)
    return summarize(rows)
  } catch {
    return {status:'error',error:'WW 기록을 읽을 수 없어요.'}
  } finally {
    db?.close()
  }
}
