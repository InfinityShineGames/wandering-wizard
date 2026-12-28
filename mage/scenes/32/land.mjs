// 네 땅에서 처음부터 놓인 물건이 저절로 움직이나. 처음 자리에서 밑에 무엇이 얼마나 떨어져 있나를 함께 적는다
import { load } from '../../engine/0-land/load.js';
import { build } from '../../engine/3-run/build.js';
const name = process.argv[2], secs = +(process.argv[3] ?? 60);
const l = load(name), w = build(l, { seed: 1, people: [], minds: { born: (q) => ({ key: q.key }), receive: () => ({ look: 0, think: 0 }), judge: () => ({ acts: [{ act: { do: 'rest' }, for: 1e5 }] }) } });
const T = w.bench.own.things.read, f = w.bench.from, now = () => w.bench.own.time.read.now(), P0 = new Map();
for (const o of T.all()) if (o.at.p && !w.bench.own.bodies.read.of(o.k)) { const g = f.gap(o.k, T.boxes(o.k, now())); P0.set(o.k, { p: T.at(o.k, now()).p, kind: o.kind, on: o.at.on && T.of(o.at.on)?.kind, g, n: o.n, borne: !!f.borne(o.k), touch: f.touches(o.k).map((t) => [t.k ? T.of(t.k)?.kind : '땅', +t.n[1].toFixed(2), +t.d.toFixed(3)].join(':')).slice(0, 3) }); }
console.log(name, '물건', T.all().length, '놓인 것', P0.size, '이음', w.bench.own.joins.read.all().length, '처음부터 뜬 것(>3cm)', [...P0.values()].filter((x) => x.g === null || x.g > 0.03).length);
for (const x of [...P0.values()].filter((x) => x.g === null || x.g > 0.03).slice(0, 12)) console.log('  뜬 것', x.kind, x.p.map((v) => v.toFixed(2)).join(','), 'on', x.on, 'gap', x.g?.toFixed(3), 'borne', x.borne, x.touch.join(' '));
const t0 = Date.now();
for (let i = 0; i < secs && Date.now() - t0 < 40000; i += 10) w.run(10);
console.log('돌린 초', now(), '벽시계', Date.now() - t0);
let c = 0;
for (const [k, x] of P0) { const o = T.of(k); if (!o) { if (c++ < 25) console.log('  없어짐', x.kind, x.p.map((v) => v.toFixed(2)).join(',')); continue; } const p = T.at(k, now()).p, d = Math.hypot(...p.map((v, i) => v - x.p[i])); if (d > 0.03) { if (c++ < 25) console.log('  움직임', x.kind, x.p.map((v) => v.toFixed(2)).join(','), '→', p.map((v) => v.toFixed(2)).join(','), 'on', x.on, '틈', x.g?.toFixed(3), x.touch.join(' ')); } }
console.log('움직인 수', c, '이음', w.bench.own.joins.read.all().length);
