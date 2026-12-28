// 전에 불을 얻으려고 대 놓았던 데(m.kindle)를 끝까지 외운다. 그 뒤 그 자리에서 타는 남의 땔감을 제 것으로 아나
import {hut,fires,coal,pit,man,body,Q} from './hut.mjs';
const start=36000;
for(const [name,kindle] of [['처음',null],['전에 얻어 온 사람',1]]){
 const w=hut({live:0,wood:0,more:[{kind:'화로',at:{p:[2,0,4]}},coal(pit(2,4,0)),{kind:'나뭇가지',at:{p:[-2,0,-5]}},{kind:'나뭇가지',at:{p:[1.75,0.06,4],q:Q}}]});
 const own=w.T.all().filter(q=>q.kind==='나뭇가지'&&w.T.at(q.k,start).p[2]>3&&!q.s.burnt)[0];
 w.own.fire.do.light({k:own.k,t:start});
 w.mind(1).embers={1:{t:14400,until:0},9:{t:14400,until:60000}};
 if(kindle)w.mind(1).kindle=[1.75,0.06,4];
 let took=null,lit=null;const H=w.T.all().filter(q=>q.kind==='화로').map(q=>q.k);
 for(let i=0;i<240;i++){w.run(5);const q=w.T.all().find(q=>q.k===own.k);if(q?.at.hand)took??=(i+1)*5;if(fires(w).some(f=>!f.ember&&f.home?.k===H[0]))lit??=(i+1)*5}
 console.log(name,'남의 타는 땔감을 집은 때',took,'제집 불',lit,'남의 화로에 남은 불꽃',fires(w).filter(f=>!f.ember&&f.home?.k===H[1]).length,'kindle',JSON.stringify(w.mind(1).kindle),'댄 수',w.did(1).filter(d=>d.how==='lay').length)}
// 여럿이 한 화로
for(const wood of [1,3]){const w=hut({wood,people:[2,3].map(k=>man(k,[k-2.5,0,-3.4],{nature:{부지런:1,겁:0.5},body:body(),at:{bed:0}}))});for(const k of [2,3])w.mind(k).embers={1:{t:14400,until:36600}};
 let lit=null,wild=0;for(let i=0;i<60;i++){w.run(30);const F=fires(w).filter(f=>!f.ember);if(F.some(f=>f.home))lit??=(i+1)*30;wild=Math.max(wild,F.filter(f=>!f.home).length)}
 console.log('셋이 한 화로 땔감',wood,'붙음',lit,'밖',wild,'넣은 수',[1,2,3].map(k=>w.did(k).filter(d=>d.how==='lay').length).join(),'실패',[1,2,3].map(k=>w.mind(k).fails.filter(f=>f.do==='aim').map(f=>[f.t-start,f.sour]).join('·')).join(' | '),'하는 일',[1,2,3].map(k=>w.mind(k).doing?.what).join())}
