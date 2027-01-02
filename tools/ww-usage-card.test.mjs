import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync, rmSync, existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {readUsage, discover} from '../observatory/server/usage.mjs'

const today = Date.parse('2027-01-02T04:00:00Z')
function samples(t) {
  const dir = mkdtempSync(join(tmpdir(),'ww-usage-'))
  const file = join(dir,'db')
  const db = new DatabaseSync(file)
  t.after(()=>{db.close(); rmSync(dir,{recursive:true})})
  db.exec('CREATE TABLE samples(timestamp TEXT, agent_path TEXT, input INTEGER, cached INTEGER, output INTEGER, total INTEGER, used_percent REAL, resets_at INTEGER)')
  const insert = db.prepare('INSERT INTO samples VALUES(?,?,?,?,?,?,?,?)')
  return {
    add:(timestamp,pct,reset=1900000000,path='/root',counts=[950,100,50,1000])=>
      insert.run(timestamp,path,...counts,pct,reset),
    read:()=>Object.fromEntries(readUsage(file,today).details.map(d=>[d.id,d.value]))
  }
}
test('only ordinary Codex session requests receive the card',async()=>{
  for(const scope of [{kind:'global'},{kind:'session',provider:'other'},{kind:'session',provider:'codex',instance:{}}])
    assert.deepEqual(await discover(scope),[])
  assert.equal((await discover({kind:'session',provider:'codex'})).length,1)
})
test('KST midnight, token breakdown and account daily reference',t=>{
  const {add,read}=samples(t)
  add('2027-01-01T14:59:59.999999Z',2)
  add('2027-01-01T15:00:00.000000Z',10)
  add('2027-01-02T03:45:00.000000Z',11,1900000001,'/root/helper')
  add('2027-01-02T15:00:00.000000Z',14)
  const result=read()
  assert.deepEqual([result.total,result.main,result.sub,result.input,result.cached,result.output],
    ['2,000','1,000','1,000','1,700','200','100'])
  assert.match(result.budget,/7%/)
  assert.match(result.period,/00:00.*12:45/)
})
test('missing, empty, incomplete and reset data cannot imply zero cost',t=>{
  const file=join(tmpdir(),'ww-absent-'+process.pid)
  assert.equal(readUsage(file,today).status,'error')
  assert.equal(existsSync(file),false)
  const {add,read}=samples(t)
  assert.match(read().state,/없음/)
  add('2027-01-02T01:00:00Z',12,1900000000,'/root',[null,null,null,null])
  assert.match(read().budget,/부족/)
  assert.equal(read().total,undefined)
  add('2027-01-02T01:01:00Z',12)
  assert.match(read().budget,/변화 없음/)
  assert.match(read().partial,/1/)
  add('2027-01-02T01:02:00Z',1,1900604800)
  assert.match(read().budget,/초기화/)
})
