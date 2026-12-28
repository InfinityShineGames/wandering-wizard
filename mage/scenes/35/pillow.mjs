// 짝: 같은 베개를 던지기와 휘두르기로. 네 땅의 재질 수를 그대로 쓴다
import { world, man, grip, rest, force } from '../../engine/test/kit.js';
import { more as M } from '../../engine/test/tools.js';
import { load } from '../../engine/0-land/load.js';
const T=load('brook').truth.mats;const kinds={...M.kinds, 짚단:{mat:'마른풀',parts:[{block:[0,.1,0],h:[.2,.1,.2]}],fill:.4}, 돌베개:{mat:'돌',parts:[{block:[0,.03,0],h:[.1,.03,.05]}]}};
const more={...M,kinds,mats:{...M.mats,마른풀:T.마른풀,돌:T.돌}};
for(const tool of ['짚단','돌베개'])for(const how of ['휘두름','던짐']){const w=world([man(1,[0,0,0]),man(2,[0,0,how==='던짐'?1.2:.6],{dir:[0,-1]})],[{kind:tool,at:{p:[.3,0,.1]}}],{1:[[grip([.3,0,.1],tool),how==='던짐'?force({hand:0},[0,.05,1],1,1,{let:1}):force({face:2,p:[0,0,.6]},[0,0,1],1,1,{with:0}),rest(99)]]},{more});
 const k=w.T.all().find(o=>o.kind===tool).k;w.run(8);console.log(tool,w.T.kg(k).toFixed(1)+'kg',how,JSON.stringify(w.own.bodies.read.of(w.k(2)).wounds),'느낌',JSON.stringify((w.log[2]??[]).flatMap(v=>v.felt??[]).filter(f=>f.what==='hit')));}
