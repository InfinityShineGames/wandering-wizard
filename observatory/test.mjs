import assert from 'node:assert/strict'
import { readWorld } from './server/data.ts'
const d=readWorld()
assert.match(d.head,/^[a-f0-9]{7,}$/)
assert(d.days.some(x=>x.at==='fa49c94d' && x.yards.some(y=>y.picks===53 && y.notes[0].startsWith('05:25'))))
assert(d.tests.find(x=>x.file==='break.test.js').names.some(s=>s.includes('질그릇')))
assert(d.changes.length>0 && d.laws.length>0)
console.log(d.head,d.days.length,d.tests.length,d.changes[0],JSON.stringify(d).length)
