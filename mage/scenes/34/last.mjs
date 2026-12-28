import {hut,fires,home,man,ground,door,body,coal,pit,Q} from './hut.mjs';
// 화로 앞 0.5m 의 짚에 붙은 불을 끄나
for(const n of [0.45,0.5,0.6]){const w=hut({live:1,more:[{kind:'짚더미',at:{p:[2-n,0,-5]}},{kind:'양동이',at:{p:[-1,0,-6.8]}},{kind:'물',n:8,at:{in:11}}]});const S=w.T.all().find(q=>q.kind==='짚더미');w.own.fire.do.light({k:S.k,t:36000});const why=new Set();let out=null;for(let i=0;i<60;i++){w.run(10);why.add(w.mind(1).doing?.what);if(!fires(w).some(f=>f.k===S.k))out??=(i+1)*10}
 console.log('짚 '+n,'꺼진 때',out,'한 일',[...why].join(),'물 끼얹기',w.did(1).filter(d=>d.how==='lay'&&d.act?.what?.in).length)}
// 불꽃 있는 남의 화로: 끝의 실패
{const w=hut({live:0,wood:0,more:[{kind:'화로',at:{p:[2,0,4]}},coal(pit(2,4,0)),{kind:'나뭇가지',at:{p:[-2,0,-5]}},{kind:'나뭇가지',at:{p:[1.75,0.06,4],q:Q}}]});for(const q of w.T.all().filter(q=>q.kind==='나뭇가지'&&w.T.at(q.k,36000).p[2]>3&&!q.s.burnt))w.own.fire.do.light({k:q.k,t:36000});w.mind(1).embers={1:{t:14400,until:0},9:{t:14400,until:60000}};w.run(7200);console.log('두 시간 뒤',JSON.stringify(w.mind(1).fails.map(f=>[f.do,f.what,f.t-36000,f.sour])))}
