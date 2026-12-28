// @kind 까닭을 뒤집은 짝: 섞으면 성분도 물도 열도 탄 것도 썩은 것도 kg과 J로 더해진다. 붓든 이기든, 얼마를 섞든, 빻은 만큼이 다르든 같다. 이긴 것은 붙은 힘이 버티는 높이로 선다
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, live } from './yard.js';
import { manure, meal } from '../0-kernel/stuff.js';
const near = (a, b, e, say = '') => ok.ok(Math.abs(a - b) <= e, `${say} ${a} ${b}`);
const AIR = { day: 20, night: 20, rain: 0 },
  made = (first, land = 'hill', o = {}) => live(yard(land, { air: AIR, ...o, first }), { plans: {} });
// 세계에 든 것을 모두 더한다 { kg, 물 L, 열 J, 먹을 힘 kcal(든 것과 삭는 것), 앓게 하는 만큼, 질소, 그 가운데 풀려난 것 }. 그릇은 뺀다
const all = (w) => {
  const T = w.T,
    Z = { kg: 0, L: 0, J: 0, kcal: 0, eats: 0, harm: 0, N: 0, freed: 0 };
  for (const o of T.all()) {
    if (o.kind === '대야') continue;
    const m = T.mix(o),
      u = o.n * T.form(o.k).kg * (1 - (o.s.burnt ?? 0)),
      b = u * (1 - (o.s.rot ?? 0));
    Z.kg += T.kg(o.k);
    Z.L += T.own(o.k) + (o.s.wet ?? 0) * T.sips(o.k);
    Z.J += T.warmth(o.k) * ((o.s.heat ?? 20) - 20);
    for (const [x, q] of m.rows) Z.kcal += b * x * (q.kcal ?? 0) * (1 - (o.s.spent ?? 0));
    const free = manure(m, { ...o.s, burnt: 0 });
    Z.freed += u * free;
    Z.N += u * free + b * m.rich;
    const e = meal(m, o.s);
    Z.eats += e.kcal * o.n * T.form(o.k).kg;
    Z.harm += e.taint * o.n * T.form(o.k).kg;
  }
  return Z;
};
const same = (a, b, say) => {
  for (const [k, e] of Object.entries({ kg: 1e-9, L: 1e-9, J: 1e-3, kcal: 1e-6, /* 속도 다르고 빼 먹힌 만큼도 다른 둘은 날로 삭는 몫이 조금 어긋난다 */ eats: 1e-6 + 5e-3 * a.eats, harm: 1e-9, N: 1e-9, freed: 1e-9 })) near(b[k], a[k], e, say + ' ' + k);
};
const OF = { 물: 0.45, 전분: 0.4, 단백질: 0.1, 섬유: 0.05 },
  HEAPS = [
    {},
    { fine: 126700 },
    { fine: 60000, wet: 0.3 },
    { wet: 1, heat: 80 },
    { fine: 126700, sere: 0.8, heat: 60 },
    { rot: 0.6, heat: 5 },
    { burnt: 0.4, rot: 0.2, wet: 0.7 },
    { rot: 1, sere: 0.5 },
    { spent: 0.5, set: 1 },
    { rot: 0.5, set: 1 },
    { set: 0.6, burnt: 0.3, spent: 0.2 },
  ];
test('부으면 저마다 지닌 것이 그대로 더해진다', () => {
  const w = made([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '대야', at: { p: [3, 0, 0] } }]),
    D = w.own.things.do,
    [to, from] = w.all('대야').map((o) => o.k);
  let no = 9e6;
  for (const a of HEAPS)
    for (const b of HEAPS)
      for (const [x, y, of] of [[1, 0.5, 0], [0.01, 5, OF], [6, 1, OF]]) {
        D.gain({ kind: '메밀', n: x, s: a, ...(of ? { of } : {}) }, { in: to }, no++);
        const k = D.gain({ kind: '메밀', n: y, s: b }, { in: from }, no++),
          was = all(w);
        w.bench.sub.submit([['things.move', k, y, { in: from }, { in: to }]], 0);
        const [o, ...rest] = w.all('메밀');
        ok.equal(rest.length, 0);
        same(was, all(w), JSON.stringify([a, b, x, y]));
        ok.ok(!(o.s.wet > 1));
        D.lose(o.k, o.n);
      }
});
test('붓는 차례를 바꿔도 같다', () => {
  const run = (L) => {
    const w = made([{ kind: '대야', at: { p: [0, 0, 0] } }, ...L.map(([n, s], i) => ({ kind: '메밀', n, at: { p: [3 + i, 0, 0] }, s }))]),
      pot = w.all('대야')[0].k;
    for (const [n] of L) for (const o of w.all('메밀')) if (o.at.p && Math.abs(o.n - n) < 1e-9) w.bench.sub.submit([['things.move', o.k, o.n, o.at, { in: pot }]], 0);
    return w.all('메밀')[0];
  };
  const L = [[1, { wet: 0.5, heat: 50 }], [2, { fine: 90000, rot: 0.3 }]],
    a = run(L),
    b = run(L.slice().reverse());
  ok.deepEqual([a.n, a.s], [b.n, b.s]);
});
test('치대어 물을 먹인 것은 가루와 물을 더한 것이다. 물이 뜨거우면 덩이도 그만큼 뜨겁고, 가루가 많으면 먹을 힘도 많다', () => {
  const run = (n, water, heat, s = { fine: 126700 }) => {
    const w = made([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '메밀', n, at: { in: 0 }, s }, { kind: '샘물', n: water, at: { in: 0 }, s: { heat } }]),
      was = all(w);
    w.bench.sub.submit([['things.turn', w.all('메밀')[0].k, { work: { knead: 3e4 * n } }]], 0);
    w.run(1);
    const o = w.all('메밀')[0];
    ok.ok(o.shape, '덩이로 섰다');
    same(was, all(w), JSON.stringify([n, water, heat]));
    return [w.T.mix(o).rows.reduce((v, [x, q]) => v + x * (q.kcal ?? 0), 0) * w.T.kg(o.k), o.s.heat];
  };
  const [cold, hot] = [run(1.2, 0.5, 20), run(1.2, 0.5, 95)];
  ok.ok(hot[1] > cold[1] + 25, `${cold} ${hot}`);
  ok.ok(run(3.95, 1.05, 20)[0] > 1.25 * run(3.1, 1.9, 20)[0]);
  for (const s of [{ fine: 126700, rot: 0.5 }, { fine: 126700, burnt: 0.3 }, { fine: 126700, sere: 0.9 }, { fine: 126700, wet: 0.4 }]) run(1.2, 0.5, 60, s);
});
test('이긴 것은 양이 많다고 도로 흩어지지 않는다. 제 무게를 못 이긴 만큼 낮게 퍼진다', () => {
  const run = (kg, J = 2e4) => {
    const w = made([{ kind: '흙', n: kg, at: { p: [0, 0, 0] }, s: { wet: 0.85 } }], 'sky');
    w.bench.sub.submit([['things.turn', w.all('흙')[0].k, { work: { knead: J * kg } }]], 0);
    w.run(1);
    const o = w.all('흙')[0];
    return { lump: !!o.shape, high: w.T.form(o.k).hi[1], wide: w.T.form(o.k).wide, hard: w.T.firm(o.k) };
  };
  const L = [1, 5, 9, 11, 30, 90].map((kg) => run(kg)),
    say = JSON.stringify(L);
  ok.ok(L.every((o) => o.lump), say);
  for (const o of L) near(o.hard, L[0].hard, 1, say);
  /* 작은 것은 제 키로 서고, 큰 것은 높이가 멎고 옆으로 퍼진다 */ ok.ok(L[1].high > 1.5 * L[0].high && L[5].high < 1.05 * L[3].high && L[5].wide > 2 * L[3].wide, say);
  /* 거의 안 치댄 것은 흩어진 그대로이고, 알갱이만큼 단단하다가 붙은 만큼 물러진다 */ const few = [0, 100, 300, 1000].map((J) => run(2, J));
  ok.ok(!few[1].lump && few.every((o, i) => !i || o.hard < few[i - 1].hard), JSON.stringify(few));
});
test('다 썩으면 얼마가 남나는 성분에서 나오고, 얼마나 빨리 썩나는 따로다. 나무도 끝에는 삭는다', () => {
  const run = (kind, k = 1) => {
    const L = yard('hill', { air: AIR, first: [{ kind, at: { p: [0, 0, 0] }, s: { rot: 1 } }, { kind, at: { p: [3, 0, 0] } }] });
    L.truth = { ...L.truth, stuff: Object.fromEntries(Object.entries(L.truth.stuff).map(([n, q]) => [n, q.feeds ? { ...q, feeds: q.feeds * k } : q])) };
    const w = live(L, { plans: {} }),
      [a, b] = w.all(kind),
      dry = (o) => w.T.kg(o.k) - w.T.own(o.k);
    return dry(a) / dry(b);
  };
  for (const kind of ['장작', '짚', '빵', '메밀'].filter((k) => yard('hill').known.kinds[k])) {
    const v = [0.1, 1, 10].map((k) => run(kind, k));
    ok.ok(v[0] > 0.25 && v[0] < 0.4 && v.every((x) => Math.abs(x - v[0]) < 1e-9), kind + ' ' + v);
  }
});
test('덩이 곁의 물은 조금이든 많든 이기면 다 덩이의 물이 된다', () => {
  for (const water of [0.02, 0.06, 0.15, 0.4]) {
    const w = made([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '메밀', n: 2.4, at: { in: 0 }, s: { fine: 126700 } }, { kind: '샘물', n: 1, at: { in: 0 } }]),
      give = (J) => (w.bench.sub.submit([['things.turn', w.all('메밀')[0].k, { work: { knead: J } }]], 0), w.run(1));
    give(4e4);
    ok.ok(w.all('메밀')[0].shape);
    w.bench.sub.submit([['things.gain', { kind: '샘물', n: water, s: { heat: 70 } }, w.all('메밀')[0].at, '하늘이 내림']], 0);
    const was = all(w);
    give(2e4);
    same(was, all(w), '곁의 물 ' + water);
  }
});
test('땅에 쏟은 것도 벌써 있던 더미 위면 한 더미가 된다. 멀리 쏟으면 저마다의 더미다', () => {
  const run = (d, on) => {
    const w = made([{ kind: '흙', n: 0.7, at: { p: [0, 0, 0] }, s: { heat: 60 } }, { kind: '흙', n: 0.3, at: { p: [4, 0, 0] }, s: { wet: 0.8 } }, { kind: '재', n: 0.5, at: { p: [0, 0, 0.02] } }], 'sky'),
      was = all(w),
      o = w.all('흙').find((q) => q.n < 0.5);
    w.bench.sub.submit([['things.move', o.k, o.n, o.at, { p: [d, 0, 0] }]], 0);
    same(was, all(w), '더미 ' + d);
    return w.all('흙').map((q) => [Math.round(q.n * 10) / 10, Math.round(q.at.p[0] * 100) / 100]);
  };
  ok.deepEqual(run(0), [[1, 0]]);
  ok.deepEqual(run(0.05), [[1, 0.02]]);
  ok.equal(run(1).length, 2);
});
test('물이 두 가지여도 다 함께 먹는다', () => {
  const w = made([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '밀', n: 1.2, at: { in: 0 }, s: { fine: 126700 } }, { kind: '물', n: 0.3, at: { in: 0 } }, { kind: '강물', n: 0.2, at: { in: 0 }, s: { heat: 80 } }], 'river', { kinds: { 밀: [{ mat: '낟알', flows: 1 }, { of: { 물: 0.12, 전분: 0.65, 섬유: 0.1, 단백질: 0.13 }, grain: 0.003 }], 물: [{ mat: '물', flows: 1 }, {}] } }),
    was = all(w);
  w.bench.sub.submit([['things.turn', w.all('밀')[0].k, { work: { knead: 4e4 } }]], 0);
  w.run(1);
  ok.ok(w.all('밀')[0].shape && !w.all('물').length && !w.all('강물').length, JSON.stringify(w.T.all().map((o) => [o.kind, o.n])));
  same(was, all(w), '두 물');
});
test('떨어진 것도 벌써 있던 더미에 섞인다. 사이에 더미보다 높은 벽이 서 있으면 저마다의 더미고, 낮은 턱은 넘는다', () => {
  const fall = (heap, n) => {
    const w = made([{ kind: '흙', n: heap, at: { p: [0, 0, 0] } }, { kind: '흙', n, at: { p: [0.02, 0.5, 0] } }], 'sky'),
      was = all(w);
    w.run(10);
    const Z = all(w);
    ok.ok(Math.abs(Z.kg - was.kg) < 1e-6, `${heap} ${n}`);
    return w.all('흙').length;
  };
  /* 작은 것이 큰 것에 떨어지든 큰 것이 작은 것에 떨어지든 */ ok.deepEqual([fall(1, 0.5), fall(1, 1), fall(1, 3)], [1, 1, 1]);
  const over = (high) => {
    const w = made([{ kind: '벽', at: { p: [0, 0, 0] } }], 'sky', { kinds: { 벽: [{ mat: '돌', parts: [{ block: [0, high / 2, 0], h: [0.01, high / 2, 0.5] }] }, {}] } });
    for (const x of [-0.05, 0.05]) w.bench.sub.submit([['things.gain', { kind: '흙', n: 6, s: {} }, { p: [x, 0, 0] }, '하늘이 내림']], 0);
    return w.all('흙').map((o) => [o.n, Math.round(o.at.p[0] * 100) / 100]);
  };
  ok.deepEqual(over(0.6).sort((a, b) => a[1] - b[1]), [[6, -0.05], [6, 0.05]]);
  ok.deepEqual(over(0.01), [[12, 0]]);
});
