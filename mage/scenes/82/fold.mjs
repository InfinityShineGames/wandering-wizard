// 접은 길을 뒤에 다시 가나. 배고픈 이가 서 있는 데서 먹을 것 쪽으로 다섯 번 못 뗀 기억을 넣고(짐 탓이든 미끄러움 탓이든 까닭은 벌써 없다), 넣지 않은 짝과 견준다. node scenes/82/fold.mjs
import { yard } from '../tmp/kit.mjs';
const O = { n: 12, food: ['익은 마', '익은 마'], h: 10, H: 0, who: { p: [0, 0, 2.2], at: {}, nature: { 성미: 0.3 }, body: { hunger: 80 } } };
const base = yard(O), S0 = JSON.stringify(base.save());
const find = (o) => (o && typeof o === 'object' ? (Array.isArray(o.jams) ? [o] : Object.values(o).flatMap(find)) : []);
const run = (name, jams) => {
  const S = JSON.parse(S0), M = find(S); for (const m of M) m.jams = jams(m);
  const w = yard({ ...O, saved: S }), T = w.own.things.read, k = w.k(1), P = () => T.at(k, w.own.time.read.now()).p; const a = P(); let off = null, ate = null, first = null;
  for (let s = 1; s <= 5400 && ate === null; s++) { w.run(1); const p = P(); if (off === null && Math.hypot(p[0] - a[0], p[2] - a[2]) > 0.5) { off = s; first = p.map((v) => v.toFixed(1)).join(); } if (w.did(1).some((d) => d.do === 'gulp' && d.n > 0)) ate = s; }
  console.log(name, '| 마음', M.length, '| 발 뗀 초', off, first, '| 먹은 초', ate, '| 한 일', w.did(1).slice(0, 6).map((d) => (d.how ?? d.act.pose ?? d.do) + (d.no ? '안됨' : '')).join(' '));
};
run('없음', () => []);
const dirs = (n, L) => (m) => L.map((u) => ({ p: [0, 0, 2.2], u, n, t: m.t }));
run('먹을 것 쪽 한 쪽 접힘', dirs(5, [[0, 1]]));
run('두 번만 막힘', dirs(2, [[0, 1]]));
run('네 쪽 다 접힘', dirs(5, [[0, 1], [1, 0], [0, -1], [-1, 0]]));
process.exit();
