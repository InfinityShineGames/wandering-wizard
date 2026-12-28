// 불이 났는데 물까지 길이 없거나 그릇이 없다가 생길 때
import {fires,home,man,ground,door,body} from './hut.mjs';
const run=(open,by='그릇')=>{const first=[{kind:'침대',at:{p:[0,0,-5]}},{kind:'통나무',at:{p:[3,0,-5]}},{kind:'통나무',at:{p:[3.3,0,-5]}},{kind:'물통',at:{p:[-3,0,-5]}},{kind:'물',n:78,at:{in:3}},{kind:'양동이',at:{p:by==='그릇'?[-5,0,6]:[-3,0,-4]}},...(by==='그릇'?door(1,0.01):[])];
 const w=home([man(1,[0,0,-3.5],{nature:{부지런:1,겁:0},body:body(),at:{bed:0,dir:[1,0]}})],first,{});
 const L=w.T.all().find(q=>q.kind==='통나무');const t0=w.own.time.read.now();w.own.fire.do.light({k:L.k,t:t0});
 let opened=null,first1=null,thrown=null,out=null;
 for(let i=0;i<9000/20;i++){const t=i*20;if(opened===null&&t>=open&&by==='그릇'){opened=t;for(const q of w.T.all().filter(q=>q.kind==='담'&&Math.abs(q.at.p[0])<1.2))w.own.things.do.move(q.k,1,q.at,{p:[q.at.p[0]*10,0,-7.5]},undefined)}
  w.run(20);if(!thrown&&w.did(1).some(d=>d.how==='lay'&&d.act?.what?.in))thrown=t+20;if(out===null&&!fires(w).some(f=>!f.ember)){out=t+20;break}}
 const m=w.mind(1);console.log(by,'연 때',open,'끼얹은 때',thrown,'꺼진 때',out,'하는 일',m.doing?.what,'aim',JSON.stringify(m.fails.filter(f=>f.do==='aim').map(f=>[f.what,f.t-t0,f.sour])))};
for(const o of [4000])run(o);
