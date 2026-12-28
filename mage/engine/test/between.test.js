// 두 점 사이에 무엇이 있나. 길에 걸린 것은 거르지 않고 다 나온다(docs/BIG.md 13, 0단계)
import test from 'node:test';
import ok from 'node:assert/strict';
import { man, rest, grip, go, world } from './kit.js';
import { scene, ground } from './kit4.js';
import { chance } from '../0-kernel/rand.js';
const near = (a, b, e = 1e-6) => ok.ok(Math.abs(a - b) <= e, `${a} ${b}`),
  cube = (h, mat = '돌', x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  kindsOf = (w, L) => L.map((o) => (o.k ? w.T.of(o.k).kind : '땅'));
test('큰 것도 작은 것도 산 몸도 매달린 것도 흙더미도 만나는 차례로 다 나온다. 두께와 1㎡의 무게는 지나는 길이만큼이다', () => {
  const w = scene([{ kind: '돌덩', at: { p: [-3, 0, 0] } }, { kind: '조약', at: { p: [-2, 0, 0] } }, { kind: '모래', n: 200, at: { p: [1, 0, 0] } }, { kind: '기둥', at: { p: [2, 0, 2] } }, { kind: '발', at: { hung: 3, p: [2, 0, 0], q: [0, 0, 0, 1] } }], { people: [man(1, [0, 0, 0])], plans: { 1: [[rest(1e6)]] }, more: { kinds: { 돌덩: cube([0.4, 0.4, 0.4]), 조약: cube([0.05, 0.1, 0.05]), 모래: { mat: '흙', flows: 1 }, 기둥: cube([0.1, 1, 0.1], '나무'), 발: cube([0.02, 1, 0.5], '나무', { fill: 0.3 }) }, mats: { 돌: { dens: 2500, hard: 1e8 } } } }),
    f = w.bench.from.between,
    L = f([-5, 0.1, 0], [5, 0.1, 0]);
  ok.deepEqual(kindsOf(w, L), ['돌덩', '조약', '사람', '모래', '발']);
  near(L[0].in, 1.6);
  near(L[0].thick, 0.8);
  /* 1㎡의 무게는 재질의 밀도 × 지나는 길이 × 찬 몫 */ near(L[1].thick, 0.1);
  near(L[1].kg, 0.1 * 2500);
  near(L[4].kg, 0.04 * 560 * 0.3);
  near(L[4].fill, 0.3);
  /* 비스듬히 지나면 그만큼 두껍다 */ const s = f([-5, 0.1, 0], [-1, 0.1, 0.3]).find((o) => w.T.of(o.k).kind === '돌덩');
  ok.ok(s.thick > 0.8 && s.thick < 0.81);
  /* 거꾸로 봐도 같은 것들이다 */ const R = f([5, 0.1, 0], [-5, 0.1, 0]);
  ok.deepEqual(kindsOf(w, R), kindsOf(w, L).reverse());
  R.reverse().forEach((o, i) => (near(o.thick, L[i].thick), near(10 - o.out, L[i].in)));
  /* 빼고 보기, 그치기, 멈춘 것만과 움직이는 것만 */ ok.ok(!kindsOf(w, f([-5, 0.1, 0], [5, 0.1, 0], { but: [w.k(1), L[0].k] })).some((n) => n === '사람' || n === '돌덩'));
  ok.equal(f([-5, 0.1, 0], [5, 0.1, 0], { until: () => true }).length, 1);
  /* 묻는 쪽의 눈이 못 가르는 것만 뺀다: 가까우면 작은 것도 남는다 */ ok.ok(!kindsOf(w, f([-7, 0.1, 0], [5, 0.1, 0], { least: 0.06 })).includes('조약') && kindsOf(w, f([-2.4, 0.1, 0], [5, 0.1, 0], { least: 0.06 })).includes('조약'));
});
test('움직이는 것과 손에 든 것도 걸린다. 비켜나면 없어지고, 멈춰 있는 것의 판은 그대로다', () => {
  const w = world([man(1, [0, 0, 0], { dir: [0, 1] }), man(2, [6, 0, 6])], [{ kind: '상', at: { p: [0, 0, 0.6] } }, { kind: '벽', at: { p: [6, 0, 0] } }], { 1: [[rest(3), go([0, 0, 0.1]), rest(5), go([0, 0, -6]), rest(1e6)]], 2: [[rest(1e6)]] }, {}),
    f = w.bench.from.between,
    see = (y = 1.2) => kindsOf(w, f([-3, y, w.at(1)[2]], [3, y, w.at(1)[2]]));
  w.run(1);
  ok.deepEqual(see(), ['사람']);
  w.run(12);
  /* 걷는 중 */ ok.equal(w.T.still(w.k(1)), false);
  const at = w.at(1);
  ok.deepEqual(kindsOf(w, f([at[0] - 1, 1, at[2]], [at[0] + 1, 1, at[2]])), ['사람']);
  ok.equal(f([at[0] - 1, 1, at[2]], [at[0] + 1, 1, at[2]], { only: 'still' }).length, 0);
  ok.equal(f([at[0] - 1, 1, at[2]], [at[0] + 1, 1, at[2]], { only: 'stir' }).length, 1);
  const was = f.changed();
  w.run(1);
  ok.equal(f.changed(), was);
  w.run(60);
  ok.deepEqual(kindsOf(w, f([-3, 1, 0], [3, 1, 0])), []);
  const h = world([man(1, [0, 0, 0], { dir: [0, 1] })], [{ kind: '자루', at: { p: [0, 0, 0.5] } }], { 1: [[grip([0, 0, 0.5], '자루'), rest(1e6)]] }, {});
  h.run(10);
  ok.ok(h.T.held(h.k(1)).length);
  const p = h.T.at(h.T.held(h.k(1))[0].k, 0).p;
  ok.ok(h.bench.from.between([p[0] - 1, p[1] + 0.2, p[2]], [p[0] + 1, p[1] + 0.2, p[2]]).some((o) => h.T.of(o.k).kind === '자루'));
});
test('땅도 걸린다. 언덕 너머는 언덕이 가리고, 언덕을 파내면 트인다', () => {
  const w = scene([], { people: [man(1, [-6, 0, -6])], plans: { 1: [[rest(1e6)]] }, ground: ground((x) => (Math.abs(x) < 1.5 ? 200 : 0)) }),
    f = w.bench.from.between,
    [a, b] = [[-5, 1, 0], [5, 1, 0]];
  ok.deepEqual(f(a, b).map((o) => o.k), [0]);
  ok.ok(Math.abs(f(a, b)[0].thick - 3) < 1.2, String(f(a, b)[0].thick));
  ok.equal(f([-5, 2.5, 0], [5, 2.5, 0]).length, 0);
  ok.ok(f(a, b)[0].kg > 1000);
});
test('칸으로 나눠 찾은 답이 하나하나 다 물은 답과 같고, 번호를 새로 매겨도 같다', () => {
  const r = (i, k) => chance(5, i, 0, '아무', k),
    kinds = Object.fromEntries(Array.from({ length: 12 }, (_, i) => ['것' + i, cube([0.05 + r(i, 1), 0.05 + r(i, 2), 0.05 + 2 * r(i, 3)], i % 2 ? '돌' : '나무')])),
    first = Array.from({ length: 60 }, (_, i) => ({ kind: '것' + (i % 12), at: { p: [r(i, 4) * 14 - 7, 0, r(i, 5) * 14 - 7], q: [0, Math.sqrt(1 - r(i, 6) * r(i, 6)), 0, r(i, 6)] } })),
    run = (salt) => {
      const w = world([man(1, [7.5, 0, 7.5])], first, { 1: [[rest(1e6)]] }, { salt, more: { kinds, mats: { 돌: { dens: 2500 } } } });
      return Array.from({ length: 400 }, (_, i) => {
        const a = [r(i, 10) * 14 - 7, r(i, 11) * 2.5, r(i, 12) * 14 - 7],
          b = [r(i, 13) * 14 - 7, r(i, 14) * 2.5, r(i, 15) * 14 - 7],
          L = w.bench.from.between(a, b),
          /* 다 물어본다: 잘게 끊은 점이 어느 상자에 드나 */ n = Math.sqrt(a.reduce((s, v, j) => s + (v - b[j]) * (v - b[j]), 0)),
          all = new Map();
        if (!salt && i < 60)
          for (const o of w.T.all())
            for (const x of w.T.boxes(o.k, 0)) {
              let c = 0;
              for (let q = 0.5; q < 2000; q++) {
                const p = a.map((v, j) => v + ((b[j] - v) * q) / 2000 - x.c[j]);
                if ([x.u, x.v, x.w].every((e, j) => Math.abs(e[0] * p[0] + e[1] * p[1] + e[2] * p[2]) < x.h[j])) c++;
              }
              if (c > 1) all.set(o.k, (c * n) / 2000);
            }
        if (!salt && i < 60) {
          for (const [k, thick] of all) ok.ok(Math.abs((L.find((o) => o.k === k)?.thick ?? 0) - thick) < 0.02, `${i} ${thick}`);
          for (const o of L) ok.ok(all.has(o.k) || o.thick < 0.02, `${i} ${o.thick}`);
        }
        return L.map((o) => [w.T.of(o.k).kind, o.in, o.out, o.kg]);
      });
    };
  ok.deepEqual(run(7), run(0));
});
