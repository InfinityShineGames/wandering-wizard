// 길이 막혔다 트일 때: 얼마 뒤에 다시 해 보나. 문(벽)을 open 초 뒤에 치운다
import {hut,fires,home,man,ground,door,body} from './hut.mjs';
const run=(open,thirst=70,win=0)=>{const first=[{kind:'침대',at:{p:[0,0,-5]}},...door(0,0.01)];
 const w=home([man(1,[0,0,-4],{nature:{부지런:1,겁:0.5},body:body({thirst}),at:{bed:0,dir:[0,1]}})],first,{ground:ground((x,z)=>(z>5&&z<7?-60:0),(x,z)=>(z>5&&z<7?45:0))});
 let opened=null,drank=null,saw=null;const t0=w.own.time.read.now();
 for(let i=0;i<21600/20;i++){const t=i*20;
  if(opened===null&&t>=open){opened=t;for(const q of w.T.all().filter(q=>q.kind==='담'&&Math.abs(w.T.at(q.k,t0+t).p[0])<1.2))w.own.things.do.move(q.k,1,q.at,{p:[q.at.p[0]*10,0,-7.5]},undefined)}
  w.run(20);
  if(opened!==null&&saw===null){const m=w.mind(1);if(m.on.some((v,i)=>i>0&&v!==1))saw=t+20}
  if(drank===null&&w.did(1).some(d=>d.do==='gulp'&&d.n>0)){drank=t+20;break}}
 const m=w.mind(1);console.log('목마름',thirst,'연 때',open,'트인 것을 본 때',saw,'마신 때',drank,'목',m.self.g.thirst.toFixed(0),'살아',w.own.bodies.read.of(w.k(1)).alive,'way',JSON.stringify(m.fails.filter(f=>f.do==='way'&&f.sour).map(f=>[f.t-t0,f.sour,f.p.map(v=>+v.toFixed(1)).join()]).slice(-8)))};
for(const o of [0,60,600,2000,4000,8000])run(o);
run(4000,90);
