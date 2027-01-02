import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync, rmSync, existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {readUsage, discover} from '../observatory/server/usage.mjs'

const model = 'gpt-6.3-astra'
function samples(t) {
  const dir = mkdtempSync(join(tmpdir(),'ww-usage-'))
  const file = join(dir,'db')
  const db = new DatabaseSync(file)
  t.after(()=>{db.close(); rmSync(dir,{recursive:true})})
  db.exec('CREATE TABLE samples(timestamp TEXT, agent_path TEXT, input INTEGER, cached INTEGER, output INTEGER, total INTEGER, model TEXT)')
  const insert = db.prepare('INSERT INTO samples VALUES(?,?,?,?,?,?,?)')
  return {
    add:(counts,path='/root',name=model,timestamp='2027-01-01T14:59:59Z')=>
      insert.run(timestamp,path,...counts,name),
    read:()=>Object.fromEntries(readUsage(file).details.map(d=>[d.id,d.value]))
  }
}
test('only ordinary Codex session requests receive the card',async()=>{
  for(const scope of [{kind:'global'},{kind:'session',provider:'other'},{kind:'session',provider:'codex',instance:{}}])
    assert.deepEqual(await discover(scope),[])
  assert.equal((await discover({kind:'session',provider:'codex'})).length,1)
})
test('cumulative across KST dates, token types and agent subtotals',t=>{
  const {add,read}=samples(t)
  add([250000,100000,20000,270000])
  add([100000,50000,10000,110000],'/root/a',model,'2027-01-02T15:00:00Z')
  const r=read()
  assert.equal(r.total,'380,000')
  assert.equal(r.cost,'$2.86')
  assert.equal(r.main,'270,000 · $2.04')
  assert.equal(r.sub,'110,000 · $0.82')
  assert.equal(r.input,'200,000 · $1.60')
  assert.equal(r.cached,'150,000 · $0.06')
  assert.equal(r.output,'30,000 · $1.20')
  assert.equal(r.period,'27.01.01–27.01.03')
  assert.equal(r.budget,undefined)
})
test('long context applies to the entire request only above 272000 input tokens',t=>{
  const {add,read}=samples(t)
  add([272000,200000,10000,282000])
  assert.equal(read().cost,'$1.06')
  add([272001,200000,10000,282001])
  const r=read()
  assert.equal(r.cost,'$2.97')
  assert.equal(r.cached,'400,000 · $0.24')
  assert.equal(r.output,'20,000 · $1.00')
})
test('unknown prices preserve counts but cannot imply free usage',t=>{
  const {add,read}=samples(t)
  add([50,20,10,60],'/root/a','other')
  assert.match(read().cost,/불가/)
  assert.equal(read().total,'60')
  add([50,20,10,60])
  const r=read()
  assert.equal(r.cost,'<$0.01')
  assert.match(r.unpriced,/1건/)
  assert.doesNotMatch(r.sub,/\$0.00/)
  assert.equal(r.total,'120')
})
test('missing, empty and incomplete data cannot imply zero cost',t=>{
  const file=join(tmpdir(),'ww-absent-'+process.pid)
  assert.equal(readUsage(file).status,'error')
  assert.equal(existsSync(file),false)
  const {add,read}=samples(t)
  assert.match(read().state,/없음/)
  add([null,null,null,null])
  assert.match(read().partial,/1건/)
  assert.equal(read().total,undefined)
  assert.match(read().cost,/불가/)
})
