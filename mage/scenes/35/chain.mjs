// 저절로 세지나: 끈으로 묶은 5cm 뼈대에서 하나를 뺐을 때 초마다의 힘(지닌 것 + 놓인 높이)
import { frame, lose } from './frame.mjs';
import { flow } from '../../engine/0-kernel/tumble.js';
for(const i of [0,1]){const w=frame({tie:1});w.run(3);const G=w.T.all().filter(x=>x.kind==='기');lose(w,G[i].k);const L=[];let up=0,low=1e9;
for(let s=0;s<30;s++){w.run(1);let E=0,v=0;for(const o of w.T.all()){if(o.kind==='끈')continue;const kg=w.T.kg(o.k),p=w.T.at(o.k,w.own.time.read.now()),f=w.T.form(o.k),c=[0,1,2].map(j=>(f.lo[j]+f.hi[j])/2);
 const q=p.q,x=c,t=[2*(q[1]*x[2]-q[2]*x[1]),2*(q[2]*x[0]-q[0]*x[2]),2*(q[0]*x[1]-q[1]*x[0])],y=x[1]+q[3]*t[1]+(q[2]*t[0]-q[0]*t[2]);
 const g=o.at.go;E+=kg*9.81*(p.p[1]+y)+(g?.5*kg*(g.v[0]**2+g.v[1]**2+g.v[2]**2):0);if(g)v=Math.max(v,Math.hypot(...g.v));}
 if(E>low)up=Math.max(up,E-low);low=Math.min(low,E);L.push(E.toFixed(0)+(v?'/'+v.toFixed(2):''));}
console.log('뺌',i,L.join(' '),'가장 크게 되오른 J',up.toFixed(1));}
