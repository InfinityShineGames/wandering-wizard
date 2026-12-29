// 숯불: 타는 온도와 내는 빛
import { r } from '../laws/경우/lib.mjs';
import { L, light, all } from '../laws/경우/13-빛.mjs';
import { man, rest } from '../../engine/test/kit.js';
for (const n of [1, 5]) for (const kind of ['숯', '가지']) { const w = L(Array.from({ length: n }, (_, i) => ({ kind, at: { p: [0, 0, i * 0.12] } })), [man(1, [0, 0, -6])], { 1: [[rest(9999)]] }, { h: 1, sky: { wind: 0.5, cover: 1, damp: 3, air: { day: 15, night: 15 } } }); for (let i = 0; i < n; i++) light(w, kind, i); const R = []; for (const s of [70, 600, 1800]) { w.run(s); const t = w.own.time.read.now(), p = w.at(1), o = all(w, kind)[0]; R.push(o && [r(o.s.heat), 'lux', r(w.bench.from.see.lit([0.3, 0.1, 0], t)), all(w, kind).map((q) => +!!w.bench.from.see.sees([p[0], p[1] + 1.55, p[2]], q.k, t, w.k(1))).join(''), 'lamps', w.bench.from.light.lamps().slice(0, 2).map((l) => [r(l.lm), r(l.A)])]); } console.log(n, kind, JSON.stringify(R)); }
