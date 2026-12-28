// 껍질의 열 + 속의 열 = 섞는 셈의 열인가. 땅 넷의 온 종류를 처지와 양을 바꿔. node scenes/64/rind.mjs
const at = new URL('../../engine/', import.meta.url).pathname;const I=(p)=>import(at+p);
const {world,man,rest}=await I('test/kit.js');const {load}=await I('0-land/load.js');const L=load('river');
// 흐르는 것과 물: 솥에 담아 껍질과 섞는 열을 견준다
const K=L.known.kinds, flows=Object.keys(K).filter(k=>K[k].flows);
const r=(v)=>Math.round(v*100)/100;
for(const land of ['river','hill','sky','brook']){const L=load(land);const K=L.known.kinds;let n=0,bad=[];
for(const kind of Object.keys(K)){ if(L.truth.kinds[kind]?.alive) continue;
 for(const s of [{},{wet:.8},{burnt:.3},{rot:.4},{sere:.5},{sere:1},{rot:1}]) for(const q of K[kind].flows?[0.001,1,5]:[1,7]){
 try{const w=world([man(1,[0,0,-4])],[{kind:'통',at:{p:[0,0,0]}},{kind,n:q,at:K[kind].flows?{in:0}:{p:[2,0,0]}}],{1:[[rest(9)]]},{more:{kinds:{...K,통:{mat:'돌',cave:[0.3,0.3,0.3],open:1,parts:[{block:[0,0.02,0],h:[0.3,0.02,0.3]}]}},mats:L.truth.mats,stuff:L.truth.stuff,truth:L.truth.kinds}});
 const o=w.T.all().find(x=>x.kind===kind); if(!o){bad.push(kind+' 없음');continue;}
 for(const z in s) w.own.things.do.turn(o.k,{[z]:s[z]});
 const R=w.bench.from.burn.rind(o.k),a=R.C+R.deep,b=w.T.warmth(o.k);n++; if(!(Math.abs(a-b)<=1e-6*b+1e-9)||!Number.isFinite(R.C)) bad.push([kind,q,JSON.stringify(s),r(a),r(b),'dry',w.T.dry(o.k)].join(' '));
 }catch(e){bad.push(kind+JSON.stringify(s)+q+' '+String(e.message).slice(0,80));}}}
console.log(land,n,'어긋남',bad.length,[...new Set(bad)].slice(0,8));}
