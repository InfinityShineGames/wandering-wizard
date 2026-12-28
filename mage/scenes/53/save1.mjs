// 저장했다 잇기 · 번호 바꾸기: 불 · 익기 · 쏟기 · 썩기 · 부딪힘 · 삼키기를 한꺼번에
import { build } from '../../engine/3-run/build.js';
import { man, rest, gulp, grip, go, lay, inner, tub, land } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
const more=wild('맑음',{truth:{빵:undefined}});
const r=(v)=>typeof v==='number'?Math.round(v*1e6)/1e6:v;
const first=[{kind:'짚단',at:{p:[0,0,0]}},{kind:'가지',n:3,at:{p:[0,0.2,0]}},{kind:'빵',at:{p:[0.5,0,0]}},{kind:'빵',at:{p:[-0.5,0,0.1]}},{kind:'상',at:{p:[3,0,0]}},{kind:'양동이',at:{p:[3,0.7,0]}},{kind:'물',n:4,at:{in:5}},{kind:'그릇',at:{p:[3.35,0.7,0]}},{kind:'돌',at:{p:[3,2.5,0]}},{kind:'빵',at:{p:[2,0,2]}},{kind:'빵',at:{p:[2.05,0.08,2]}},{kind:'돌',at:{p:[2,2.2,2]}},{kind:'짚단',at:{p:[-4,0,0]}}];
const mk=(saved,salt)=>{ const minds={born:(q)=>({key:q.key,n:0,plans:{1:[[grip([2,0,2.3],'빵')],[gulp({hand:0},1)],[rest(3000)]],2:[[rest(1e5)]]}[q.key]}),receive:(m,v)=>({look:0,think:!v.floor&&!v.self.act?1:0}),judge:(m)=>({acts:m.plans[m.n++]??[rest(1e5)],why:'대본'})};
  const l=land(first,ground(),wild(null)); return build(l,{strict:true,people:[man(1,[2,0,2.6],{dir:[0,-1]}),man(2,[1,0,-1.5])],minds,...(saved?{saved}:{}),...(salt?{salt}:{})}); };
const light=(w)=>{ const T=w.bench.own.things, o=T.read.all().find(o=>o.kind==='짚단'&&o.at.p&&Math.abs(o.at.p[0])<1); T.do.turn(o.k,{heat:500}); w.bench.own.fire.do.light({k:o.k,t:w.bench.own.time.read.now()}); };
const show=(w)=>{const {own}=w.bench,T=own.things.read,t=own.time.read.now(); const nm=(k)=>own.bodies.read.of(k)?('몸'+own.bodies.read.of(k).key):T.of(k)?.kind; return T.all().map(o=>{const p=T.at(o.k,t).p.map(v=>Math.round(v*1e5)/1e5); return JSON.stringify([o.kind,Math.round(o.n*1e8)/1e8,p,Object.keys(o.s).sort().map(k=>[k,typeof o.s[k]==='number'?Math.round(o.s[k]*1e7)/1e7:o.s[k]]),o.marks??0]);}).sort().concat(own.bodies.read.all().map(b=>JSON.stringify([b.key,Object.entries(b.g).map(([k,v])=>[k,Math.round(v*1e7)/1e7]),b.sick,b.wounds]))); };
const diff=(a,b)=>{const A=a.filter(x=>!b.includes(x)),B=b.filter(x=>!a.includes(x));return A.length||B.length?{A:A.slice(0,3),B:B.slice(0,3),n:A.length}:'같음'};
const tot=(w)=>w.bench.own.things.read.total()+w.bench.own.ground.read.total();
try{
const a=mk();light(a);const t0=a.bench.own.time.read.now(),kg=tot(a);
const saves=[];
let was=0;for(const d of [1,2,7,61,615,1800]){a.run(d-was);was=d;saves.push([d,JSON.parse(JSON.stringify(a.save()))]);}
a.run(4300-was); const A=show(a); console.log(A.slice(0,14).map(x=>x.slice(0,170)).join('\n'));
console.log('무게 어긋남',tot(a)-kg-Object.values(a.bench.sub.outside()).reduce((x,y)=>x+y,0));
for(const [d,s] of saves){ try{const b=mk(s);b.run(4300-d);console.log('이음 '+d,JSON.stringify(diff(A,show(b))).slice(0,900));}catch(e){console.log('이음 '+d,'!!',e.stack.slice(0,300))} }
for(const salt of [7,8,9]){const b=mk(null,salt);light(b);b.run(4300);console.log('번호 '+salt,JSON.stringify(diff(A,show(b))).slice(0,900));}
}catch(e){console.log('!!',e.stack.slice(0,600))}
