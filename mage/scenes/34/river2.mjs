import { load } from '../../engine/0-land/load.js';
import { build } from '../../engine/3-run/build.js';
const L0=load('river'),L=structuredClone({known:L0.known,truth:L0.truth});
L.truth.sky={...L.truth.sky,start:'비',rain:{...L.truth.sky.rain,start:0,stop:0,mm:[{of:1,from:12,to:12}]}};L.truth.start=17*3600;
const w=build(L,{}),{minds}=w.bench,N={};
for(const [k,h] of minds){const j=h.judge;h.judge=()=>{const r=j(),m=h.save();if(r.keep||m.doing?.what!=='걷기')return r;const c=N[k]=(N[k]??0)+1;
 if(c>30&&c<39)console.log(L.known.faces[m.me]?.name,m.t-61200,m.self.p.map(v=>+v.toFixed(2)).join(),m.self.pose,JSON.stringify(m.doing.acts.map(o=>[o.act.do,o.act.how,o.act.what,o.act.n,o.act.to,o.act.path?.length])).slice(0,330),'손',JSON.stringify(m.self.hands.map(o=>[o.like,o.n])),JSON.stringify(m.fails.slice(-2).map(f=>[f.do,f.like,f.p?.map(v=>+v.toFixed(2)).join(),f.t-61200])));return r}}
for(let i=0;i<20;i++){w.run(60)}
console.log(JSON.stringify(Object.entries(N).map(([k,n])=>[L.known.faces[minds.get(+k)?.save().me]?.name,n])));
