// 놓인 가는 막대에 널이 비스듬히 떨어질 때 힘이 늘어나나 (핵심 계산, 떨어짐의 법칙처럼 1초씩)
import { solid, flow } from '../../engine/0-kernel/tumble.js';
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];const nq=(q)=>{const l=Math.hypot(...q);return q.map(v=>v/l);};
const run=({h=[.6,.015,.1],kg=3,D=.02,sp=4,tilt=.8,q=[.19,.05,.23,.95],off=0,L=1.5,dt=1/60,N=120,trace,ground=0,gap=.8,Hh=3})=>{
 const r=D/2,H=Hh;const b=solid({boxes:[{c:[0,0,0],h,u:X,v:Y,w:Z}],kg,p:[0,H+r+gap,off-gap*Math.tan(tilt)],q:nq(q),v:[0,-sp*Math.cos(tilt),sp*Math.sin(tilt)]});
 const rb=solid({boxes:[{c:[0,0,0],h:[r,L,r],u:Y,v:X,w:Z,round:true}],kg:Math.PI*r*r*2*L*560,p:[0,H,0],q:[0,0,0,1]});
 const B=[b,rb],S=[-L+.2,L-.2].map((x,i)=>({k:10+i,boxes:[{c:[x,H-r-.05,0],h:[.05,.05,.3],u:X,v:Y,w:Z}],rub:.6}));
 const en=()=>B.map(b=>.5*b.m*(b.v[0]**2+b.v[1]**2+b.v[2]**2)+b.m*9.81*b.p[1]);const t=(e)=>e[0]+e[1];
 const e0=t(en());let up=0,vm=0,when=0;for(let i=0;i<N;i++){flow({B,S,y:()=>ground,sec:dt,least:9});const e=en();for(const x of B)vm=Math.max(vm,Math.hypot(...x.v));if(t(e)-e0>up){up=t(e)-e0;when=i;}
  if(trace&&i<trace[1]&&i>=trace[0])console.log(i,e.map(x=>x.toFixed(1)).join(' '),'v',B.map(x=>Math.hypot(...x.v).toFixed(1)).join(' '),'w',B.map(x=>Math.hypot(...x.w).toFixed(0)).join(' '));}
 return {e0:+(e0-t([3*9.81*0,0])).toFixed(1),in:.5*kg*sp*sp+kg*9.81*gap,up:+up.toFixed(1),vm:+vm.toFixed(1),when};};

const t0=Date.now();const C={};out:for(const q of [[.19,.05,.23,.95],[.1,.3,.1,.94]])for(const sp of [2,4,8])for(const Hh of [.02,.6])for(const [nm,D,L] of [['목검2.8cm·1m',.028,.5],['장대3cm·3m',.03,1.5],['가지1.2cm·0.4m',.012,.2],['회초리2cm·1m',.02,.5]])for(const [k,h,kg] of [['널3kg',[.6,.015,.1],3],['널20kg',[1.2,.03,.25],20],['돌10kg',[.1,.1,.1],10]]){if(Date.now()-t0>38000)break out;const r=run({D,L,h,kg,sp,q,Hh:Math.max(Hh,D/2),N:60});const c=C[nm+' + '+k]??={n:0,bad:0,vm:0,up:0};c.n++;if(r.up>.1*r.in){c.bad++;c.vm=Math.max(c.vm,r.vm);c.up=Math.max(c.up,r.up);}}
for(const k in C)console.log(k,JSON.stringify(C[k]));