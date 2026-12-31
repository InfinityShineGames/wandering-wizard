// Run with Node 22 from any directory. Pass the extracted edition root.
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const edition=resolve(process.argv[2]??'.','first-world','shared')
const {simulate}=await import(pathToFileURL(join(edition,'world.mjs')))
const cube=(x,v)=>({p:[x,.5,0],v:[v,0,0],size:[1,1,1],friction:0,bounce:0,density:600})
for(const v of [1,-1]){
  const x=simulate({gravity:9.81,bodies:[cube(0,v),cube(1,0)]},120).frames.at(-1).state[1][0]
  const dx=x-1
  assert.ok(Math.abs(dx-(v===1?.5:0))<1e-6)
  console.log({v,dx})
}
const file=join(edition,'reach.mjs')
if(!existsSync(file))console.log('도달·잡기 입력 미지원')
else{
  const {play}=await import(pathToFileURL(file))
  const actions=[{op:'lift',id:0,u:0},{op:'aim',x:1,y:0},{op:'pull',power:180}]
  for(const config of [{},{respond:false},{grip:60},{friction:.06}]){
    const result=play({config,actions:[...actions,actions[2]]})
    const event=fn=>result.events.find(fn)?.tick??null
    console.log({config,joined:event(f=>f.other!==null),force:event(f=>f.force>0),dropped:event(f=>f.reason==='상대가 놓침'),slip:event(f=>f.slip),position216:result.frames.find(f=>f.tick===216).b})
  }
  const times=[]
  for(let i=0;i<115;i++){
    const start=performance.now()
    play({actions})
    if(i>=15)times.push(performance.now()-start)
  }
  times.sort((a,b)=>a-b)
  console.log({p50:times[49],p95:times[94]})
}
