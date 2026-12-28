// 몇 번 맞았나: 몸이 느낀 「맞음」의 수
import { world, man, grip, rest, force } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
for(const tool of [null,'망치'])for(const [s,t] of [[10,1],[2,5],[1,10]]){const w=world([man(1,[0,0,0]),man(2,[0,0,.6],{dir:[0,-1]})],tool?[{kind:tool,at:{p:[.3,0,.1]}}]:[],{1:[[...(tool?[grip([.3,0,.1],tool)]:[]),...Array.from({length:t},()=>force({face:2,p:[0,0,.6]},[0,0,1],.5,s,tool?{with:0}:{})),rest(99)]]},{more});
 w.run(20);const b=w.own.bodies.read.of(w.k(2));console.log(tool??'맨손',s+'초 x'+t,'맞은 느낌',(w.log[2]??[]).flatMap(v=>v.felt??[]).filter(f=>f.what==='hit').length,'상처',JSON.stringify(b.wounds),b.alive?'':'숨짐','한 것',JSON.stringify(w.did(1).map(d=>[d.do,d.sec,d.no??0])));}
