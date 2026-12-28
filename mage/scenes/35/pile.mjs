// 비탈 위의 더미: 밤새 얼마나 움직이나. 저장해 이은 것과 번호를 바꾼 것이 같나
import { world } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { more as M } from '../../engine/test/tools.js';
const kinds={...M.kinds, 벽돌:{mat:'돌',parts:[{block:[0,.06,0],h:[.12,.06,.08]}]}, 장작:{mat:'나무',parts:[{rod:[[0,.05,-.3],[0,.05,.3]],r:.05}]}, 널빤:{mat:'나무',parts:[{block:[0,.015,0],h:[.5,.015,.1]}]}, 상자:{mat:'나무',parts:[{block:[0,.15,0],h:[.15,.15,.15]}],fill:.3}, 짚:{mat:'마른풀',parts:[{block:[0,.1,0],h:[.3,.1,.2]}],fill:.4}};
const mats={...M.mats, 마른풀:{dens:120,hard:1e5,soft:1,limp:.5}};
const more={...M,kinds,mats};
let seed=1;const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const make=(sl,mix,n,{salt,saved}={})=>{seed=7;const f=(x)=>sl*x*100;
 const F=Array.from({length:n},(_,i)=>{const x=(R()-.5)*.6,z=(R()-.5)*.6,a=R()*3.14;return{kind:mix[i%mix.length],at:{p:[+x.toFixed(3),+(sl*x+.3+i*.22).toFixed(3),+z.toFixed(3)],q:[0,+Math.sin(a/2).toFixed(6),0,+Math.cos(a/2).toFixed(6)]}};});
 const w=world([],F,{},{ground:ground(f),more,salt,saved});
 if(!saved)for(const o of w.T.all())w.bench.sub.submit([['things.move',o.k,1,o.at,{way:[o.at.p],from:36000,v:0,end:36001,q:o.at.q,falls:1,go:{v:[0,0,0],w:[0,0,0]}}]]);
 return w;};
const now=(w)=>w.own.time.read.now();
const pos=(w)=>new Map(w.T.all().map(o=>[o.k,[o.kind,w.T.at(o.k,now(w)).p]]));
const sigOf=(w)=>JSON.stringify(w.T.all().map(o=>[o.kind,o.n,w.T.at(o.k,now(w)),o.at.go??0]).map(x=>JSON.stringify(x)).sort());
const mode=process.argv[2];
if(mode==='night')for(const [nm,mix] of [['벽돌',['벽돌']],['장작',['장작']],['널',['널빤']],['섞음',['벽돌','장작','널빤','상자','짚']]])for(const sl of [0,.15,.35,.6]){
 try{const w=make(sl,mix,12),t0=Date.now();let last=0;for(let s=1;s<=60;s++){w.run(1);if(w.T.ways().length)last=s;}
 const n60=w.T.ways().length,a=pos(w);let again=0;for(let s=0;s<59;s++){w.run(61);if(w.T.ways().length)again++;}
 const b=pos(w);w.run(7*3600);const c=pos(w);const D=(p,q)=>{let m=0,e='';for(const [k,[kd,x]] of p){const y=q.get(k)?.[1];if(!y)continue;const d=Math.hypot(...x.map((v,i)=>v-y[i]));if(d>m)[m,e]=[d,kd];}return (m*1000).toFixed(1)+'mm '+e;};
 console.log(nm,'비탈',sl,'마지막 움직인 초',last,'60초 때',n60,'한 시간 동안',D(a,b),'(움직이는 중으로 잡힌 횟수',again+')','다음 7시간',D(b,c),'8시간 때',w.T.ways().length,'벽시계',Date.now()-t0);}catch(e){console.log(nm,sl,'!!',e.stack.split('\n').slice(0,4).join('|'));}}
if(mode==='save')for(const sl of [0,.35]){
 const mix=['벽돌','장작','널빤','상자','짚'];const base=make(sl,mix,12);const S=[];for(let s=0;s<12;s++){S.push(base.save());base.run(1);}base.run(300-12+0);const A=sigOf(base);
 let bad=[];S.forEach((sv,i)=>{const w=make(sl,mix,12,{saved:sv});w.run(300-i);if(sigOf(w)!==A)bad.push(i);});
 console.log('저장',sl,'갈라진 저장 초',bad.join()||'없음');
 const L=[1,3,5,9,17,23].map(salt=>{const w=make(sl,mix,12,{salt});w.run(300);return sigOf(w)===A;});console.log('번호',sl,L.join());}
