// 양동이가 왜 안 쥐어지나, 물이 왜 안 떠지나, 「덮고 눕기」는 정말 덮나
import { world, man, rest } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
import { boxOf, bounds } from '../../engine/0-kernel/shape.js';
const { known: K, truth: B } = load('brook');
const mk=(F,acts,sky=null,h=11,body={},S)=>world([man(1,[0,0,0],{dir:[1,0],body:{gut:0,...body}})],F,{1:[[...acts,rest(1e7)]]},{ground:ground(),more:wild(sky,{kinds:K.kinds,truth:B.kinds,top:{start:h*3600,...(S?{first:S}:{})}})});
const h=n=>bounds(K.kinds[n].parts.map(boxOf));
console.log('양동이 상자',JSON.stringify(h('양동이')));
for(const y of[.05,.5,.95,1])for(const dx of[0,.12]){const H=h('양동이').hi[1];const w=mk([{kind:'양동이',at:{p:[.5,0,0]}}],[{act:{do:'join',how:'grip',what:{p:[.5+dx,H*y,0],like:'양동이'},n:1},for:30}]);w.run(60);console.log('쥐기 높이몫',y,'옆',dx,'→',w.bench.sense.near(w.k(1)).self.hands.length)}
{const w=mk([{kind:'개울물',n:2,at:{p:[.5,0,0]}},{kind:'양동이',at:{p:[-.5,0,0]}}],[]);w.run(60);const T=w.bench.own.things.read;console.log('땅에 놓은 물 1분 뒤',T.all().filter(o=>o.kind!=='사람').map(o=>[o.kind,o.n]))}
// 덮고 눕기: 처음 1분 동안 물건 높이
for(const n of['옷','돌','나뭇가지']){const w=mk([{kind:n,at:{p:[0,1.71,0]}}],[{act:{do:'pose',pose:'lie'}}],null,1);const T=w.bench.own.things.read;const L=[];for(let i=0;i<4;i++){L.push(T.all().filter(o=>o.kind===n).map(o=>JSON.stringify(o.at)).join());w.run(20)}const s=w.bench.sense.near(w.k(1)).self;console.log(n,'덮고 눕기',L.join(' / '),'상처',JSON.stringify(s.wounds))}
