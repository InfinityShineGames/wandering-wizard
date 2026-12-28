// 올과 가닥: 비벼 꼬면 가닥이 되고, 굵기는 비비는 힘이, 버티는 힘은 굵기와 올의 세기가 정한다. 끈이라는 이름은 어디서도 묻지 않는다
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, one, live } from './yard.js';
import { load } from '../0-land/load.js';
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
    ok.ok(now.long > 3 * was.long && now.r < 0.01, `${kind} ${JSON.stringify([was, now])}`);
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
  near(same.N, 170, 5);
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
