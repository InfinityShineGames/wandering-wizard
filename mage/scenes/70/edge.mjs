// 검토 70: 땅의 끝을 넘는 것. 담긴 것 · 얹힌 것 · 탄 사람 · 높은 데서 넘어간 몸 · 아주 높은 데서 떨어진 몸
import { scene, ground } from '../../engine/test/kit4.js';
import { man, rest, pose } from '../../engine/test/kit.js';
import { ground as brook } from '../../engine/test/kit4.js';
const only = process.argv[2] ?? '', T = {};
const say = (n, f) => { if (only && n !== only) return; try { console.log(`[${n}]`, f()); } catch (e) { console.log(`[${n}] 세계가 선다:`, e.message.slice(0, 260)); } };
const sum = (w) => { const m = {}; for (const o of w.T.all()) if (!w.own.bodies.read.of(o.k)) { const p = w.T.at(o.k, w.own.time.read.now()).p; (m[o.kind] ??= []).push(`${o.n.toFixed ? +o.n.toFixed(3) : o.n}@${p.map((v) => +v.toFixed(2))}`); } return JSON.stringify(m); };
const H = (w) => w.own.ground.read.half;
// 끝 쪽으로 던진다
const fling = (w, k, v) => { const o = w.T.of(k), t = w.own.time.read.now(), p = w.T.at(k, t); w.bench.sub.submit([['things.move', k, o.n, o.at, { way: [p.p], from: t, v: 0, end: t + 1, q: p.q, falls: 1, go: { v, w: [0, 0, 0] } }]], 0); };
say('담긴것', () => {
  const w = scene([{ kind: '바구니', at: { p: [7.5, 0, 0] } }], {}), b = w.find('바구니').k;
  w.bench.sub.submit([['things.gain', { kind: '돌', n: 1 }, { in: b }, '재어 봄']], 0);
  w.run(2); const before = sum(w), g0 = w.own.ground.read.total(), u0 = w.T.total(); fling(w, b, [4, 2, 0]); w.run(60);
  return `앞 ${before} 뒤 ${sum(w)} | 물건 ${(w.T.total() - u0).toFixed(3)}kg 땅의 물 ${(w.own.ground.read.total() - g0).toFixed(3)}kg 나간 것 ${JSON.stringify(w.out())}`;
});
say('물담긴것', () => {
  const w = scene([{ kind: '양동이', at: { p: [7.5, 0, 0] } }], {}), b = w.find('양동이').k;
  w.bench.sub.submit([['things.gain', { kind: '물', n: 5 }, { in: b }, '재어 봄']], 0);
  w.run(2); const before = sum(w), g0 = w.own.ground.read.total(), u0 = w.T.total(); fling(w, b, [4, 2, 0]); w.run(60);
  return `앞 ${before} 뒤 ${sum(w)} | 물건 ${(w.T.total() - u0).toFixed(3)}kg 땅의 물 ${(w.own.ground.read.total() - g0).toFixed(3)}kg 나간 것 ${JSON.stringify(w.out())}`;
});
for (const h of [3, 10, 20, 24, 26, 40]) say('높이' + h, () => {
  const w = scene([], { people: [man(1, [0, 0, 0])], plans: { 1: [[rest(1e6)]] } }), k = w.k(1);
  w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { p: [0, h, 0] }]], 0); w.run(30);
  const b = w.own.bodies.read.of(k); return `산가 ${b.alive} 상처 ${JSON.stringify(b.hurt ?? b.wounds ?? b.sore)} 자리 ${w.at(1).map((v) => +v.toFixed(2))}`;
});
for (const x of [0, 7]) say('던져진몸' + x, () => {
  const w = scene([], { people: [man(1, [x, 0, 0])], plans: { 1: [[rest(1e6)]] } }), k = w.k(1);
  w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { p: [x, 8, 0] }]], 0); fling(w, k, [6, 0, 0]); w.run(30);
  const b = w.own.bodies.read.of(k); return `산가 ${b.alive} 상처 ${JSON.stringify(b.hurt ?? b.wounds ?? b.sore)} 자리 ${w.at(1).map((v) => +v.toFixed(2))}`;
});
// 떠내려가는 쪽: 같은 바구니가 물에 떠서 끝을 넘는다
const RIVER = { rain: '물', waters: [{ kind: '물', top: -20, flows: [0, 0, 1], runs: Array.from({ length: 32 }, (_, j) => [j * 32 + 18, 8]) }] },
  STREAM = { ground: { stream: { q: 3, slope: 0.0004, rough: 0.04, plain: 0.07, m2: 1e6, keep: 5, lag: 0.02, bears: { deep: 1.15, fast: 0.8, both: 0.8 } } } },
  river = () => ground((x) => (x > 1 && x < 5 ? -150 : 0), (x) => (x > 1 && x < 5 ? 130 : 0), RIVER);
say('떠내려간담긴것', () => {
  const w = scene([{ kind: '바구니', at: { p: [3, -0.3, 0] } }], { ground: river(), more: STREAM }), b = w.find('바구니').k;
  w.bench.sub.submit([['things.gain', { kind: '짚단', n: 0.05 }, { in: b }, '재어 봄']], 0);
  const before = sum(w); w.run(400);
  return `앞 ${before} 뒤 ${sum(w)} 나간 것 ${JSON.stringify(w.out())}`;
});
for (const how of ['사람', '돌']) say('뗏목위' + how, () => {
  const kinds = { 뗏목: { mat: '나무', parts: [{ block: [0, 0.15, 0], h: [1.0, 0.15, 1.2] }] } },
    w = scene([{ kind: '뗏목', at: { p: [3, -0.4, 0] } }], { ground: river(), more: { ...STREAM, kinds }, people: how === '사람' ? [man(1, [-3, 0, 0])] : [], plans: { 1: [[rest(1e6)]] } }),
    b = w.find('뗏목').k, t = w.own.time.read.now();
  if (how === '사람') w.bench.sub.submit([['things.move', w.k(1), 1, w.T.of(w.k(1)).at, { on: b, p: [0, 0.3, 0] }]], 0);
  else w.bench.sub.submit([['things.gain', { kind: '돌', n: 1 }, { on: b, p: [0, 0.3, 0] }, '재어 봄']], 0);
  const L = [];
  for (let i = 0; i < 12; i++) { w.run(60); L.push((how === '사람' ? w.at(1) : w.find('돌') ? w.T.at(w.find('돌').k, w.own.time.read.now()).p : ['없음']).map((v) => (v.toFixed ? +v.toFixed(1) : v)).join(',') + (w.find('뗏목') ? '' : '(뗏목 없음)')); }
  return L.join(' | ');
});
export { scene, brook, ground, man, rest, pose, sum };
