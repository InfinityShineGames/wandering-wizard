import { man, go } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { side, door } from '../../engine/test/live.js';
import { home } from '../../engine/test/home.js';
export { man, go, ground, side, door, home };
export const body = (x) => ({ hunger: 5, thirst: 5, tired: 10, sleepy: 8, gut: 0, ...x });
const R=(d)=>[0,Math.sin(d*Math.PI/360),0,Math.cos(d*Math.PI/360)];
export const yaw=R;
// 화로 하나(at, deg)와 그 속의 숯
export const pit=(x,z,deg)=>{const a=deg*Math.PI/180;return [x-0.07*Math.cos(a),0.06,z+0.07*Math.sin(a)]};
export const Q=[0,Math.SQRT1_2,0,Math.SQRT1_2];
export const coal=(p)=>({ kind: '나뭇가지', at: { p, q: Q }, shape: [{ block: [0, 0.02, 0], h: [0.08, 0.02, 0.08], fill: 2.6 }] });
export const hut=({live=1,ash=0.6,wood=1,woods,sky,roof=1,deg=0,at=[2,-5],more=[],x={},people=[],until=36600,o={},emb}={})=>{
  const P=pit(at[0],at[1],deg);
  const first=[{kind:'침대',at:{p:[0,0,-6]}},{kind:'화로',at:{p:[at[0],0,at[1]],q:R(deg)}},coal(P),...(ash?[{kind:'재',n:ash,at:{p:P}}]:[]),
   ...(woods??Array.from({length:wood},(_,i)=>({kind:'나뭇가지',at:{p:[-2,0,-5+i*0.3]}}))),
   ...(roof?[{kind:'지붕널',at:{p:[0,2.4,-5]}},...[-3.4,3.4].flatMap(a=>[-7.4,-2.6].map(z=>({kind:'말뚝',at:{p:[a,0,z]}})))]:[]),...more];
  const w=home([man(1,[0,0,-4],{nature:{부지런:1,겁:0.5},body:body(),at:{bed:0},...x}),...people],first,{sky,...o,
   more:{kinds:{지붕널:{mat:'나무',parts:[{block:[0,0.05,0],h:[3.6,0.05,2.6]}]},말뚝:{mat:'나무',parts:[{block:[0,1.2,0],h:[0.05,1.2,0.05]}]},짚더미:{mat:'마른풀',parts:[{block:[0,0.1,0],h:[0.3,0.1,0.2],fill:0.4}]}},top:{first:first.map(q=>(q.kind==='나뭇가지'&&q.shape?{s:{burnt:0.86}}:{})),embers:live?[{of:2}]:[]}}});
  w.mind(1).embers=emb??{1:{t:14400,until}};
  return w;
};
export const fires=(w)=>w.bench.from.burn.fires();
