// 저장했다 잇기 · 번호 바꾸기: 비바람 치는 밤에 불 · 솥 · 달군 돌 · 누운 사람 · 덮은 것 · 웅덩이가 함께. node scenes/56/save.mjs [저장|번호]
import { world, man, rest, pose, go, grip } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const A = load('river').truth.sky,
  sky = { ...A, press: -18, damp: { ...A.damp, mean: A.damp.mean + 6 } };
const first = [
  { kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '가지', n: 4, at: { p: [0, 0.2, 0] } }, { kind: '화로', at: { p: [2, 0, 0] } },
  { kind: '가지', n: 3, at: { p: [-1.4, 0, 0] } }, { kind: '솥', at: { p: [-1.4, 0.17, 0] } }, { kind: '국', n: 1.2, at: { in: 4 } }, { kind: '물', n: 9, at: { in: 4 } },
  { kind: '돌', at: { p: [0.5, 0, 0.1] } }, { kind: '돌', at: { p: [0.6, 0, 1.45] } }, { kind: '짚단', at: { p: [0, 0, 1.5] } }, { kind: '저고리', at: { p: [0, 0.6, 1.5] } },
  { kind: '옷', at: { p: [1.5, 0, 1.5] } }, { kind: '빵', n: 2, at: { p: [-0.5, 0, 0.3] } }, { kind: '짚단', at: { p: [5.2, -0.3, 5.2] } }, { kind: '벽', at: { p: [0, 0, 3] } },
];
const G = () => ground((x, z) => (x > 4 && z > 4 ? -40 : x < -5 ? -12 : 0), (x, z) => (x > 4 && z > 4 ? 25 : 0));
const mk = (saved, salt) => world(
  [man(1, [0, 0.2, 1.5], { at: { p: [0, 0.2, 1.5] }, body: { hunger: 40, thirst: 30, tired: 80, sleepy: 95, gut: 0 } }), man(2, [1, 0, -1.2]), man(3, [5.5, -0.4, 5.5])],
  first,
  { 1: [[pose('lie', [0, 0.2, 1.5], [1, 0])], [rest(1e6)]], 2: [[go([1.2, 0, 0.6])], [grip([1.5, 0, 1.5], '옷')], [rest(4000)], [go([-1, 0, -1.5])], [rest(1e6)]], 3: [[pose('lie')], [rest(1e6)]] },
  { more: wild(null, { top: { sky, start: 86400 + 3600 }, ground: {} }), ground: G(), saved, salt });
const light = (w) => {
  const T = w.own.things, t = w.own.time.read.now();
  for (const o of T.read.all().filter((o) => (o.kind === '짚단' && Math.abs(o.at.p?.[2]) < 0.1) || (o.kind === '가지' && o.at.p?.[0] < -1))) { T.do.turn(o.k, { heat: 500 }); w.own.fire.do.light({ k: o.k, t }); }
  for (const o of T.read.all().filter((o) => o.kind === '돌')) T.do.turn(o.k, { heat: o.at.p[2] > 1 ? 70 : 300 });
};
const END = 9000, cuts = [7, 615, 1803, 2777, 5400, 7999];
const raw = (w) => { const s = w.save().own; return Object.fromEntries(Object.entries(s).map(([k, v]) => [k, JSON.stringify(v)])); };
// 번호를 떼고 자리와 상태만
const bare = (w) => { const T = w.T, t = w.own.time.read.now(), r = (v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v);
  return T.all().map((o) => JSON.stringify([o.kind, r(o.n), T.at(o.k, t).p.map(r), Object.keys(o.s).sort().map((k) => [k, r(o.s[k])])])).concat(w.own.bodies.read.all().map((b) => JSON.stringify([b.key, Object.entries(b.g).map(([k, v]) => [k, r(v)]), r(b.sick)]))).sort(); };
const what = process.argv[2] ?? '저장';
const a = mk(); light(a);
const kg = a.T.total() + a.own.ground.read.total();
let was = 0; const S = [];
for (const c of cuts) { a.run(c - was); was = c; if (what === '저장') S.push([c, a.save()]); const s = a.own.sky.read; console.log('때', c, '비', s.rain().toFixed(2), '바람', s.wind().toFixed(1), '기온', s.air(a.own.time.read.now()).toFixed(1), '추위', a.own.bodies.read.all().map((b) => b.g.cold.toFixed(1)).join(' '), 'spot', a.T.all().filter((o) => o.s.spot).length, '불', a.bench.from.burn.fires().length); }
a.run(END - was);
console.log('무게 어긋남', a.T.total() + a.own.ground.read.total() - kg - Object.values(a.bench.sub.outside()).reduce((x, y) => x + y, 0));
if (what === '저장') {
  const Z = raw(a);
  for (const [c, s] of S) { const b = mk(s); b.run(END - c); const Y = raw(b), D = Object.keys(Z).filter((k) => Z[k] !== Y[k]);
    console.log('이음', c, D.length ? '다름 ' + D.join(',') : '같음'); 
    for (const k of D.slice(0, 2)) { const [p, q] = [JSON.parse(Z[k]), JSON.parse(Y[k])]; if (Array.isArray(p)) p.map((x, i) => [x, q[i]]).filter(([x, y]) => JSON.stringify(x) !== JSON.stringify(y)).slice(0, 3).forEach(([x, y]) => console.log('  ', JSON.stringify(x)?.slice(0, 260), '\n   ', JSON.stringify(y)?.slice(0, 260))); } }
} else {
  const Z = bare(a);
  for (const salt of [7, 8, 9]) { const b = mk(null, salt); light(b); b.run(END); const Y = bare(b), D = Z.filter((x) => !Y.includes(x)), E = Y.filter((x) => !Z.includes(x)); console.log('번호', salt, D.length ? '다름 ' + D.length : '같음'); D.slice(0, 3).forEach((x, i) => console.log('  ', x.slice(0, 260), '\n   ', E[i]?.slice(0, 260))); }
}
