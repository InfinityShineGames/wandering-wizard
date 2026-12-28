import { yard } from './kit.mjs';
const w=yard({ n: 10, h: 6, H: 9.05, who: { nature: { 성미: .2 } } });
const m=w.mind(1); console.log((m.t/60).toFixed(1), m.self.pose, m.self.p, 'deep',m.deep, JSON.stringify(m.self.act), JSON.stringify(m.doing.acts.map(a=>a.act)));
const D=w.did(1).slice(-14); for(const d of D) console.log(JSON.stringify(d).slice(0,330));
console.log(JSON.stringify(m.fails.slice(-4)).slice(0,600));
console.log(w.T.all().filter(o=>o.at.p&&Math.hypot(o.at.p[0]-6.1,o.at.p[2]+1.9)<2).map(o=>o.kind+' '+o.at.p.map(v=>v.toFixed(2))+' '+(o.n??'')).join('\n'));
