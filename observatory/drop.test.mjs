import assert from 'node:assert/strict'
import {runDrop} from './server/drop.mjs'
for(const kind of ['솥','요강','재 단지','그릇']){
 for(const [cm,stone,expected] of kind==='그릇'?[[300,false,false],[300,true,false]]:[[10,false,false],[200,false,true],[30,true,true]]){
  const r=runDrop({kind,cm,stone})
  assert.equal(r.frames.at(-1).broken,expected)
  assert.equal(r.frames.at(-1).t,4)
  assert.equal(r.frames[0].y,cm/100)
  console.log(kind,cm,stone,r.frames.map(f=>[f.t,f.broken,f.y,f.pieces]))
 }
}
assert.throws(()=>runDrop({kind:'솥',cm:Infinity,stone:true}))
