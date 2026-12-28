// 세계에서 한 가지씩: 걸친 회초리에 널 · 멍석 · 살평상이 떨어지고 곁에 사람이 섰다
import { world, man, rest } from '../../engine/test/kit.js';
import { more as M } from '../../engine/test/tools.js';
const [,,kind='널',H='3',sp='4',tilt='.8',off='0',qs='.19,.05,.23,.95']=process.argv;
const kinds={...M.kinds, 단:{mat:'돌',parts:[{block:[0,(+H)/2,0],h:[.05,(+H)/2,.3]}]}, 회초리:{mat:'나무',parts:[{rod:[[-1.5,.01,0],[1.5,.01,0]],r:.01}]}, 널:{mat:'나무',parts:[{block:[0,.015,0],h:[.6,.015,.1]}]}, 멍석:{mat:'천',parts:[{block:[0,.02,0],h:[.2,.02,.15]}]}, 살평상:{mat:'나무',parts:[{block:[0,.005,0],h:[.5,.005,.5]}]}};
const more={...M,kinds};const nq=(q)=>{const l=Math.hypot(...q);return q.map(v=>+(v/l).toFixed(6));};const h=+H,T=+tilt;
const P=[[0,0,2.5],[0,0,-2.5],[2.5,0,0],[-2.5,0,1.5]].map((p,i)=>man(i+1,p));
const w=world(P,[{kind:'회초리',at:{p:[0,h,0]}},{kind:'단',at:{p:[-1.3,0,0]}},{kind:'단',at:{p:[1.3,0,0]}},{kind,at:{p:[0,h+.82,+(+off-.8*Math.tan(T)).toFixed(4)]}}],{},{more});
const o=w.T.all().find(o=>o.kind===kind);w.bench.sub.submit([['things.move',o.k,1,o.at,{way:[o.at.p],from:36000,v:0,end:36001,q:nq(qs.split(',').map(Number)),falls:1,go:{v:[0,+(-sp*Math.cos(T)).toFixed(6),+(sp*Math.sin(T)).toFixed(6)],w:[0,0,0]}}]]);
const L=[];let vm=0,mv=0;for(let s=0;s<20;s++){w.run(1);for(const x of w.T.all())if(x.at.go){const v=Math.hypot(...x.at.go.v),p=w.T.at(x.k,w.own.time.read.now()).p;vm=Math.max(vm,v);mv=s;L.push(s+':'+x.kind+' '+v.toFixed(1)+'m/s ('+p.map(v=>v.toFixed(1))+')');}}
console.log(kind,'높이',H,'빠르기',sp,'초 끝 최고',vm.toFixed(1),'마지막 움직인 초',mv,'|',L.slice(0,8).join(' '),'| 사람',P.map((_,i)=>{const b=w.own.bodies.read.of(w.k(i+1));return JSON.stringify(b.wounds)+(b.alive?'':'숨짐');}).join(' '));
