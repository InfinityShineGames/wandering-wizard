import { world, man, rest } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook');
const go=(name,acts,F)=>{const w=world([man(1,[0,0,0],{dir:[1,0],body:{gut:0,thirst:50}})],F,{1:[[...acts,rest(1e7)]]},{ground:ground(),more:wild(null,{kinds:K.kinds,truth:B.kinds,top:{start:11*3600}})});w.run(90);const T=w.bench.own.things.read,k=T.all().find(o=>o.kind==='양동이')?.k;console.log(name,'그릇 속',k?JSON.stringify(T.in(k).map(o=>[o.kind,o.n])):'-','손',JSON.stringify(w.bench.sense.near(w.k(1)).self.hands).slice(0,120),'목마름',w.bench.sense.near(w.k(1)).self.g?.thirst)};
const W=n=>({kind:'개울물',n,at:{p:[.5,0,0]}}),P=(x)=>({kind:'양동이',at:{p:[x,0,0]}}),aW={p:[.5,.02,0],like:'개울물'},aB={p:[-.5,.02,0],like:'양동이'};
for(const n of[2,300])for(const y of[.02,.17,.3])go(`물${n} 바닥 양동이에 담기 y${y}`,[{act:{do:'join',how:'lay',what:aW,to:{in:{p:[-.5,y,0],like:'양동이'}}},for:60}],[W(n),P(-.5)]);
for(const n of[2,300])go(`물${n} 양동이를 쥐고 뜨기`,[{act:{do:'join',how:'grip',what:aB,n:1},for:20},{act:{do:'join',how:'lay',what:aW,to:{in:{hand:0,like:'양동이'}}},for:60}],[W(n),P(-.5)]);
