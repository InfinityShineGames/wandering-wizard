import {test} from 'node:test'
import assert from 'node:assert/strict'
import {stageHit} from '../observatory/client/river/stageGeometry.ts'

const log = Object.freeze({id:'wood',kind:'log',x:.5,y:.25})
const leaf = Object.freeze({id:'elm',kind:'leaf',x:.56,y:.28})
for (const width of [280, 480]) {
  const height = Math.round(width/1.1)
  const tap = (x,y,pieces=[]) => stageHit(x*width, y*height, width, height, pieces)
  test(`UI1 · 양안과 물을 구분해 누른 높이를 보존한다 (${width})`, () => {
    assert.deepEqual(tap(.125,.75), [{x:.125,y:.75},null,'bank'])
    assert.deepEqual(tap(.875,.25), [{x:.875,y:.25},null,'bank'])
    for(const x of [.18,.82]) assert.equal(tap(x,.5)[2], 'water')
    for(const x of [.179,.821]) assert.equal(tap(x,.5,[{...log,x:.18,y:.5}])[2],'bank')
  })
  test(`UI1 · 같은 위치의 빈 강과 물체, 가까운 잎을 구분한다 (${width})`, () => {
    const pieces = Object.freeze([leaf,log])
    assert.deepEqual(tap(.5,.25), [{x:.5,y:.25},null,'water'])
    assert.deepEqual(tap(.5,.25,pieces), [{x:.5,y:.25},'wood','water'])
    assert.equal(tap(.56,.28,pieces)[1],'elm')
    assert.equal(tap(.5,.25+18/height,pieces)[1],'wood')
    assert.equal(tap(.5,.8,pieces)[1],null)
  })
}

test('UI1 · RN Web의 클릭과 네이티브 터치가 같은 강둑을 가리킨다', async () => {
  const {stagePress} = await import('../observatory/client/river/stageGeometry.ts')
  const x=280*.07, y=255*.63
  const expected=[{x:.07,y:.63},null,'bank']
  assert.deepEqual(stagePress({offsetX:x,offsetY:y},280,255,[]),expected)
  assert.deepEqual(stagePress({locationX:x,locationY:y},280,255,[]),expected)
  assert.equal(stagePress({},280,255,[]),null)
  assert.equal(stagePress({locationX:-1,locationY:y},280,255,[]),null)
})
