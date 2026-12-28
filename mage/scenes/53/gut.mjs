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
// 똥에 든 물: 0 과 100 에 안 걸리게 목마름 50에서 잰다
const go2=(kind,n,s,dung)=>{const run=(give)=>{const w=w0([],{top:{dung:dung?'뒷거름':undefined},kinds:{메밀:H.known.kinds.메밀}, man:{body:{hunger:60,thirst:50,tired:20,sleepy:8,gut:0}}});const b=w.k(1);let q=null;if(give){w.own.things.do.gain({kind,n,s},{gut:b},5);const m=w.T.meal(w.T.of(5));q={kg:w.T.kg(5),L:m.L*n,left:m.left*n,kcal:m.kcal*n};}w.run(3600*7);const B=w.own.bodies.read.of(b);return{g:B.g,q,kg:w.T.dry(b),out:w.T.gut(b).reduce((a,o)=>a+w.T.kg(o.k),0),dw:w.T.gut(b).reduce((a,o)=>a+w.T.own(o.k),0),kinds:w.T.gut(b).map(o=>o.kind+' '+r(o.n))}};
 const a=run(1),z=run(0),p=P(a.kg);const solids=(z.g.hunger-a.g.hunger)/p.kcal/4000,L_=(z.g.thirst-a.g.thirst)/p.L;return{삼킨kg:r(a.q.kg),얻은물:r(L_),얻은마른것:r(solids),나올것:r(a.out),그속물:r(a.dw),'합-삼킨':r(L_+solids+a.out-a.q.kg),배:a.kinds,끝목마름:[r(a.g.thirst),r(z.g.thirst)],끝허기:[r(a.g.hunger),r(z.g.hunger)]}};
for(const [k,n,s] of [['채소',1,{}],['나물',6,{}],['나물',6,{sere:0.9}],['빵',1,{set:1}],['빵',1,{}]]) for(const d of [true]) await t(k+' '+n+' '+JSON.stringify(s),()=>go2(k,n,s,d));
// 추운 데서 몸속 열: 똥이 생길 때마다 둘레 온도로 태어난다
const cold=(dung)=>{const w=w0([],{top:{dung,sky:{start:'맑음',rain:{start:0,stop:0,fogAfter:0,mm:[{of:1,from:12,to:12}]},fog:{from:0,to:0,start:0,clears:24,stop:0},wind:{start:0,stop:0,strong:[{of:1,times:1}]},spell:{days:8,times:[1]},air:{day:-5,night:-5,rain:-5}}}});const b=w.k(1);w.own.things.do.gain({kind:'빵',n:3,s:{heat:36.5}},{gut:b},5);const L_=[];let J=0;const sub=w.bench.sub;for(let i=0;i<120;i++){w.run(60);for(const o of w.T.gut(b)) if(o.kind!=='빵')L_.push(r(o.s.heat??-99));}return {똥온도:L_.slice(0,4).concat(L_.slice(-2)),추위:r(w.own.bodies.read.of(b).g.cold),얼마:w.T.gut(b).map(o=>[o.kind,r(o.n)])}};
for(const d of ['뒷거름',undefined]) await t('영하 5도, 배 속 빵 셋, 똥 '+d,()=>cold(d));
// 온도가 안 적힌 물과 섞기
for(const air of [-5,17,32]) await t('끓는 물 1kg + 둘레 온도 물 1kg, 공기 '+air,()=>{const w=w0([{kind:'통',at:{p:[0,0,0]}},{kind:'물',n:1,at:{in:0}}],{top:{sky:{start:'맑음',rain:{start:0,stop:0,fogAfter:0,mm:[{of:1,from:12,to:12}]},fog:{from:0,to:0,start:0,clears:24,stop:0},wind:{start:0,stop:0,strong:[{of:1,times:1}]},spell:{days:8,times:[1]},air:{day:air,night:air-20,rain:-3}}}});const o=all(w,'물')[0];const T=w.bench.own.sky.read.air(w.own.time.read.now());w.own.things.do.gain({kind:'물',n:1,s:{heat:100}},o.at,77);const h=all(w,'물')[0].s.heat;return {공기:r(T),섞인온도:r(h),맞는온도:r((100+T)/2),생긴kJ:r((h-(100+T)/2)*2*4.19)}});
