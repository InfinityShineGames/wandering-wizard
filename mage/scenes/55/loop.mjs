// 같은 몸짓을 되풀이하는 까닭: 쉬었다 일어나 양동이를 쥐고 다시 눕는다
import { yard, name, G } from './kit.mjs';
const w = yard({ h: 11, body: { cold: 20 } }), M = w.bench.minds.get(w.k(1)), j = M.judge;
M.judge = () => { const m = M.save(), y = JSON.stringify(m.why), r = j(); if (!r.keep) console.log((m.t / 3600).toFixed(2), y, '→', m.doing.what, JSON.stringify(m.doing.key), m.doing.acts.map((d) => name(d) + (d.for ? Math.round(d.for / 60) + '분' : '')).join(','), '손', m.self.hands.map((h) => h.like).join(), '배김', Math.round(m.self.g.sore), '안 됨', JSON.stringify(Object.entries(m.tried).map(([k, f]) => [k.slice(0, 60), f.k]))); return r; };
w.run(+(process.argv[2] ?? 2) * 3600);
console.log(JSON.stringify(Object.fromEntries(Object.entries(w.mind(1).know).filter(([k]) => / 19/.test(k)))), JSON.stringify(Object.entries(w.mind(1).seen).filter(([k]) => /^o|19/.test(k))).slice(0, 700));
