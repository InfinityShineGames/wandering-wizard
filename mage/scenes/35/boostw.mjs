// 세계에서: 가는 장대 위로 널 · 천이 떨어진다. 초마다의 빠르기와 지닌 힘
import { world, man, rest } from '../../engine/test/kit.js';
import { more as M } from '../../engine/test/tools.js';
const kinds={...M.kinds, 괴:{mat:'돌',parts:[{block:[0,.3,0],h:[.1,.3,.25]}]}, 회초리:{mat:'나무',parts:[{rod:[[-1.5,.01,0],[1.5,.01,0]],r:.01}]}, 널:{mat:'나무',parts:[{block:[0,.015,0],h:[.6,.015,.1]}]}, 멍석:{mat:'천',parts:[{block:[0,.02,0],h:[.2,.02,.15]}]}, 살평상:{mat:'나무',parts:[{block:[0,.005,0],h:[.5,.005,.5]}]}};
const more={...M,kinds};const nq=(q)=>{const l=Math.hypot(...q);return q.map(v=>+(v/l).toFixed(6));};
let n=0,bad=[];const t0=Date.now();
out:for(const kind of ['널','멍석','살평상'])for(const hang of [1,0])for(const sp of [1,4,8])for(const tilt of [0,.8])for(const q of [[.19,.05,.23,.95],[.1,.3,.1,.94]]){
 if(Date.now()-t0>50000)break out;
 const y=hang?.62:0,F=[{kind:'회초리',at:{p:[0,hang?.6:0,0]}},{kind,at:{p:[0,y+.8,-.8*Math.tan(tilt)]}}];if(hang)F.push({kind:'괴',at:{p:[-1.3,0,0]}},{kind:'괴',at:{p:[1.3,0,0]}});
 const w=world([],F,{},{more}),o=w.T.all().find(o=>o.kind===kind),kg=w.T.kg(o.k);
 const E=()=>w.T.all().filter(x=>x.kind!=='괴').reduce((s,x)=>{const p=w.T.at(x.k,w.own.time.read.now()).p,g=x.at.go;return s+w.T.kg(x.k)*(9.81*p[1]+(g?.5*(g.v[0]**2+g.v[1]**2+g.v[2]**2):0));},0);
 w.bench.sub.submit([['things.move',o.k,1,o.at,{way:[o.at.p],from:36000,v:0,end:36001,q:nq(q),falls:1,go:{v:[0,+(-sp*Math.cos(tilt)).toFixed(6),+(sp*Math.sin(tilt)).toFixed(6)],w:[0,0,0]}}]]);
 const e0=E();let m=0,vm=0,low=e0,far=0,re=0;for(let s=0;s<15;s++){w.run(1);const e=E();m=Math.max(m,e-e0);re=Math.max(re,e-low);low=Math.min(low,e);for(const x of w.T.all()){if(x.at.go)vm=Math.max(vm,Math.hypot(...x.at.go.v));const p=w.T.at(x.k,w.own.time.read.now()).p;if(x.kind!=='괴')far=Math.max(far,Math.hypot(p[0],p[2]));}}
 n++;const r=[kind,hang?'걸친 회초리':'누운 회초리',sp+'m/s',tilt,q.join('_'),'처음J',e0.toFixed(0),'되오른J',re.toFixed(1),'초 끝 최고m/s',vm.toFixed(1),'가장 멀리m',far.toFixed(1),'15초 때 움직임',w.T.ways().length].join(' ');if(re>.05*e0||far>6||w.T.ways().length)bad.push(r);}
console.log('훑음',n,'이상',bad.length);console.log(bad.join('\n'));
