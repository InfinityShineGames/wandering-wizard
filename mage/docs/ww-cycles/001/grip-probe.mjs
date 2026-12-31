// Post-evaluation diagnostic. Run with the root of a checkout or unpacked candidate.
// Verify the controls, then report the behavior. A fix must not break this probe.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const file=resolve(process.argv[2]??'.','first-world/shared/reach.mjs')
const {play}=await import(pathToFileURL(file))
const arm=.75 // Slice 001, second actor
const cm=m=>Math.round(100*m)

function probe(distance,op){
  const config={distance,respond:false}
  const actions=[{op:'lift',id:0,u:0},{op:'aim',x:1,y:0},{op}]
  const before=play({config,actions}).final
  assert.equal(before.held,op==='wait'?0:null)
  assert.equal(before.other,null)
  const {a,b,hand,bars}=before
  const [x,y,tipX,tipY]=bars[0]
  assert.ok(x<tipX && tipX<b[0] && y===tipY && y===b[1])
  const physicalGap=cm(b[0]-tipX-arm)
  const after=play({config,actions:[...actions,{op:'other'}]}).final
  return {
    pose:{a,b,hand,bars},
    observation:{distance,op,physicalGapCm:physicalGap,reportedGapCm:cm(before.gap),
      expectedRodInRange:physicalGap<=0,graspedRod:after.other===0}
  }
}

for(const distance of [2.9,3.36]){
  const held=probe(distance,'wait'),free=probe(distance,'release')
  assert.deepEqual(held.pose,free.pose)
  console.log(JSON.stringify([held.observation,free.observation]))
}
