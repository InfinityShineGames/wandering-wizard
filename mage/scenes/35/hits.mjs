// 치기: 무엇으로 · 누가 · 얼마나
import { world, man, go, grip, rest, force, drop } from '../../engine/test/kit.js';
import { more as M } from '../../engine/test/tools.js';
const kinds={...M.kinds, 베개:{mat:'천',parts:[{block:[0,.06,0],h:[.2,.06,.15]}],fill:.4}, 큰돌:{mat:'돌',parts:[{block:[0,.08,0],h:[.08,.08,.08]}]}, 항아리:{mat:'돌',holds:5,opens:1,parts:[{block:[0,.12,0],h:[.1,.12,.1],fill:.2}]},
 문:{mat:'나무',parts:[{block:[0,.9,0],h:[.4,.9,.02]}]}, 흙덩이:{mat:'흙',parts:[{block:[0,.05,0],h:[.06,.05,.06]}]}};
const more={...M,kinds};
const adult={},kid={tall:1.1,kg:18,strong:3,age:6},giant={strong:24};
const hit=(tool,who,size,{sec=1,times=1,on,dir=[0,0,1],vic={}}={})=>{
  const A=[...(tool?[grip([.3,0,.1],tool)]:[]),...Array.from({length:times},()=>force(on??{face:2,p:[0,0,.6]},dir,size,sec,tool?{with:0}:{}))];
  const w=world([man(1,[0,0,0],who),man(2,[0,0,.6],{dir:[0,-1],...vic})],[...(tool?[{kind:tool,at:{p:[.3,0,.1]}}]:[])],{1:[[...A,rest(900)]]},{more});
  const L=[];w.run(3+sec*times+3);const b=w.own.bodies.read.of(w.k(2));
  return {상처:Object.fromEntries(Object.entries(b.wounds).map(([k,v])=>[k,+v.toFixed(1)])),앓음:+b.sick.toFixed(0),산:b.alive,든것:w.show(tool??'없')[0]?.[1]?.hand?1:0,did:w.did(1).map(d=>d.no??'').filter(Boolean).slice(0,3).join()};};
for(const tool of [null,'막대','망치','도끼','뭉툭','큰돌','베개','장대','흙덩이'])for(const [n,p] of [['어른',adult],['아이',kid]])for(const size of [.4,1]){
  try{console.log(tool??'맨손',n,size,JSON.stringify(hit(tool,p,size)));}catch(e){console.log(tool,n,size,'!!',e.stack.split('\n').slice(0,3).join('|'));}}
console.log('--- 같은 10초: 1초씩 10번 · 2초씩 5번 · 10초 한 번 · 60초 한 번');
for(const tool of [null,'막대','망치'])for(const [s,t] of [[1,10],[2,5],[10,1],[60,1]])console.log(tool??'맨손',s,'초x',t,JSON.stringify(hit(tool,adult,.5,{sec:s,times:t})));
console.log('--- 약하게 스무 번');for(const z of [.1,.2,.3])console.log(z,JSON.stringify(hit(null,adult,z,{times:20})));
