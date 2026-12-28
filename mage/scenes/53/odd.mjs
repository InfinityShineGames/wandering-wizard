import { world, man, rest, gulp, grip } from '../../engine/test/kit.js';
import { L, bring, all } from '../49/lib.mjs';
const t=async(n,f)=>{try{console.log(n,JSON.stringify(await f()))}catch(e){console.log(n,'!!',e.stack.slice(0,500))}};
const r=(v)=>Math.round(v*1e4)/1e4;
const P=(kg)=>({kcal:100/(40*kg),L:100/(0.05*kg),waste:100/(0.24*kg)});
// 배에 넣어 두고 하루를 산다. 안 먹은 짝과의 차이를 잰다
const eat=(kind,n,s={},h=12,dung=true,body={})=>{ const more=bring([...new Set(['물','거름','빵','나물','채소','밀',kind])].filter(x=>L.known.kinds[x])); 
  const run=(give)=>{ const w=world([man(1,[0,0,0],{body:{hunger:90,thirst:90,tired:20,sleepy:8,gut:0,cold:0,...body}})],[],{1:[[rest(1e6)]]},{more:{...more,top:{dung:dung?'거름':undefined}}});
    const b=w.k(1); let kg0=0; if(give){ w.own.things.do.gain({kind,n,s},{gut:b},555); kg0=w.T.kg(555);} 
    let cold=0,warmed=0,last=null; const colds=[];
    for(let i=0;i<h*6;i++){ w.run(600); colds.push(r(w.own.bodies.read.of(b).g.cold)); }
    const B=w.own.bodies.read.of(b); return {g:B.g,kg0,kgb:w.T.dry(b),gut:w.T.gut(b).map(o=>[o.kind,r(o.n),r(w.T.kg(o.k)),o.s]),out:w.bench.sub.outside(),colds,water:w.T.gut(b).reduce((q,o)=>q+w.T.own(o.k),0),sick:B.sick}; };
  const a=run(1),z=run(0),p=P(a.kgb); const e=0;
  return {kg0:r(a.kg0),kcal:r((z.g.hunger-a.g.hunger)/p.kcal),L_got:r((z.g.thirst-a.g.thirst)/p.L),water_in_dung:r(a.water),full:r((a.g.full-z.g.full)/p.waste),gut:a.gut,cold:[Math.max(...a.colds),Math.max(...z.colds)],sick:[a.sick,z.sick]}; };
import { load } from '../../engine/0-land/load.js';
import { pond } from '../49/lib.mjs';
const H=load('hill');
const w0=(first,x={})=>{const more=bring(['물','거름','뒷거름','빵','나물','채소','마','양동이','그릇'].filter(k=>L.known.kinds[k]),{통:{mat:'나무',parts:tubs()},...x.kinds});return world([man(1,x.at??[-6,0,-6],{body:{hunger:50,thirst:50,tired:20,sleepy:8,gut:0},...x.man})],first,x.plans??{1:[[rest(1e6)]]},{more:{...more,top:{dung:'뒷거름',...x.top}},ground:x.ground});};
import { tub } from '../../engine/test/kit.js';
function tubs(){return tub([0.3,0.2,0.3],0.02);}
const tot=(w)=>w.T.total()+w.own.ground.read.total();
console.log('--- 물이 모자란 웅덩이');
for(const [n,cm] of [[12,1],[40,1]]) await t('마른 나물 '+n+', 깊이 '+cm+'cm',()=>{const g={rain:'물',y:Array(1024).fill(0).map((_,i)=>i===16*32+16?-10:0),water:Array(1024).fill(0).map((_,i)=>i===16*32+16?cm:0)};
 const w=w0([{kind:'나물',n,at:{p:[0.25,-0.1,0.25]}},{kind:'나물',n:1,at:{p:[5,0,5]}}],{ground:g}); const [a,c]=all(w,'나물'); w.own.things.do.turn(a.k,{sere:0.95}); w.own.things.do.turn(c.k,{sere:0.01});
 const b=w.own.ground.read.total(),k0=w.T.kg(a.k); let err; try{w.run(1300)}catch(e){err=e.message.slice(0,170)} return {물:b,뒤:r(w.own.ground.read.total()),나물:[r(k0),r(w.T.kg(a.k))],먼나물:w.T.of(c.k).s,err}; });
console.log('--- 이상한 크기와 물 · 불 속');
const bad=(w)=>JSON.stringify(w.T.all().map(o=>[o.kind,o.n,o.s,o.at,w.T.kg(o.k)]).concat(w.own.bodies.read.all().map(b=>[b.g,b.sick,b.wounds])),(k,v)=>typeof v==='number'&&!Number.isFinite(v)?'나쁨':v).match(/.{0,80}나쁨.{0,40}/)?.[0]??'멀쩡';
const ext={티끌빵:{mat:'날것',parts:[{block:[0,1e-5,0],h:[1e-5,1e-5,1e-5]}]},큰빵:{mat:'날것',parts:[{block:[0,1.5,0],h:[1.5,1.5,1.5]}]},빈빵:{mat:'날것',parts:[{block:[0,0.05,0],h:[0.05,0.05,0.05],fill:0}]},물덩이:{mat:'물',parts:[{block:[0,0.05,0],h:[0.05,0.05,0.05]}]}};
for(const k of Object.keys(ext)) for(const place of ['땅','뱃속','불','물속']) await t(k+' '+place,()=>{const g=place==='물속'?pond(1):undefined;const w=w0([{kind:k,at:{p:[0,place==='물속'?-1.1:0,0]}},{kind:'나뭇가지',n:3,at:{p:[place==='불'?0:6,0,0.2]}}],{kinds:{...ext,나뭇가지:L.known.kinds.나뭇가지},ground:g,at:[-6,0,-6]});const o=all(w,k)[0];w.T; if(place==='뱃속'){w.own.things.do.move(o.k,1,o.at,{gut:w.k(1)},0);} if(place==='불'){const f=all(w,'나뭇가지')[0];w.own.things.do.turn(f.k,{heat:500});w.own.fire.do.light({k:f.k,t:w.own.time.read.now()});}
 const a=tot(w);w.run(4000);return [bad(w),'어긋남 '+(tot(w)-a-Object.values(w.bench.sub.outside()).reduce((x,y)=>x+y,0)).toExponential(1)]});
