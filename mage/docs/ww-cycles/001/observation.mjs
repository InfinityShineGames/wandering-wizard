// Pass the root where candidate.tar.gz was unpacked.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

if(!process.argv[2])throw Error('candidate.tar.gz를 푼 폴더를 인수로 지정해 주세요.')
const file=resolve(process.argv[2],'first-world/shared/reach.mjs')
const {play}=await import(pathToFileURL(file))

test('001의 간단 조작과 세부 0도·80cm의 결과를 동일 시각에 대조한다',()=>{
  const steps=[{op:'lift',id:0,u:0},{op:'aim',x:1,y:0},{op:'pull',power:180}]
  const direct=play({actions:steps})
  const precise=play({actions:[steps[0],{op:'aim',x:Math.cos(0),y:Math.sin(0)},steps[2]]})
  assert.deepEqual(precise,direct)
  const ticks=direct.events.map(e=>e.tick)
  assert.deepEqual(ticks,[1,144,181])
  const alt=play({actions:steps,config:{respond:false},sampleTicks:ticks})
  assert.equal(direct.events[2].force,180)
  assert.equal(alt.samples.find(f=>f.tick===181).force,0)
  assert.equal(direct.final.b[0],2.297)
  assert.equal(alt.final.b[0],2.4)
})
