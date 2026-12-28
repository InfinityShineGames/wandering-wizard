import { yard } from './kit.mjs';
const w=yard({ n: 10, H: 14, who: { nature: { 성미: .2 } } });
w.run(1540*60-14*3600);
for(let i=0;i<60;i++){ w.run(3); const m=w.mind(1); console.log((m.t/60).toFixed(2), 'deep',m.deep, m.self.pose, m.self.p.map(v=>+v.toFixed(2)).join(','), JSON.stringify(m.self.act)?.slice(0,120), m.doing?.what, JSON.stringify(m.doing?.acts?.map(o=>o.act)).slice(0,160)); }
