// 검토 76. 하루의 끝(06:00)을 열어, 침대에 왜 못 눕는지 본다. node scenes/76/bed.mjs /tmp/r76/day.json.save
import fs from 'node:fs'; import zlib from 'node:zlib';
import { yard } from '../tmp/kit.mjs';
const old = JSON.parse(zlib.gunzipSync(fs.readFileSync(process.argv[2]))), w = yard({ n: 12, H: 0, h: 6, saved: old.world, x: 5, pick: ['디딤나무'], who: { nature: { 성미: 0.3 }, clad: [{ kind: '옷' }] }, more: [{ kind: '디딤나무', at: { p: [-0.8, 0, 2] } }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ kind: '나뭇가지', at: { p: [-1.2 + i * 0.25, 0, -2] } }))] });
const T = w.own.things.read, t = w.own.time.read.now(), k = w.k(1), U = w.bench.from.under, S = w.bench.from.up(k, 'lie'), r = (v) => v.map((x) => +x.toFixed(2)).join();
for (const o of T.all()) if (/침대|디딤나무|양동이/.test(o.kind)) console.log(o.kind, JSON.stringify(o.at).slice(0, 140), '높이', Math.max(...T.boxes(o.k, t).map((b) => b.c[1] + b.e[1])).toFixed(2));
console.log('사람', r(T.at(k, t).p), T.pose(k));
const bed = T.all().find((o) => o.kind === '침대'), q0 = T.at(bed.k, t).q;
for (const [p, y] of [[[-3, 2], 0.42], [[-3, 2], 0.9], [[-3, 2], 1.2], [[-3, 2.4], 0.9], [[-3, 1.6], 0.9]]) for (const [n, q] of [['침대 결로', q0], ['가로로', [0, 0.7071, 0, 0.7071]]]) { const a = U.at(k, S[0], [p[0], y, p[1]], q); console.log(`${p} 높이 ${y} ${n}:`, a ? `몸 밑 ${a.y?.toFixed(2)} 얹힘 ${a.holds} 낀 만큼 ${a.laps.toFixed(3)}(받아 주는 ${U.SQUEEZE}) 자리를 차지한 것 ${a.into.map((i) => T.of(i).kind)}` : '받치는 것 없음'); }
// 덮으려고 가져온 디딤나무가 침대 위에 남아 있으면
const lg = T.all().find((o) => o.kind === '디딤나무'); w.bench.sub.submit([['things.move', lg.k, 1, lg.at, { on: bed.k, p: [-3, 0.41, 2], q: [0, 0.7071, 0, 0.7071] }]], 0); w.run(2);
const t2 = w.own.time.read.now(); console.log('침대 위의 디딤나무', JSON.stringify(T.of(lg.k).at).slice(0, 120), '무게', T.load(lg.k).toFixed(1), '이 사람이 들 수 있는', w.bench.from.lift(k).toFixed(1));
for (const y of [0.42, 0.9]) for (const x of [-3, -2.7, -3.3]) { const a = U.at(k, S[0], [x, y, 2], q0); console.log(`${x},2 높이 ${y}:`, a ? `몸 밑 ${a.y?.toFixed(2)} 얹힘 ${a.holds} 낀 만큼 ${a.laps.toFixed(3)} 자리를 차지한 것 ${a.into.map((i) => T.of(i).kind)}` : '받치는 것 없음'); }
