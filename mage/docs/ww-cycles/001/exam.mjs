// node exam.mjs before candidate    (each root contains first-world)
// Capability judgments for Q2/Q4 are manual reviews in rubric.md and only apply
// to the exact snapshots reviewed. Re-review when the implementation changes.
import {existsSync, readFileSync} from 'node:fs'
import {resolve, basename} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'

const digest=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
const worldHash='e68e131f92e384caf227d81adbfad6d7882fe8557f8778eac7eed6c4d91dd689'
const reachHash='e937a24b4fa317ce70c454c4badf2cb1d3823ca0ae32e0d81c07b1a4d9b4256f'
const close=(a,b)=>Math.abs(a-b)<=.002+1e-12
const point=(p,x)=>p!=null && close(p[0],x) && close(p[1],0)
const still=(s,d)=>point(s.a,-.5)&&point(s.b,d-.5)&&point(s.hand,.3)
const lift=id=>({op:'lift',id,u:0}), aim={op:'aim',x:1}
const cast={op:'throw',power:20}, pull={op:'pull'}
const log=(label,x)=>console.log(label,JSON.stringify(x))
const score=ok=>ok?'통과':'실패'

async function check(dir){
  const root=basename(resolve(dir))==='first-world'?resolve(dir):resolve(dir,'first-world')
  const world=resolve(root,'shared/world.mjs'),reach=resolve(root,'shared/reach.mjs')
  const hash=existsSync(reach)?digest(reach):null
  console.log('\n판본',dir)
  log('SHA256',{world:digest(world),reach:hash})
  if(digest(world)!==worldHash||hash&&hash!==reachHash){
    console.log('미확인 · 수동 검토한 판본과 다름. 채점 중지')
    process.exitCode=1
    return
  }
  const engine=await import(pathToFileURL(world))
  log('공통 물리 모듈',Object.keys(engine))
  if(!hash){
    console.log('1·2·3·4 지원불가 · 상자 운동만 가능. 손, 잡기, 도구 조작 없음')
    console.log('신규 0/2 통과 (지원불가 2, 미확인 0) · 공개 중복 0/2 통과 (지원불가 2)')
    return
  }
  const {play}=await import(pathToFileURL(reach))
  const run=(distance,length,actions)=>play({
    config:{distance,length,offset:0,grip:220,friction:.72,respond:true},actions
  }).final
  const bare=run(2.1,.5,[aim])
  log('1 맨손',bare)
  let q1=still(bare,2.1)&&close(bare.gap,.55)&&bare.other===null
  for(const [length,x,gap,other] of [[.5,.8,.05,null],[.85,1.15,-.3,0]]){
    const s=run(2.1,length,[lift(0),aim])
    log('1 길이 '+length,s)
    q1&&=still(s,2.1)&&s.held===0&&point(s.bars[0].slice(2),x)&&close(s.gap,gap)&&s.other===other&&
      (other===null?s.end===null:point(s.end,x))
  }
  console.log('1 공개 중복 진단',score(q1))
  console.log('2 신규 지원불가 · 단일 선분만 존재. 굽은 끝과 물건 간 걸림을 표현할 수 없음')
  log('2 보조 물건 목록',play({config:{distance:4,length:.85}}).items)
  const prep=[lift(0),aim,cast,lift(1),aim]
  const xCenter=s=>(s.bars[0][0]+s.bars[0][2])/2
  const ready=run(4,.85,prep),wait=run(4,.85,[...prep,{op:'wait'}]),draw=run(4,.85,[...prep,pull])
  log('2 보조 직선 널빤지와 가지', {ready,wait,draw,deltaX:xCenter(draw)-xCenter(wait)})
  let q3=true
  for(const [u,x0,x1,gap,other] of [[0,.3,1.4,-.3,1],[.5,-.25,.85,.25,null]]){
    const s=run(2.35,1.8,[lift(1),{op:'slide',u},aim])
    log('3 잡는 좌표 '+u,s)
    q3&&=still(s,2.35)&&s.held===1&&s.gripAt===u&&point(s.bars[1],x0)&&point(s.bars[1].slice(2),x1)&&
      close(s.gap,gap)&&s.other===other&&(other===null?s.end===null:
        s.end&&s.end[0]>=1.098&&s.end[0]<=1.402&&close(s.end[1],0))
  }
  console.log('3 공개 중복 진단',score(q3))
  console.log('4 신규 지원불가 · 줄, 한쪽을 쥔 투척, 상대 초기 이동, 떨어진 물체 잡기가 없음')
  const actions=[lift(0),aim,cast,{op:'other'},pull]
  for(let count=2;count<=actions.length;count++){
    const s=run(3.55,1.8,actions.slice(0,count))
    const tipGap=Math.hypot(s.bars[0][2]-s.b[0],s.bars[0][3]-s.b[1])-.75
    log('4 보조 직선 막대 '+actions[count-1].op,{tipGap:+tipGap.toFixed(3),s})
  }
  console.log('신규 0/2 통과 (지원불가 2, 미확인 0) · 공개 중복 '+(+q1 + +q3)+'/2 통과')
}
if(process.argv.length<3)throw Error('node exam.mjs before candidate')
for(const dir of process.argv.slice(2))await check(dir)
