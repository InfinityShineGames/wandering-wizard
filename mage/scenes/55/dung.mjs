// 뒷거름을 왜 먹나. 아무것도 안 건드린 살림. 앓게 하지 않는다
import { yard, calmMass, name, G, know } from './kit.mjs';
const w = calmMass(yard({ body: { hunger: +(process.argv[3] ?? 80) }, more: [...Array.from({ length: 12 }, (_, i) => ({ kind: '마', at: { p: [1.5, 0, 1 + i * 0.25] } })), { kind: '돌', at: { p: [1.8, 0, 1.6] } }] }));
const M = w.bench.minds.get(w.k(1)), j = M.judge;
M.judge = () => { const m = M.save(), r = j(); if (!r.keep && m.doing.acts.some((d) => /gulp/.test(name(d)))) console.log((m.t / 3600).toFixed(2), m.doing.what, JSON.stringify(m.doing.key), m.doing.acts.map((d) => name(d) + (d.act.n ? ' ' + d.act.n.toFixed(2) : '')).join(','), '| 고픔', Math.round(m.self.g.hunger), '목마름', Math.round(m.self.g.thirst), '마려움', Math.round(m.self.g.full), '앓음', Math.round(m.self.sick)); return r; };
for (let i = 0; i < +(process.argv[2] ?? 10) * 60; i++) w.run(60);
console.log(Object.keys(w.mind(1).know).filter((k) => /^(l )?e /.test(k)).map((k) => k + JSON.stringify(w.mind(1).know[k])).join('\n '));
console.log(JSON.stringify(w.mind(1).more.filter((o) => o.n > 0).map((o) => [o.like, +o.n.toFixed(2)])), G(w), w.did(1).filter((d) => d.act.do === 'gulp').map((d) => [d.act.what.like, +(d.n ?? 0).toFixed(2)].join(' ')).join(' · '));
