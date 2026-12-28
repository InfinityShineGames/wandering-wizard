// 「덮고 눕기」 판에서 몸이 살아 있나. 배고픔이 주는 줄이 왜 나오나
import { make } from '../../tools/raise.mjs';
import { world, man, rest } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook');
for(const [n,wet] of [['침대',1],['침대',0],['돌',0],['옷',0]]){const w=world([man(1,[0,0,0],{dir:[1,0],body:{hunger:50,thirst:50,tired:50,sleepy:60,cold:40}})],[{kind:n,at:{p:[0,1.71,0]}}],{1:[[{act:{do:'pose',pose:'lie'}},rest(1e7)]]},{look:1,ground:ground(),think:()=>0,more:wild(null,{kinds:K.kinds,truth:B.kinds,top:{first:[{s:wet?{wet}:{}}],start:3600,start0:1}})});
for(const t of[600,3600,10200]){w.run(t);const b=w.bench.own.bodies?.read.of(w.k(1));const s=w.bench.sense.near(w.k(1)).self;console.log(n,wet?'젖음':'',t,'살아',b?.alive,'잠',s.asleep,'허기',s.g?.hunger,'상처',JSON.stringify(s.wounds),'앓음',s.sick)}}
