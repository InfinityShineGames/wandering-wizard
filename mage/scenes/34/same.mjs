// 남의 불 얻어 오기를 도막내 저장해 이은 것, 번호를 새로 매긴 것이 줄곧 산 것과 같은가
import {hut,fires,coal,pit,yaw,man,body} from './hut.mjs';
import { build } from '../../engine/3-run/build.js';
const start=36000;
const mk=(o={},two=0)=>{const w=hut({live:0,wood:0,more:[{kind:'화로',at:{p:[2,0,4]}},coal(pit(2,4,0)),{kind:'나뭇가지',at:{p:[-2,0,-5]}},{kind:'나뭇가지',at:{p:[-2,0,-4.4]}}],people:two?[man(2,[1,0,-3.5],{nature:{부지런:1,겁:0.5},body:body(),at:{bed:0}})]:[],o});
 const c=w.T.all().find(q=>q.kind==='나뭇가지'&&w.T.at(q.k,start).p[2]>3);w.own.fire.do.light({k:c.k,t:start,ember:1,W:0});
 for(const p of two?[1,2]:[1])w.mind(p).embers={1:{t:14400,until:0},9:{t:14400,until:60000}};return w};
const pic=(w)=>JSON.stringify([w.at(1),w.mind(1).doing?.what,w.mind(1).embers,w.mind(1).fails.map(f=>[f.do,f.t,f.sour,f.p]),w.T.all().map(q=>[q.kind,w.T.at(q.k,w.own.time.read.now())?.p?.map(v=>+v.toFixed(4)),q.s.burnt]).sort((a,b)=>JSON.stringify(a)<JSON.stringify(b)?-1:1)]);
for(const two of [0,1]){
 const a=mk({},two);const A=[];for(let i=0;i<24;i++){a.run(50);A.push(pic(a))}
 for(const salt of [7,123]){const b=mk({salt},two);let d=null;for(let i=0;i<24;i++){b.run(50);if(d===null&&pic(b)!==A[i])d=(i+1)*50}console.log('사람',two+1,'번호',salt,d===null?'같음':'갈라짐 '+d)}
 // 저장: 도막마다 마음을 글로 바꿨다 되돌린다
 const c=mk({},two);let d=null;for(let i=0;i<24;i++){c.run(50);if(d===null&&pic(c)!==A[i])d=(i+1)*50;for(const [k,h] of c.bench.minds)h.load(JSON.parse(JSON.stringify(h.save())));}
 console.log('사람',two+1,'마음을 글로 되읽음',d===null?'같음':'갈라짐 '+d);
}
