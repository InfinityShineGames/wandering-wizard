import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {measure} from './ww-usage.mjs'

function data(t) {
  const dir = mkdtempSync(join(tmpdir(),'ww-test-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  let n=0
  return (id,...events)=>{
    const file=join(dir,String(n++))
    writeFileSync(file,[{type:'session_meta',payload:{id,agent_path:'/root/'+id}},...events]
      .map(e=>JSON.stringify(e)).join('\n'))
    return file
  }
}
function event(second, tokens, percent, reset=1900000000, slot='primary') {
  const timestamp=new Date(second*1000).toISOString()
  const total_token_usage={input_tokens:tokens-2,cached_input_tokens:1,output_tokens:2,total_tokens:tokens}
  return {type:'event_msg',timestamp,payload:{type:'token_count',info:{total_token_usage},
    rate_limits:{limit_id:'codex',[slot]:{window_minutes:10080,used_percent:percent,resets_at:reset}}}}
}
test('latest cumulative per ID, shared account by time, user budget only',async t=>{
  const file=data(t), a=file('a',event(0,4,10),event(4,10,12)), b=file('b',event(3,10,11))
  const result=await measure([b,a,a,file('a',event(2,8,10))],700)
  assert.equal(result.sessions.length,2)
  assert.deepEqual(result.task,{input:16,cached:2,output:4,total:20,weeklyTokens:700,dailyTokens:100,dailyPercent:20})
  assert.equal(result.account.dailyPercent,14)
  assert.equal((await measure([a])).task.dailyPercent,null)
})
test('unusable limits never imply zero usage',async t=>{
  const file=data(t)
  for (const events of [[event(0,4,11)],[event(0,4,11),event(1,6,11)],
    [event(0,4,10),event(1,6,12,2000000000)],[event(0,4,10),event(1,6,9)],
    [event(0,4,null),event(1,6,null)]]) {
    assert.equal((await measure([file('a',...events)])).account.dailyPercent,null)
  }
})
test('weekly secondary and unrelated rate limits',async t=>{
  const file=data(t),other=event(1,5,93)
  other.payload.rate_limits.limit_id='other'
  const a=file('a',event(0,4,5),event(2,6,5.5,1900000000,'secondary'),other)
  assert.equal((await measure([a])).account.dailyPercent,3.5)
})
test('invalid inputs fail without emitting raw log contents',async t=>{
  const file=data(t), a=file('a')
  await assert.rejects(measure([a]))
  await assert.rejects(measure([file(null,event(1,10,12))]))
  await assert.rejects(measure([file('b',event(1,10,12))],0))
  writeFileSync(a,'sensitive input')
  const result=spawnSync(process.execPath,['tools/ww-usage.mjs',a],{encoding:'utf8'})
  assert.equal(result.status,1)
  assert.doesNotMatch(result.stdout+result.stderr,/sensitive input/)
})
test('one second reset clock jitter stays in the same period',async t=>{
  const file=data(t)
  const a=file('a',event(0,4,12),event(1,8,13,1900000001))
  assert.equal((await measure([a])).account.dailyPercent,7)
})
