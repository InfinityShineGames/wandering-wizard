import {homedir} from 'node:os'
import {join} from 'node:path'

const database = join(homedir(),'.local/state/ww-usage/usage.sqlite3')
const kst = 9 * 3600000
const localDate = utc => new Date(Date.parse(utc)+kst).toISOString().slice(2,10).replaceAll("-",".")
const number = n => n.toLocaleString('ko-KR')
const detail = (id,label,value) => ({id,label,value})
const report = details => ({status:'available', windows:[], details})

// Paseo's usage discovery does not supply the agent id. Only publish a repository total.
export async function discover(scope) {
  if (scope.kind!=='session' || scope.provider!=='codex' || scope.instance) return []
  return [{key:'ww',provider:'codex',harness:'codex',input:{}}]
}

// Standard USD per million tokens, 2027-01-02. Each sample represents a request.
// https://developers.openai.com/api/docs/models/gpt-6.3-astra
const pricing = new Map([
  ['gpt-6.3-astra', {
    threshold:272000,
    standard:{input:8,cached:0.40,output:40},
    long:{input:16,cached:0.80,output:60}
  }]
])
const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
const money = units => units>0 && units<100000 ? '<$0.01' : usd.format(units/1e7)
const labels={main:'메인',sub:'하위',input:'새 입력',cached:'캐시 입력',output:'출력'}

function summarize(rows) {
  const parts=Object.fromEntries(Object.keys(labels).map(id=>[id,{tokens:0,priced:0,units:0}]))
  let first,last,missing=0,unpriced=0,priced=0
  for (const row of rows) {
    first??=row.timestamp
    last=row.timestamp
    const {input,cached,output,total}=row
    if (![input,cached,output,total].every(n=>Number.isSafeInteger(n)&&n>=0)
        || cached>input || total!==input+output) {
      missing++
      continue
    }
    const agent=parts[row.agent_path==='/root'?'main':'sub']
    agent.tokens+=total
    const price=pricing.get(row.model)
    const rates=price && (input>price.threshold ? price.long : price.standard)
    if (rates) priced++
    else unpriced++
    for (const [key,tokens] of [['input',input-cached],['cached',cached],['output',output]]) {
      const part=parts[key]
      part.tokens+=tokens
      if (!rates) continue
      // Accumulate tenths of a microdollar before rounding for display.
      const units=tokens*Math.round(rates[key]*10)
      part.priced+=tokens
      agent.priced+=tokens
      part.units+=units
      agent.units+=units
    }
  }
  if (!first) return report([detail('state','누적 기록','표본 없음')])
  const partial=missing+unpriced>0
  const details=[
    detail('cost',partial?'부분 추정 · 청구 아님':'추정액 · 청구 아님',
      priced ? money(parts.main.units+parts.sub.units) : '환산 불가'),
    detail('period','기록 기간 · KST',localDate(first)+'–'+localDate(last))
  ]
  if (unpriced) details.push(detail('unpriced','단가 미확인',number(unpriced)+'건'))
  if (missing) details.push(detail('partial','토큰 미확인',number(missing)+'건'))
  if (priced+unpriced) {
    details.push(detail('total','누적 토큰',number(parts.main.tokens+parts.sub.tokens)))
    for (const [id,label] of Object.entries(labels)) {
      const {tokens,priced,units}=parts[id]
      const amount=tokens===priced ? money(units) : priced ? money(units)+'+' : '미확인'
      details.push(detail(id,label,number(tokens)+' · '+amount))
    }
  }
  return report(details)
}

export function readUsage(file=database) {
  let db
  try {
    // Resolve lazily so an older runtime cannot break the observatory's other features.
    const {DatabaseSync}=process.getBuiltinModule('node:sqlite')
    db=new DatabaseSync(file,{readOnly:true})
    return summarize(db.prepare(`SELECT timestamp,agent_path,model,input,cached,output,total
      FROM samples ORDER BY timestamp`).iterate())
  } catch {
    return {status:'error',error:'WW 기록을 읽을 수 없어요.'}
  } finally {
    db?.close()
  }
}
