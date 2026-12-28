import {hut,fires} from './hut.mjs';
const tr=(name,o,sec=900)=>{const w=hut(o);let last='';console.log(name);let n=0;for(let i=0;i<sec/5;i++){w.run(5);const m=w.mind(1),s=[m.doing?.what,JSON.stringify(m.aims.find(a=>a.id===m.doing?.id)?.aim??null),w.at(1).map(v=>+v.toFixed(1)).join(),m.self.hands.map(h=>h.like).join(),'땔감',w.T.all().filter(q=>q.kind==='나뭇가지'&&!q.s.burnt&&q.at.p).map(q=>w.T.at(q.k,w.own.time.read.now()).p.map(v=>+v.toFixed(2)).join()).join('|')].join(' ');if(s!==last&&n++<13){console.log(' ',(i+1)*5,s);last=s}}
 console.log('  짓',w.did(1).map(d=>[d.how??d.do,d.no?'안됨':'',d.cut?'끊김':'',JSON.stringify(d.act?.to?.p?.map(v=>+v.toFixed(2)))].join(' ')).slice(0,14).join(' / '))};
tr('양동이 앞0.6',{more:[{kind:'양동이',at:{p:[1.4,0,-5]}}]});
tr('벽 앞1.0',{more:[-1,0,1].map(i=>({kind:'담',at:{p:[1,0,-5+i],q:[0,Math.SQRT1_2,0,Math.SQRT1_2]}}))},700);
