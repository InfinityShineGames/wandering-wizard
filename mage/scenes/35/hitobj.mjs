// 문 · 벽 · 항아리를 친다. 받쳐 놓은 널에 돌을 떨어뜨린다
import { world, man, grip, rest, force } from '../../engine/test/kit.js';
import { more as M } from '../../engine/test/tools.js';
const kinds={...M.kinds, 항아리:{mat:'질',holds:5,opens:1,parts:[{block:[0,.12,0],h:[.1,.12,.1],fill:.2}]}, 문짝:{mat:'나무',parts:[{block:[0,.9,0],h:[.4,.9,.012]}]}, 토벽:{mat:'흙벽',parts:[{block:[0,.9,0],h:[1,.9,.08]}]}, 창:{mat:'나무',parts:[{rod:[[0,0,0],[0,2,0]],r:.02}]}, 베개:{mat:'천',parts:[{block:[0,.06,0],h:[.2,.06,.15]}],fill:.4}};
const mats={...M.mats,질:{dens:1900,hard:5e8,hold:8e6},흙벽:{dens:1600,hard:1.4e6,hold:4e5}};
const more={...M,kinds,mats};
const E=(w)=>w.T.all();
for(const [on,at,ax] of [['항아리',[0,0,.55],[0,.12,.45]],['문짝',[0,0,.6],[0,.9,.588]],['토벽',[0,0,.7],[0,.9,.62]]])
 for(const tool of [null,'막대','망치','도끼','베개'])for(const who of [{},{tall:1.1,kg:18,strong:3,age:6}])for(const size of [1]){
  try{const w=world([man(1,[0,0,0],who)],[{kind:on,at:{p:at}},...(tool?[{kind:tool,at:{p:[.3,0,.1]}}]:[])],{1:[[...(tool?[grip([.3,0,.1],tool)]:[]),...Array.from({length:12},()=>force({p:at,like:on,at:ax},[0,0,1],size,5,tool?{with:0}:{})),rest(999)]]},{more});
  let L=[];for(let s=0;s<70;s++){w.run(1);const o=E(w).filter(o=>o.kind===on);const p=w.T.at(o[0].k,w.own.time.read.now());if(o.length>1||o[0].marks?.broken){L.push('깨짐@'+s);break;}if(L.length<1&&Math.hypot(p.p[0]-at[0],p.p[2]-at[2])>.05)L.push('밀림@'+s);}
  const o=E(w).filter(o=>o.kind===on);const q=w.T.at(o[0].k,w.own.time.read.now());console.log(on,tool??'맨손',who.age?'아이':'어른',L.join()||'그대로','조각',o.length,'자리',q.p.map(v=>v.toFixed(2)).join(),'일',JSON.stringify(o[0].s.work??{}).slice(0,60),'no',[...new Set(w.did(1).map(d=>d.no).filter(Boolean))].join());}catch(e){console.log(on,tool,'!!',e.stack.split('\n').slice(0,3).join('|'));}}
