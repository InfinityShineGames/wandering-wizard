// 덩이 · 판 · 막대가 막대를 지나가나 (핵심 계산만)
import { solid, flow } from '../../engine/0-kernel/tumble.js';
import { spin } from '../../engine/0-kernel/shape.js';
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
const box=(h)=>({c:[0,0,0],h,u:X,v:Y,w:Z});
const rodX=(r,l)=>({c:[0,0,0],h:[r,l,r],u:Y,v:X,w:Z,round:true});
const back=(q,v)=>spin([-q[0],-q[1],-q[2],q[3]],v);
// 막대 축의 점들이 상자 속으로 가장 깊이 들어간 몫(상자 반 두께에 견줌)
const deep=(b,ax)=>{let m=0;for(const p of ax){const l=back(b.q,p.map((v,i)=>v-b.p[i]));for(const o of b.B){const d=[o.u,o.v,o.w].map((a,i)=>o.h[i]-Math.abs((l[0]-o.c[0])*a[0]+(l[1]-o.c[1])*a[1]+(l[2]-o.c[2])*a[2]));const k=Math.min(...d);if(k>0)m=Math.max(m,k/Math.min(...o.h));}}return m;};
const run=(shape,kg,D,sp,tilt,q,fixed,off=0)=>{
  const r=D/2,H=3,bar=rodX(r,1.5);
  const b=solid({boxes:[shape],kg,p:[0,H+r+0.8,off-0.8*Math.tan(tilt)],q,v:[0,-sp*Math.cos(tilt),sp*Math.sin(tilt)]});
  const B=[b];let S=[],rb=null;
  if(fixed)S=[{k:9,boxes:[{...bar,c:[0,H,0]}],rub:0.6}];
  else{rb=solid({boxes:[bar],kg:Math.PI*r*r*3*560,p:[0,H,0],q:[0,0,0,1]});B.push(rb);S=[-1.3,1.3].map((x,i)=>({k:10+i,boxes:[{c:[x,H-r-0.05,0],h:[0.05,0.05,0.3],u:X,v:Y,w:Z}],rub:0.6}));}
  let m=0,E0=null,up=0;
  const en=()=>B.reduce((s,b)=>s+0.5*b.m*(b.v[0]**2+b.v[1]**2+b.v[2]**2)+b.m*9.81*b.p[1],0);
  E0=en();
  for(let i=0;i<90;i++){flow({B,S,y:()=>0,sec:1/60,least:9});
    const ax=[];for(let j=-10;j<=10;j++){const l=[j*0.14,0,0];if(rb){const s=spin(rb.q,l);ax.push(s.map((v,k)=>v+rb.p[k]));}else ax.push([l[0],H,0]);}
    m=Math.max(m,deep(b,ax));up=Math.max(up,en()-E0);}
  return {m,up:up/ (0.5*kg*sp*sp+kg*9.81*0.8)};
};
const Q={반듯:[0,0,0,1],비딱:[0.19,0.05,0.23,0.95],모서리:[0.3826834,0,0,0.9238795]};
for(const k in Q){const l=Math.hypot(...Q[k]);Q[k]=Q[k].map(v=>v/l);}
const T={};let n=0,worst=[];
for(const [name,h,kg] of [['덩이5cm',[.025,.025,.025],0.3],['덩이20cm',[.1,.1,.1],20],['덩이60cm',[.3,.3,.3],200],['널',[.6,.015,.1],3],['얇은판',[.5,.005,.5],5],['천',[.2,.02,.15],0.5],['짚',[.3,.1,.2],1]].filter(x=>!process.argv[2]||process.argv[2].split(',').includes(x[0])))
 for(const D of [.02,.04,.08,.2]) for(const sp of [1,4,8,15]) for(const tilt of [0,.8]) for(const qn in Q) for(const fixed of [1,0]) for(const off of [0,.03]){
  const r=run(box(h),kg,D,sp,tilt,Q[qn],fixed,off);n++;
  const key=name;T[key]??={n:0,pass:0,up:0,maxup:0,ex:[]};T[key].n++;
  if(r.m>0.95){T[key].pass++;if(T[key].ex.length<8||Math.random()<0)T[key].ex.push([D,sp,tilt,qn,fixed?'굳음':'놓임',off,+r.m.toFixed(2)].join('/'));(T[key].by??={})[D+'/'+sp]=((T[key].by??={})[D+'/'+sp]??0)+1;}
  T[key].last=0;if(r.up>0.03){T[key].up++;if(r.up>T[key].maxup){T[key].maxup=r.up;T[key].upex=[D,sp,tilt,qn,fixed,off].join('/');}}
 }


for(const k in T)console.log(k,JSON.stringify(T[k]));
