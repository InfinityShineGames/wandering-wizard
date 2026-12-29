// 올과 가닥: 비벼 꼬면 가닥이 되고, 굵기는 비비는 힘이, 버티는 힘은 굵기와 올의 세기가 정한다. 끈이라는 이름은 어디서도 묻지 않는다
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, one, live } from './yard.js';
import { load } from '../0-land/load.js';
import { stretch, twine } from '../0-kernel/yarn.js';
const rub = (like, size = 1, p = [0, 0, 0]) => ({ act: { do: 'force', with: null, on: { p, like }, dir: [0, 0, -1], size } }),
  rest = (n) => ({ act: { do: 'rest' }, for: n });
const give = (w, kind, work) => w.bench.sub.submit([['things.turn', w.all(kind)[0].k, { work }]], 0, '대역');
const near = (a, b, e, m = '') => ok.ok(Math.abs(a - b) <= e, `${a} ${b} ${m}`);
test('어느 땅의 어떤 풀이든 비벼 꼬면 가닥이 되고, 무게가 그대로다. 나무는 안 꼬인다. 천은 벌써 짜여 있어 도로 펴진다', () => {
  const run = (land, kind, K) => {
    const w = live(yard(land, { ...(K ? { kinds: K } : {}), first: [{ kind, n: 2, at: { p: [0, 0, 0] } }], people: [one(1, [0, 0, 0.7], { dir: [0, -1], skill: { '끈 꼬기': 1 } })] }), { plans: { 1: [[{ ...rub(kind), for: 60 }, rest(9)]] } }),
      kg = w.kg();
    w.run(65);
    const o = w.all(kind)[0],
      key = Object.keys(o.s.work ?? {})[0];
    if (!key) return null;
    const loose = w.bench.from.strand(o.k);
    give(w, kind, { [key]: 1e7 });
    w.run(1);
    near(w.kg(), kg, 1e-6);
    ok.equal(w.many(kind), 2);
    const S = w.all(kind).map((x) => w.bench.from.strand(x.k));
    return [loose, S[0], S.length];
  };
  for (const [land, kind] of [['brook', '억새'], ['hill', '억새'], ['river', '갈대'], ['sky', '밀짚'], ['sky', '꽃'], ['river', '들꽃']]) {
    const [was, now] = run(land, kind);
    /* 일 분 비빈 것은 그만큼만 가닥이다. 굵기와 세기는 다 꼰 것과 같다 */ ok.ok(was.long > 0 && now.long > 3 * was.long && Math.abs(was.N / now.N - 1) < 0.01 && now.r < 0.01, `${kind} ${JSON.stringify([was, now])}`);
  }
  /* 이름만 다른 풀도 똑같다 */ const L = load('brook');
  ok.deepEqual(run('brook', '띠', { 띠: [L.known.kinds.억새, L.truth.kinds.억새] }), run('brook', '억새'));
  for (const [land, kind] of [['brook', '나뭇가지'], ['river', '삼실'], ['brook', '옷']]) ok.equal(run(land, kind), null, kind);
});
test('세게 비비면 굵고 짧게, 살살 비비면 가늘고 길게 꼬인다', () => {
  const run = (size) => {
    const w = live(yard('brook', { first: [{ kind: '억새', at: { p: [0, 0, 0] } }], people: [one(1, [0, 0, 0.7], { dir: [0, -1] })] }), { plans: { 1: [[{ ...rub('억새', size), for: 30 }, rest(9)]] } });
    w.run(35);
    give(w, '억새', { [Object.keys(w.all('억새')[0].s.work)[0]]: 1e7 });
    w.run(1);
    return w.bench.from.strand(w.all('억새')[0].k);
  };
  const [soft, hard] = [run(0.5), run(1)];
  ok.ok(hard.r > 1.3 * soft.r && hard.long < 0.6 * soft.long && hard.N > 1.8 * soft.N, JSON.stringify([soft, hard]));
});
test('버티는 힘은 굵기와 올의 세기에서 나온다. 이름을 바꿔도 그대로이고, 두 배 굵으면 네 배, 올이 반만 질기면 반이다', () => {
  const L = load('sky'),
    rope = structuredClone(L.known.kinds.끈),
    N = (K, M) => {
      const y = yard('sky', { kinds: { 새끼: [K, {}] }, first: [{ kind: '새끼', at: { p: [0, 0, 0] } }] }),
        w = live(M ? { ...y, truth: { ...y.truth, mats: { ...y.truth.mats, 꼰풀: M } } } : y, { plans: {} });
      return w.bench.from.strand(w.all('새끼')[0].k);
    },
    same = N(rope),
    M = L.truth.mats.꼰풀,
    fat = N({ ...rope, parts: [{ ...rope.parts[0], cord: 0.012 }] });
  /* 가닥이 끊기는 힘. 굵기 12mm의 풀로 꼰 끈 */ near(same.N, 950, 10);
  /* 올이 짧으면 덜 물린다 */ ok.ok(N({ ...rope, parts: [{ ...rope.parts[0], lay: 0.02 }] }).N < 0.7 * same.N);
  near(fat.N, 4 * same.N, 1);
  near(fat.long, same.long / 4, 1e-6);
  near(N(rope, { ...M, yarn: { ...M.yarn, pull: M.yarn.pull / 2 } }).N, same.N / 2, 1);
});
test('짠 천은 꿰매지 않아도 몸에 걸쳐진다. 넓이와 늘어짐이 정하고, 풀 다발은 걸쳐지지 않는다', () => {
  const run = (land, kind) => {
    const w = live(yard(land, { first: [{ kind, at: { p: [0, 0, 0] } }], people: [one(1, [0, 0, 0.6], { dir: [0, -1] })] }), { plans: { 1: [[{ act: { do: 'join', how: 'grip', what: { p: [0, 0, 0], like: kind }, n: 1 } }, { act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { worn: 1 } } }, rest(9)]] } });
    w.run(60);
    return w.T.worn(w.k(1)).length;
  };
  ok.deepEqual([run('river', '삼실'), run('sky', '옷감'), run('brook', '옷'), run('brook', '억새')], [1, 1, 1, 0]);
});
test('같은 다발을 몇 조각으로 적었든, 어디로 돌려 적었든 똑같이 꼬이고 똑같이 버틴다', () => {
  const L = load('brook'),
    K = L.known.kinds.억새,
    B = K.parts[0],
    cut = (n) => Array.from({ length: n }, (_, i) => ({ ...B, block: [0, B.block[1], B.h[2] * ((2 * i + 1) / n - 1)], h: [B.h[0], B.h[1], B.h[2] / n] })),
    /* 옆으로 넷 */ side = Array.from({ length: 4 }, (_, i) => ({ ...B, block: [B.h[0] * ((2 * i + 1) / 4 - 1), B.block[1], 0], h: [B.h[0] / 4, B.h[1], B.h[2]] })),
    /* 가로로 돌려 */ turn = [{ ...B, h: [B.h[2], B.h[1], B.h[0]] }],
    /* 비스듬히 */ slant = cut(2).map((p) => ({ ...p, block: [p.block[2] * 0.6, p.block[1], p.block[2] * 0.8], q: [0, 0.3162277660168379, 0, 0.9486832980505138] })),
    run = (parts, work) => {
      const w = live(yard('brook', { kinds: { 띠: [{ ...K, parts }, L.truth.kinds.억새] }, first: [{ kind: '띠', at: { p: [0, 0, 0] } }] }), { plans: {} }),
        t = w.bench.from.works.braid(w.all('띠')[0].k, { r: 0.006 });
      give(w, '띠', { [t.key]: t.J * work });
      w.run(1);
      return w.bench.from.strand(w.all('띠')[0].k);
    };
  for (const work of [0.5, 1]) {
    const a = run(cut(1), work);
    ok.ok(a.N > 100, JSON.stringify(a));
    for (const parts of [cut(2), cut(4), cut(40), side, turn, slant]) {
      const b = run(parts, work);
      for (const x of ['r', 'long', 'N']) near(b[x], a[x], 1e-6 * a[x], work + ' ' + x);
    }
  }
});
test('꼰 만큼이 가닥이다. 반을 꼬면 반 길이가 나오고 거의 다 꼬면 거의 다 나온다. 감아서 버티는 힘을 다 합치면 한 일을 따라 이어져 는다', () => {
  const run = (part) => {
      const w = live(yard('brook', { first: [{ kind: '억새', at: { p: [0, 0, 0] } }] }), { plans: {} }),
        t = w.bench.from.works.braid(w.all('억새')[0].k, { r: 0.006 });
      if (part) give(w, '억새', { [t.key]: t.J * part });
      w.run(1);
      const s = w.bench.from.strand(w.all('억새')[0].k);
      return { ...s, all: s.N * s.long };
    },
    P = [0, 0.01, 0.25, 0.5, 0.75, 0.99, 1],
    L = P.map(run),
    say = JSON.stringify(L);
  L.forEach((s, i) => near(s.all, P[i] * L.at(-1).all, 0.002 * L.at(-1).all, say));
  ok.ok(L[1].long > 0 && L[1].long < 0.5 && L.at(-1).long > 10, say);
});
test('올이 짧을수록, 굵을수록, 미끄러울수록 덜 물린다. 어느 길이에서 뚝 끊기지 않는다', () => {
  const base = { V: 0.001, L: 0.8, d: 0.003, shear: 6e6, rub: 0.5 },
    held = (o) => twine({ ...base, ...o }, { F: 200 }).held,
    L = Array.from({ length: 60 }, (_, i) => held({ L: 0.001 * 1.12 ** i }));
  ok.ok(L.every((v, i) => !i || (v > L[i - 1] && v - L[i - 1] < 0.08)) && L[0] < 0.05 && L.at(-1) > 0.95, JSON.stringify(L));
  /* 길이 열 배는 굵기 십분의 일이나 문질림 열 배와 같다 */ near(held({ L: 0.08 }), held({ d: 0.03 }), 1e-9);
  near(held({ L: 0.08 }), held({ rub: 0.05 }), 1e-9);
  ok.equal(stretch([{ rod: [[0, 0, 0], [0, 1, 0]], r: 0.01 }, { rod: [[0, 1, 0], [0, 3, 0]], r: 0.01 }]), 3);
});
