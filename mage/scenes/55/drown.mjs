// 「숨」을 되풀이할 때 몸이 정말 나아가나
import { yard, calmMass } from './kit.mjs';
import { gap } from '../../engine/2-mind/memory.js';
const w = calmMass(yard({ h: 11, body: { cold: 20 } })), M = w.bench.minds.get(w.k(1)), j = M.judge; let c = 0, last = null, runs = [];
M.judge = () => { const r = j(), m = M.save(); if (!r.keep) { if (m.doing.what === '숨') { if (last !== '숨') runs.push([m.t, 0]); runs.at(-1)[1]++; runs.at(-1)[2] = m.t; if (c++ < 3) console.log((m.t / 3600).toFixed(3), JSON.stringify(m.doing.acts.map((a) => a.act)).slice(0, 260), 'deep', m.deep, m.self.pose, JSON.stringify(m.self.p), JSON.stringify(w.did(1).slice(-3).map((d) => [d.act.do, d.act.pose, d.no, d.cut, d.at])).slice(0, 300)); } last = m.doing.what; } return r; };
w.run(1);
for (let i = 0; i < 180; i++) { if (gap(w.mind(1).self.p, [-3, 0, 2]) < 2) w.own.bodies.do.need(w.k(1), { cold: 6 }); w.run(60); }
console.log(runs.map(([a, n, b]) => `${(a / 3600).toFixed(2)}시부터 ${((b - a) / 60).toFixed(1)}분에 ${n}번`).join(' | '), '끝', w.mind(1).self.pose, JSON.stringify(w.mind(1).self.p), '숨', w.own.bodies.read.of(w.k(1)).gasp);
