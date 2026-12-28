// 휘는 다리: 홀로 · 등에 진 사람 · 함께 든 들보
import { world, man, go, grip, rest, carry, pose } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { more as M } from '../../engine/test/tools.js';
const mk=(th)=>({...M,kinds:{...M.kinds, 다리:{mat:'나무',parts:[{block:[0,th,0],h:[.4,th,1.5]}]}, 추:{mat:'돌',parts:[{block:[0,.1,0],h:[.1,.1,.1]}]}}});
const G=ground((x,z)=>Math.abs(z)<1.2?-150:0);
const run=(th,how)=>{
 const P=[man(1,[0,0,-3])],pl={},F=[{kind:'다리',at:{p:[0,0,0]}}];
 const over=go([0,2*th,-1.45],[0,2*th,1.45],[0,0,3]);
 if(how==='홀로')pl[1]=[[over,rest(900)]];
 if(how==='아이'){P[0]=man(1,[0,0,-3],{tall:1.1,kg:18,strong:3,age:6});pl[1]=[[over,rest(900)]];}
 if(how==='등'){P.push(man(2,[0,0,-3.6],{tall:1.6,kg:50}));pl[1]=[[carry({face:2,p:[0,0,-3.6]}),over,rest(900)]];pl[2]=[[rest(999)]];P[0].strong=30;P[0]=man(1,[0,0,-3],{strong:40,kg:63});}
 if(how==='짐'){P[0]=man(1,[0,0,-3],{strong:40});F.push({kind:'추',at:{p:[.3,0,-3]}});pl[1]=[[grip([.3,0,-3],'추'),over,rest(900)]];}
 if(how==='둘이뒤따라'){P.push(man(2,[0,0,-4]));pl[1]=[[over,rest(900)]];pl[2]=[[over,rest(900)]];}
 const w=world(P,F,pl,{ground:G,more:mk(th)});let low=0;for(let s=0;s<60;s++){w.run(1);low=Math.min(low,w.at(1)[1]);}
 const b=w.own.bodies.read.of(w.k(1));
 return [w.T.all().filter(o=>o.kind==='다리').length>1?'부러짐':'성함','가장 낮은 y',low.toFixed(2),'끝 z',w.at(1)[2].toFixed(1),'상처',JSON.stringify(b.wounds),w.show('추')[0]?.[1]?JSON.stringify(w.show('추')[0][1]):'', how==='등'?JSON.stringify(w.T.of(w.k(2)).at).slice(0,60):''].join(' ');};
for(const how of ['홀로','아이','등','짐','둘이뒤따라'])for(const th of [.005,.008,.011,.014,.02])try{console.log(how,'두께cm',(th*200).toFixed(1),run(th,how));}catch(e){console.log(how,th,'!!',e.stack.split('\n').slice(0,4).join('|'));}
