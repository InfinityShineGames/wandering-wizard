// 성격(docs/NATURE.md). 손잡이 하나를 옮기면 값과 고르는 것이 달라지고, 같으면 번호를 바꿔도 같다. 아이는 타고난 것만 물려받는다
import test from 'node:test';
import ok from 'node:assert/strict';
import { brim, edge, pile, press, tour } from '../2-mind/worth.js';
import { first, pass, show } from '../0-kernel/gene.js';
import { make as blood, parents } from '../3-run/blood.js';
import { load } from '../0-land/load.js';
import { build } from '../3-run/build.js';
import { born, even, sleep, tell } from '../2-mind/bent.js';
const near = (a, b, e = 0.002) => ok.ok(Math.abs(a - b) <= e * Math.max(1, Math.abs(b)), `${a} ${b}`);
// 잘게 쪼개 더한 것
const sum = (f, x, r, n) => {
  let s = 0;
  for (let i = 0; i < 4000; i++) s += (f(Math.max(0, Math.min(100, x + (r * n * (i + 0.5)) / 4000))) * n) / 4000;
  return s;
};
const W = [-1, -0.4, 0, 0.4, 0.9, 1];
test('견디는 힘: 하나도 없을 때와 끝은 누구에게나 같고, 그 사이는 힘이 셀수록 덜 느낀다', () => {
  for (const w of W) ok.deepEqual([press(0, w), press(100, w)], [0, 100]);
  for (const x of [5, 30, 60, 95]) for (let i = 1; i < W.length; i++) ok.ok(press(x, W[i]) < press(x, W[i - 1]), `${x} ${W[i]}`);
  /* 더 심해졌는데 덜 느끼는 데는 없다 */ for (const w of W) for (let x = 1; x <= 100; x++) ok.ok(press(x, w) > press(x - 1, w), `${x} ${w}`);
  /* 가운데 사람은 힘을 안 넣은 셈과 글자까지 같다 */ for (const x of [5, 30, 60, 95]) ok.deepEqual([press(x, 0), pile(x, -0.3, 200, 0)], [press(x), pile(x, -0.3, 200)]);
});
test('견디는 힘: 때로 쌓은 넓이와 가장 싸게 사는 법이 잘게 쪼개 잰 것과 같다', () => {
  for (const w of W) {
    for (const [x, r, n] of [[10, 1, 120], [90, -1, 50], [50, 0, 10]]) {
      near(pile(x, r, n, w), sum((v) => press(v, w), x, r, n));
      near(brim(x, r, n, w), sum((v) => ((e) => e * (1 - w + w * e))(edge(v)), x, r, n));
    }
    for (const K of [2, 50, 500, 5000]) {
      const c = tour(K, [], 0.06, w).c;
      let best = Infinity;
      for (let a = 0.5; a <= 100; a += 0.1) best = Math.min(best, (K + pile(0, 0.06, a / 0.06, w)) / (a / 0.06));
      near(c, best);
    }
  }
});
test('물려받기: 부모마다 둘 가운데 하나를 받고, 드물게만 달라진다. 형제는 서로 다를 수 있다', () => {
  const A = [0.1, 0.3],
    B = [0.6, 0.9],
    K = Array.from({ length: 4000 }, (_, i) => pass(A, B, 7000 + i, '칸')),
    same = K.filter(([a, b]) => A.includes(a) && B.includes(b));
  /* 스물다섯에 하나쯤은 둘 가운데 하나가 달라졌다 */ ok.ok(same.length / K.length > 0.94 && same.length / K.length < 0.98, `${same.length}`);
  ok.ok(K.every(([a, b]) => a < 0.34 && b > 0.56));
  for (const a of A) for (const b of B) near(K.filter((g) => g[0] === a && g[1] === b).length / K.length, 0.24, 0.03);
  /* 모르는 부모의 자리는 사람들의 가운데다 */ ok.ok(pass(A, null, 7001, '칸')[1] > 0.46 && pass(A, null, 7001, '칸')[1] < 0.54);
  for (const v of [0, 0.35, 0.6, 1]) ok.equal(show(first(v, 5, '칸')), v);
});
test('물려받기: 자료의 아이는 두 부모 사이에서 나오고, 조부모는 부모로 치지 않는다. 적힌 것이 있으면 적힌 대로다', () => {
  for (const l of ['sky', 'river', 'hill', 'brook']) {
    const { known, truth } = load(l),
      B = blood(truth.people, known.faces);
    truth.people.forEach((q, i) => {
      const P = parents(known.faces, i);
      ok.ok(P.length <= 2, known.faces[i].name + ' ' + P);
      for (const [n, v] of Object.entries(q.nature ?? {})) ok.equal(B[i].nature[n], v);
      if (q.nature) return;
      ok.equal(P.length, 2);
      for (const n in B[i].genes) for (const j of [0, 1]) ok.ok(B[P[j]].genes[n].some((v) => Math.abs(v - B[i].genes[n][j]) <= 0.0301), `${l} ${known.faces[i].name} ${n}`);
    });
  }
});
test('물려받기: 사람의 차례를 뒤집거나 몇만 골라 세워도 얼굴도 부모도 그대로다', () => {
  for (const l of ['hill', 'river']) {
    const L = load(l),
      of = (people) => Object.fromEntries(build(L, { strict: true, ...(people ? { people } : {}) }).bench.own.bodies.read.all().map((b) => [b.key, JSON.stringify([b.face, b.age, b.genes])])),
      all = of();
    ok.deepEqual(of([...L.truth.people].reverse()), all);
    /* 아이만 세워도 */ const kids = L.truth.people.filter((q) => !q.nature),
      few = of(kids);
    ok.ok(kids.length > 0);
    for (const k in few) ok.equal(few[k], all[k]);
    /* 까닭을 뒤집으면: 부모의 타고난 것이 다르면 아이도 다르다 */ const P = L.truth.people.map((q) => (q.nature ? { ...q, nature: Object.fromEntries(Object.keys(q.nature).map((n) => [n, 0.9])) } : q)),
      odd = of(P);
    for (const q of kids) ok.notEqual(odd[q.key], all[q.key]);
  }
});
test('물려받기: 부모의 성격이 살며 변해도 그 몸에서 난 아이는 타고난 것만 받는다', () => {
  const w = build(load('hill'), { strict: true }),
    { own, minds } = w.bench,
    of = (n) => own.bodies.read.all()[n],
    [dad, mom] = [of(2), of(3)],
    kid = () => Object.fromEntries(Object.keys(dad.genes).map((n) => [n, pass(dad.genes[n], mom.genes[n], 4242, n)])),
    was = JSON.stringify(kid());
  const m = minds.get(dad.k).save();
  for (const n in m.nature) m.nature[n] = 1;
  w.run(60);
  ok.equal(JSON.stringify(Object.fromEntries(Object.keys(dad.genes).map((n) => [n, pass(own.bodies.read.of(dad.k).genes[n], mom.genes[n], 4242, n)]))), was);
  /* 까닭을 뒤집으면: 타고난 것이 달랐으면 아이도 다르다 */ ok.notEqual(JSON.stringify(Object.fromEntries(Object.keys(dad.genes).map((n) => [n, pass([0.99, 0.98], mom.genes[n], 4242, n)]))), was);
  /* 몸에서 드러난 것이 태어날 때 마음에 건네졌다 */ for (const n in mom.genes) ok.equal(minds.get(mom.k).save().inborn[n], show(mom.genes[n]));
});
const life = (nature, L) => {
  const m = { nature: even(nature), t: 0 };
  born(m);
  for (const day of L) {
    for (const [what, real, priced, side] of day) tell(m, what, real, priced, side);
    sleep(m);
    m.t += 86400;
  }
  return m;
};
test('겪은 일: 같은 날에 같은 것을 겪었으면 몇 번을 자고 깼든 성격이 같다. 날이 다르면 다르다', () => {
  /* 하루에 여섯 번 겪는다. 그 가운데 몇 번 뒤에 자나. gap 겪는 사이의 시간 */ const naps = (n, gap = 3, days = 5) => {
    const m = { nature: even({}), t: 0 };
    born(m);
    for (let i = 0; i < 6 * days; i++) {
      m.t = (Math.floor(i / 6) * 24 + (i % 6) * gap) * 3600;
      tell(m, i % 4 === 3 ? '고집' : '겁', i % 3 === 2 ? 0 : 3750, i % 3 === 2 ? 900 : 0);
      if (i % (6 / n) === 6 / n - 1) sleep(m);
    }
    return m.nature;
  };
  const once = naps(1);
  for (const n of [2, 3, 6]) ok.deepEqual(naps(n), once, `하루에 ${n}번`);
  ok.ok(once.겁 > 0.5);
  /* 겪은 것은 같고 하루에 몰렸나 닷새에 나뉘었나만 다르다. 하루는 하루치까지다 */ const crowd = { nature: even({}), t: 0 },
    spread = { nature: even({}), t: 0 };
  for (const m of [crowd, spread]) born(m);
  for (let i = 0; i < 5; i++) {
    tell(crowd, '겁', 22500, 0);
    sleep(crowd);
    spread.t = i * 86400;
    tell(spread, '겁', 22500, 0);
    sleep(spread);
  }
  ok.ok(crowd.nature.겁 < 0.52 && spread.nature.겁 > crowd.nature.겁 + 0.04, `${crowd.nature.겁} ${spread.nature.겁}`);
});
test('겪은 일: 정말 온 것이 매긴 값보다 크면 오르고 작으면 내린다. 같으면 그대로다', () => {
  const [up, down, same] = [[5000, 100], [100, 5000], [700, 700]].map(([r, p]) => life({}, [[['겁', r, p]]]).nature.겁);
  ok.ok(up > 0.5 && down < 0.5 && same === 0.5, `${up} ${down} ${same}`);
  /* 매기는 값을 줄이는 손잡이는 거꾸로다: 탈이 날 줄 알았는데 안 났으면 의지가 오른다 */ ok.ok(life({}, [[['의지', 0, 3000, -1]]]).nature.의지 > 0.5);
  ok.ok(life({}, [[['의지', 9000, 3000, -1]]]).nature.의지 < 0.5);
});
test('겪은 일: 하루에 ±0.02, 타고난 데서 ±0.25를 못 벗어나고, 고집이 셀수록 덜 옮겨진다. 타고난 것은 안 바뀐다', () => {
  const big = [['겁', 1e9, 0]];
  for (const 고집 of [0, 0.5, 1]) {
    const m = life({ 고집, 겁: 0.4 }, Array.from({ length: 3000 }, () => big));
    ok.ok(life({ 고집, 겁: 0.4 }, [big]).nature.겁 - 0.4 < 0.025);
    ok.ok(m.nature.겁 > 0.6 && m.nature.겁 <= 0.65, `${m.nature.겁}`);
    ok.equal(m.inborn.겁, 0.4);
  }
  const by = [0, 0.5, 1].map((고집) => life({ 고집 }, Array(10).fill(big)).nature.겁);
  ok.ok(by[0] > by[1] && by[1] > by[2], `${by}`);
  /* 자료의 끝 밖으로도 안 나간다 */ ok.equal(life({ 겁: 0.95 }, Array(3000).fill(big)).nature.겁, 1);
});
test('겪은 일: 자고 나야 배어들고, 하루 안의 차례와 상관없고, 거꾸로 겪으면 돌아온다', () => {
  const m = { nature: even({}), t: 0 };
  born(m);
  tell(m, '겁', 5000, 0);
  ok.equal(m.nature.겁, 0.5);
  ok.equal(sleep(m), 1);
  ok.ok(m.nature.겁 > 0.5);
  /* 겪은 것 없이 잔 밤에는 그대로다 */ ok.equal(sleep(m), 0);
  const A = [['겁', 3000, 0], ['겁', 0, 900], ['창의력', 50, 0]];
  ok.deepEqual(life({}, [A]).nature, life({}, [[...A].reverse()]).nature);
  const back = life({}, [...Array(20).fill([['겁', 5000, 0]]), ...Array(20).fill([['겁', 0, 5000]])]).nature.겁;
  ok.ok(Math.abs(back - 0.5) < 0.01, `${back}`);
});
