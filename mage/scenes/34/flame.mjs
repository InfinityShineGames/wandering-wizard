// 남의 화로에 불꽃이 활활 탈 때 얻어 오나
import {hut,fires,coal,pit,Q} from './hut.mjs';
const start=36000;
for(const n of [0,1]){const w=hut({live:0,wood:0,more:[{kind:'화로',at:{p:[2,0,4]}},coal(pit(2,4,0)),{kind:'나뭇가지',at:{p:[-2,0,-5]}},{kind:'나뭇가지',at:{p:n?[1.75,0.06,4]:[-3,0,-5],q:Q}}]});
 const L=w.T.all().filter(q=>q.kind==='나뭇가지'&&w.T.at(q.k,start).p[2]>3);for(const q of L)w.own.fire.do.light({k:q.k,t:start,...(q.s.burnt?{ember:1,W:0}:{})});
 w.mind(1).embers={1:{t:14400,until:0},9:{t:14400,until:60000}};let last='',c=0;console.log(n?'불꽃 있는 남의 화로':'숯만 있는 남의 화로');
 for(let i=0;i<720;i++){w.run(10);const m=w.mind(1),s=[m.doing?.what,JSON.stringify(m.aims.find(a=>a.id===m.doing?.id)?.aim??null),w.at(1).map(v=>+v.toFixed(1)).join(),m.self.hands.map(h=>h.like+(h.lit?'(불)':'')).join()].join(' ');if(s!==last&&c++<9){console.log(' ',(i+1)*10,s,JSON.stringify(m.fails.map(f=>[f.do,f.t-start,f.sour])));last=s}}
 const H=w.T.all().find(q=>q.kind==='화로').k;console.log('  끝 제집 불',fires(w).some(f=>f.home?.k===H),'kindle',JSON.stringify(w.mind(1).kindle))}
