import {fires,home,man,ground,door,body} from './hut.mjs';
for(const kind of ['나뭇가지','짚더미','통나무','가지'])for(const 겁 of [0,0.5]){
const first=[{kind:'침대',at:{p:[0,0,-5]}},{kind,at:{p:[3,0,-5]}},{kind:'물통',at:{p:[-3,0,-5]}},{kind:'물',n:78,at:{in:2}},{kind:'양동이',at:{p:[-3,0,-4]}}];
const w=home([man(1,[0,0,-3.5],{nature:{부지런:1,겁},body:body(),at:{bed:0,dir:[1,0]}})],first,{more:{kinds:{짚더미:{mat:'마른풀',parts:[{block:[0,0.1,0],h:[0.3,0.1,0.2],fill:0.4}]}}}});
const L=w.T.all().find(q=>q.kind===kind);w.own.fire.do.light({k:L.k,t:36000});let out=null;
for(let i=0;i<180;i++){w.run(20);if(!fires(w).some(f=>!f.ember)){out=(i+1)*20;break}}
const D=w.did(1).filter(d=>d.how==='lay'&&d.act?.to?.p);console.log(kind,겁,'꺼짐',out,'끼얹기',D.map(d=>[d.no??'됨',d.act.to.p.map(v=>+v.toFixed(2)).join(),d.at?.map(v=>+v.toFixed(2)).join()].join(' ')).join(' / '),'타고 남은',w.T.all().find(q=>q.k===L.k)?.s.burnt?.toFixed(2),JSON.stringify(w.mind(1).fails.map(f=>[f.do,f.t-36000,f.sour])))}
