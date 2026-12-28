import * as l from './lib.mjs';
const { drop, broke, all, Q, water, dug, at, L, man, rest, world, block, tub } = l;
const T0 = Date.now();
const line = (n, f) => { let s; try { s = f(); } catch (e) { s = '멈춤 ' + (e.stack ?? '').slice(0, 700); } console.log(n, typeof s === 'string' ? s : JSON.stringify(s), ((Date.now() - T0) / 1000).toFixed(0) + 's'); };
const r = (v) => Math.round(v * 1000) / 1000;
const wsum = (w) => r(water(w) + w.T.all().reduce((s, o) => s + (o.s.wet ? w.T.kg(o.k) - w.T.kg(o.k, 0) * 0 : 0) * 0, 0));
// 세계가 멈추는 장면
const multi = (n, { ground, people, first = [], h = 3, kind = '솥', p = [0, 0], fill = 2 } = {}) => {
  const P = people ?? [man(1, [-6, 0, -6])], F = [...first];
  for (let i = 0; i < n; i++) { F.push({ kind, at: { p: [5 - (i % 5), 0, 6 - Math.floor(i / 5)] } }); if (fill && kind === '솥') F.push({ kind: '물', n: fill, at: { in: F.length - 1 } }); }
  const w = world(P, F, Object.fromEntries(P.map((o) => [o.key, [[rest(9999)]]])), { more: l.bring(['솥', '물', '요강'], { 다리: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [1, 0.05, 4] }] }, 큰통: { mat: '나무', parts: tub([0.45, 0.3, 0.45], 0.02) } }), ground: ground ?? { rain: '물' } });
  all(w, kind).slice(-n).forEach((o, i) => l.loose(w, o, [p[0] + (i % 3) * 0.12, h + i * 0.35, p[1] + (i % 2) * 0.1], i % 2 ? Q.edge : Q.flat));
  const a = w.save(); w.run(3); const s = w.save(); w.run(5);
  const w2 = world(P, F, Object.fromEntries(P.map((o) => [o.key, [[rest(9999)]]])), { more: l.bring(['솥', '물', '요강'], { 다리: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [1, 0.05, 4] }] }, 큰통: { mat: '나무', parts: tub([0.45, 0.3, 0.45], 0.02) } }), ground: ground ?? { rain: '물' }, saved: s }); w2.run(5);
  const A = JSON.stringify(w.save().own ?? w.save()), B = JSON.stringify(w2.save().own ?? w2.save());
  return { 조각: all(w, kind).length, 물: r(water(w)), 흙: dug(w).map(r), 이은것: A === B ? '같다' : '다르다 ' + (() => { let i = 0; while (A[i] === B[i]) i++; return A.slice(i - 60, i + 40) + ' | ' + B.slice(i - 10, i + 40); })() };
};


if (!process.argv[2] || process.argv[2] === "끝") line('못에 둘', () => multi(2, { ground: l.pond(1), h: 3 }));
if (!process.argv[2] || process.argv[2] === "끝") line('못가에 둘', () => multi(2, { ground: l.pond(1), h: 3, p: [3, 0] }));
if (!process.argv[2] || process.argv[2] === "끝") line('땅 끝에 둘', () => multi(2, { h: 3, p: [7.8, 0] }));
if (!process.argv[2] || process.argv[2] === "끝") line('땅 끝에 큰돌', () => multi(3, { h: 8, p: [7.7, 7.7], kind: '큰돌' }));
if (!process.argv[2] || process.argv[2] === "끝") line('땅 끝까지 못에 큰돌', () => multi(3, { h: 8, p: [7.4, 7.4], kind: '큰돌', ground: l.pond(1, 9) }));
if (!process.argv[2] || process.argv[2] === "끝") line('다리 위로 큰돌', () => multi(2, { h: 5, kind: '큰돌', ground: l.pond(1), first: [{ kind: '다리', at: { p: [0, 0, 0] } }] }));
if (!process.argv[2] || process.argv[2] === "끝") line('통 속으로 셋', () => multi(3, { h: 2, first: [{ kind: '큰통', at: { p: [0, 0, 0] } }] }));
if (+process.argv[2]) { const n = +process.argv[2]; line('솥 ' + n + '개 겹쳐', () => multi(n, { fill: +(process.argv[3] ?? 2) })); }
