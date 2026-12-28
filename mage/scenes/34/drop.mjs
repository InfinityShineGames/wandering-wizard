// 불붙은 나무를 들고 오는 길에 다른 급한 일이 끼면? 어디에 떨어뜨리나
import {hut,fires,coal,pit,man,body} from './hut.mjs';
const start=36000;
const run=(name,{b={},more=[],ev,x={},sky,deg=0,until2=60000,sec=2400}={})=>{const w=hut({live:0,wood:0,deg,sky,x:{body:body(b),...x},more:[{kind:'화로',at:{p:[2,0,4]}},coal(pit(2,4,0)),{kind:'나뭇가지',at:{p:[-2,0,-5]}},{kind:'나뭇가지',at:{p:[-2,0,-4.4]}},...more]});
 const c=w.T.all().find(q=>q.kind==='나뭇가지'&&w.T.at(q.k,start).p[2]>3);w.own.fire.do.light({k:c.k,t:start,ember:1,W:0});
 w.mind(1).embers={1:{t:14400,until:0},9:{t:14400,until:until2}};
 const H=w.T.all().filter(q=>q.kind==='화로').map(q=>q.k);let lit=null,hold=0,floor={},burnt=0,evd=0,q0=0;const why=[];
 for(let i=0;i<sec/5;i++){w.run(5);const t=(i+1)*5,m=w.mind(1);const h=m.self.hands.some(o=>o.lit);if(h)hold+=5;
  if(h&&ev&&!evd&&++q0>=2){evd=t;ev(w,m)}
  if(why.at(-1)?.[1]!==m.doing?.what)why.push([t,m.doing?.what]);
  for(const f of fires(w).filter(f=>!f.ember)){const q=w.T.all().find(q=>q.k===f.k);if(f.home?.k===H[0])lit??=t;else if(!f.home&&q&&!q.at.hand){const p=w.T.at(f.k,start+t).p.map(v=>+v.toFixed(1)).join();floor[q.kind+' '+p]??=t}}}
 console.log(name,JSON.stringify({lit,hold,evd,floor,why:why.slice(0,12),doing:w.mind(1).doing?.what,alive:w.own.bodies.read.of(w.k(1)).alive}))};
//run('목마름95 물통',{b:{thirst:95},more:[{kind:'물통',at:{p:[-2.5,0,-6]}},{kind:'물',n:78,at:{in:12}}]});
run('허기90 빵이 문간',{b:{hunger:60},more:[{kind:'빵',n:3,at:{p:[-2,0,1]}}],ev:(w,m)=>{w.own.bodies.do.need(w.k(1),{hunger:90})}});
run('든 채 갑자기 목마름 물통',{more:[{kind:'물통',at:{p:[-2.5,0,-1]}},{kind:'물',n:78,at:{in:12}}],ev:(w,m)=>{w.own.bodies.do.need(w.k(1),{thirst:94})}});
run('든 채 졸림 99',{ev:(w,m)=>{w.own.bodies.do.need(w.k(1),{sleepy:90})}});
run('든 채 짚에 불',{more:[{kind:'짚더미',at:{p:[-1.5,0,1]}}],ev:(w)=>{const s=w.T.all().find(q=>q.kind==='짚더미');w.own.fire.do.light({k:s.k,t:w.own.time.read.now()})}});
run('든 채 빗속 옷',{sky:'비',more:[{kind:'옷',at:{p:[-1,0,1]}},{kind:'옷',at:{p:[-1.6,0,1]}}]});
