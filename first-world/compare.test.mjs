// Optional external reference. Nothing in the plugin loads the frozen engine.
import test from 'node:test'
import assert from 'node:assert/strict'
import {homedir} from 'node:os'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {simulate} from './shared/world.mjs'

const frozen=join(homedir(),'ww-frozen','01-6ad0f5e9','mage','engine','0-kernel','tumble.js')
test('동결본과 새 엔진에서 1m 정육면체의 1초 자유낙하를 대조한다',
  {skip:existsSync(frozen)?false:'로컬 기준판 01 없음'},async()=>{
  const {solid,flow}=await import(pathToFileURL(frozen).href)
  for (const kg of [600,7800]) {
    const shape={c:[0,0,0],h:[.5,.5,.5],u:[1,0,0],v:[0,1,0],w:[0,0,1]}
    const old=solid({boxes:[shape],kg,p:[0,10.5,0],q:[0,0,0,1]})
    flow({B:[old],y:()=>0,sec:1})
    const b={p:[0,10.5,0],size:[1,1,1],density:kg,v:[0,0,0],bounce:0,friction:0}
    const result=simulate({gravity:9.81,bodies:[b]},120)
    const [,y,,,vy]=result.frames.at(-1).state[0]
    console.log(kg+' kg', {frozenY:old.p[1],newY:y,frozenVy:old.v[1],newVy:vy})
    assert.ok(Math.abs(vy+9.81)<1e-6 && Math.abs(vy-old.v[1])<1e-6)
    assert.ok(Math.abs(y-5.595)<1e-6)
  }
})
