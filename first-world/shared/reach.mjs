// Horizontal section through the hands. Coordinates in metres, time in seconds.
// A grip is a material point on a segment, independent of the displayed name.
import {HZ,mass} from './world.mjs'
export const duration=HZ*0.6
const dt=1/HZ
const plus=([x,y],[u,v])=>[x+u,y+v]
const sub=([x,y],[u,v])=>[x-u,y-v]
const mul=([x,y],s)=>[s*x,s*y]
const dot=([x,y],[u,v])=>x*u+y*v
const norm=v=>Math.hypot(...v)
const distance=(a,b)=>norm(sub(a,b))
const unit=v=>mul(v,1/(norm(v)||1))
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
const axis=angle=>[Math.cos(angle),Math.sin(angle)]
const mix=(a,b,t)=>plus(a,mul(sub(b,a),t))
export const point=(o,u)=>plus(o.p,mul(axis(o.angle),o.length*u))
export function closest(o,p) {
  const u=clamp(dot(sub(p,o.p),axis(o.angle))/o.length,0,1)
  return {u,at:point(o,u),gap:distance(point(o,u),p)}
}

function rod(name,p,length,width,density){
  return {name,p,length,kg:mass({size:[length,width,width],density}),angle:Math.PI,v:[0,0]}
}
const person=(p,kg,reach)=>({p,kg,reach,v:[0,0]})
export function start({length=1.8,distance=2.9,grip=220,friction=.72,respond=true,offset=0}={}){
  const a=person([-.5,0],72,.8),b=person([distance-.5,offset],65,.75)
  return {a,b,grip,friction,respond,tick:0,hold:null,other:null,
    items:[rod('나뭇가지',[-.92,.32],length,.055,600),rod('널빤지',[-.9,-.42],1.1,.12,600),
      rod('쇠막대',[-.36,-.68],1.8,.06,7800)],
    angle:0,extension:.2,hand:[-.3,0],force:0,load:0,reason:'시작',slip:false}
}

export function lift(s,id,u) {
  const item=s.items[id]
  if(s.hold || s.other)return '이미 잡고 있음'
  const at=point(item,u)
  if(distance(s.a.p,at)>s.a.reach+1e-8)return '팔이 닿지 않음'
  const weight=item.kg*9.81
  if(weight>250 || weight*Math.abs(.5-u)*item.length>65)return '들 힘 부족'
  s.hold={id,u}
  s.hand=at
  s.extension=distance(s.a.p,at)
  s.angle=item.angle
  return '잡음'
}

export function reach(s) {
  if(!s.hold)return {gap:distance(s.hand,s.b.p),at:s.hand,u:0}
  return closest(s.items[s.hold.id],s.b.p)
}
// One command advances a fixed interval. Nothing moves while deciding.
// The passive hand can close within reach. It never selects a rescue strategy.
function connect(s,manual=false) {
  if(!manual&&!s.respond){s.reason='상대 손 열림';return}
  if(s.other)return
  const q=reach(s)
  if(q.gap>s.b.reach+1e-8){s.reason='상대 손까지 닿지 않음';return}
  s.other={id:s.hold?.id??-1,u:q.u}
  s.reason='상대가 잡음'
}
function anchor(s) {
  if(!s.other)return null
  return s.other.id<0?s.hand:point(s.items[s.other.id],s.other.u)
}
function release(s,velocity) {
  if(s.hold){
    const o=s.items[s.hold.id]
    if(!s.other)o.v=velocity
    else s.other.offset=sub(o.p,s.b.p)
    s.hold=null
  }else if(s.other?.id===-1)s.other=null
}
function slide(s,u) {
  if(!s.hold||s.other)return '혼자 잡은 상태에서 조절 가능'
  const {id}=s.hold,o=s.items[id]
  if(o.kg*9.81*Math.abs(.5-u)*o.length>65)return '들 힘 부족'
  s.hold.u=u
  return '잡는 지점 조절'
}
function move(body,f,drag){
  body.v=mul(plus(body.v,mul(f,dt/body.kg)),Math.exp(-drag*dt))
  body.p=plus(body.p,mul(body.v,dt))
}
function shore(p){return p[0]<0}
function traction(s){
  return s.a.kg*9.81*(shore(s.a.p)?s.friction:.025)
}
// Arms support a tensile load only beyond their reach. Ground traction limits
// the reaction; if insufficient, the active body slides as well.
function integrate(s,wanted,power){
  const a=s.a,b=s.b,origin=a.p
  const max=traction(s)
  let reaction=[0,0]
  s.load=0;s.force=0
  if(s.other&&!s.other.offset){
    const link=sub(b.p,anchor(s)),n=unit(link)
    const stretch=norm(link)-b.reach
    if(stretch>=-1e-8){
      const v=dot(sub(b.v,wanted),n)
      s.load=clamp(stretch*10000+v*150,0,power)
      if(s.load>s.grip){
        s.other=null
        s.reason='상대가 놓침'
      }else{
        s.force=s.load
        reaction=mul(n,s.force)
      }
    }
  }
  // Contact can push a body without a closed grip.
  if(!s.other){
    const q=reach(s)
    if(q.gap>1e-7&&q.gap<.19)reaction=mul(unit(sub(q.at,b.p)),Math.min(power,(.19-q.gap)*950))
  }
  const drive=sub(mul(sub(wanted,a.v),a.kg*12),reaction)
  const footing=mul(unit(drive),Math.min(max,norm(drive)))
  s.slip=norm(reaction)>max
  move(a,plus(footing,reaction),shore(a.p)?1:2)
  move(b,mul(reaction,-1),shore(b.p)?7:2)
  // If the requested step would stretch a taut arm, only execute the feasible
  // displacement. The other body still moves solely by its integrated forces.
  if(s.other&&!s.other.offset){
    const delta=sub(b.p,plus(anchor(s),sub(a.p,origin)))
    const excess=norm(delta)-b.reach
    if(excess>0){
      const n=unit(delta)
      a.p=plus(a.p,mul(n,excess))
      a.v=plus(a.v,mul(n,Math.max(0,dot(sub(b.v,a.v),n))))
    }
  }
  if(s.other?.offset)s.items[s.other.id].p=plus(b.p,s.other.offset)
  for(const [i,o] of s.items.entries()){
    if(i===s.hold?.id||i===s.other?.id)continue
    move(o,[0,0],shore(point(o,.5))?4:1.8)
    const q=closest(o,b.p)
    if(q.gap>1e-7&&q.gap<.19){
      const n=unit(sub(b.p,q.at)),v=dot(sub(o.v,b.v),n)
      if(v>0){
        const j=v/(1/o.kg+1/b.kg)
        o.v=sub(o.v,mul(n,j/o.kg)); b.v=plus(b.v,mul(n,j/b.kg))
      }
    }
  }
}
const round=x=>Math.round(x*1000)/1000 + 0
function snapshot(s){
  const q=reach(s)
  return {tick:s.tick,a:s.a.p.map(round),b:s.b.p.map(round),hand:s.hand.map(round),
    end:anchor(s)?.map(round)??null,held:s.hold?.id??null,other:s.other?.id??null,
    bars:s.items.map(o=>[...o.p,...point(o,1)].map(round)),
    gap:round(q.gap-s.b.reach),load:round(s.load),force:round(s.force),slip:s.slip,
    reason:s.reason,gripAt:s.hold?.u??null,brace:round(traction(s)),angle:round(s.angle)}
}
function advance(s,cmd,capture){
  const {op,x=0,y=0,u=0,id=0,power=180}=cmd
  const dir=unit([x,y])
  const linked=!!s.other&&!s.other.offset
  let walk=[0,0],turn=s.angle,length=s.extension
  s.reason='대기'
  switch(op){
    case 'lift': s.reason=lift(s,id,u);turn=s.angle;length=s.extension;break
    case 'slide': s.reason=slide(s,u);break
    case 'aim':
      if(linked){s.reason='함께 잡고 있음 · 이동하거나 손을 펴기';break}
      turn=Math.atan2(y,x);length=norm([x,y])*s.a.reach;s.reason='손 뻗음';break
    case 'walk': walk=mul(dir,1.3*power/180);s.reason='이동';break
    case 'pull': walk=mul(axis(s.angle),-1.55*power/180);length=Math.min(length,.55);s.reason='당김';break
    case 'push': walk=mul(axis(s.angle),.95*power/180);length=s.a.reach;s.reason='밀기';break
    case 'release': release(s,s.a.v);s.reason='손을 폄';break
    case 'throw':
      if(!s.hold||s.other){s.reason='혼자 들었을 때 던질 수 있음';break}
      release(s,plus(s.a.v,mul(axis(s.angle),Math.min(8,power*.13/s.items[s.hold.id].kg))))
      s.reason='던짐';break
    case 'other':
      if(s.other){s.other=null;s.reason='상대가 손을 폄'}
      else connect(s,true)
      break
  }
  const from=sub(s.hand,s.a.p),initial=s.angle
  const diff=Math.atan2(Math.sin(turn-initial),Math.cos(turn-initial))
  const goal=mul(axis(turn),clamp(length,0,s.a.reach))
  for(let k=1;k<=duration;k++){
    const t=Math.min(1,k/(duration*.65)),grip=mix(from,goal,t)
    s.angle=initial+diff*t
    s.hand=plus(s.a.p,grip)
    s.extension=norm(grip)
    const item=s.hold?s.items[s.hold.id]:null
    if(item){
      item.angle=s.angle
      item.p=sub(s.hand,mul(axis(item.angle),s.hold.u*item.length))
      item.v=[0,0]
    }
    integrate(s,walk,power)
    s.hand=plus(s.a.p,grip)
    if(item)item.p=sub(s.hand,mul(axis(item.angle),s.hold.u*item.length))
    s.tick++
    if(k===duration&&op==='aim'&&!linked)connect(s)
    if(capture)capture(s)
  }
}

export function play({config={},actions=[],sampleTicks=[]},trace=true){
  const samples=[],requested=new Set(sampleTicks)
  const s=start(config),frames=[],events=[]
  const record=()=>frames.push(snapshot(s))
  if(trace)record()
  let prev=frames[0]
  const track=()=>{
    const f=snapshot(s)
    if(f.other!==prev.other || (f.force>0)!==(prev.force>0) || f.slip!==prev.slip || prev.held!==f.held){
      events.push(f)
    }
    if(s.tick%6===0)frames.push(f)
    else if(requested.has(s.tick))samples.push(f)
    prev=f
  }
  for(const cmd of actions)advance(s,cmd,trace?track:null)
  return {samples,hz:HZ,duration,frames,events,final:snapshot(s),items:s.items.map(({name,kg,length})=>({name,kg:round(kg),length}))}
}
