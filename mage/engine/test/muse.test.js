// 떠오르는 것부터 따지고, 더 생각할 값이 없으면 그친다(2-mind/muse.js). 까닭을 뒤집은 짝으로 적는다
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
import { muse } from '../2-mind/muse.js';
import { compared } from '../2-mind/think.js';
import { laid } from './lives.js';
import { home } from './home.js';
import { man } from './kit.js';
import { ground } from './kit4.js';
import { load } from '../0-land/load.js';
const { known: K, truth: B } = load('brook'),
  RAW = fs.readFileSync(new URL('./lived.json', import.meta.url));
const go = (E, V, o) => {
  const seen = [];
  return { ...muse(E, (i) => (seen.push(i), V[i]), o), seen };
};
test('어림대로면 하나만 따지고 그친다. 따져 보니 어림보다 못하면 다음 것도 따진다. 온 것이 다 그만그만하고 어림이 큰 것뿐이면 더 많이 따진다', () => {
  ok.deepEqual(go([9, 8, 7, 1], [9, 8, 7, 1]).seen, [0]);
  const o = go([9, 8, 7, 1], [2, 7, 9, 1]);
  ok.deepEqual([o.seen, o.i], [[0, 1], 1]);
  /* 못 떠올린 더 나은 것(셋째의 9)은 모르는 채로 놓친다 */ ok.equal(o.v, 7);
  ok.ok(go([9, 8, 7, 6], [1, 1, 1, 1]).n > 2);
});
test('생각하는 동안 견디는 것이 클수록 덜 따진다. 거저면 끝까지 따진다', () => {
  const E = Array.from({ length: 20 }, (_, i) => 10 - i * 0.1),
    V = E.map((e, i) => 1 + i * 0.05),
    n = [0, 1, 4].map((least) => go(E, V, { least }).n);
  ok.ok(n[0] > n[1] && n[1] > n[2] && n[2] >= 1, n.join());
});
test('하던 일은 늘 따진다. 같은 것이 여럿이면 하나를 따져 보고 나머지도 그만큼일 줄 안다. 번호를 뒤집어도 고르는 것은 같다', () => {
  ok.deepEqual(go([9, 0.1], [9, 0.1], { first: [1] }).seen, [1, 0]);
  const same = go([9, 9, 9, 9, 5], [3, 3, 3, 3, 5], { like: ['가', '가', '가', '가', '나'] });
  ok.deepEqual(same.seen, [0, 4]);
  const E = [3, 9, 8, 7, 5],
    V = [3, 4, 6, 7, 2],
    back = (L) => [...L].reverse();
  ok.equal(go(E, V).v, go(back(E), back(V)).v);
});
// 한낮의 마당. 배고픈 이와 먹을 것들. 고를 때마다 { all 떠오를 만하던 것, n 따진 것, what 고른 것 }
const yard = ({ hunger, first, run = 1, add, body = {} }) => {
  const F = laid(first),
    names = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름', '오줌'],
    w = home([man(1, [0, 0, 0], { body: { hunger, thirst: 0, tired: 5, sleepy: 5, gut: 0, ...body } })], F.F, { ground: ground(), start: 12 * 3600, more: { kinds: Object.fromEntries(names.map((k) => [k, K.kinds[k]])), truth: B.kinds, top: { ...F.top, dung: '뒷거름', urine: '오줌' }, known: { lived: JSON.parse(RAW) } } }),
    L = [];
  for (let t = 0; t < run; t++) {
    if (t === add?.at) add.f(w);
    w.run(1);
    const c = compared.get(w.mind(1));
    if (c.t !== L.at(-1)?.t) L.push({ t: c.t, all: c.mused.all, n: c.mused.L.length, seen: c.mused.L.map((q) => q.key), what: w.mind(1).doing?.what, at: w.mind(1).doing?.key.at });
  }
  return { w, L };
};
const near = { kind: '마', at: { p: [1.2, 0, 0] } },
  many = [near, ...[4, 6, 8, 9, 10, 12].map((x) => ({ kind: '익은 마', at: { p: [-x, 0, 0] } }))];
test('배가 몹시 고프면 가까운 것 하나둘만 따지고 집는다', () => {
  const { L } = yard({ hunger: 90, first: many });
  ok.equal(L[0].what, 'hunger');
  ok.ok(L[0].n <= 3 && L[0].all > 12, JSON.stringify(L[0]));
});
test('먼 것으로 가는 길에 새것이 가까이 생기면 그리로 간다. 안 생기면 가던 데로 간다', () => {
  const to = (add) => yard({ hunger: 90, first: [{ kind: '마', at: { p: [7, 0, 0] } }], run: 12, add }).L.at(-1).at?.[0],
    [on, off] = [to({ at: 3, f: (w) => w.own.things.do.gain({ kind: '마', n: 1 }, { p: [5, 0, 1], q: [0, 0, 0, 1] }, 999) }), to()];
  ok.deepEqual([on, off], [10, 14]);
});
