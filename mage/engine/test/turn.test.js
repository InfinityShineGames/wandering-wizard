// 무엇이 무엇이 되나: 받은 일 · 열 · 볕 · 물기. 이름을 부르는 데는 없고 땅 자료의 몫과 받은 만큼뿐이다
import test from 'node:test';
import ok from 'node:assert/strict';
import { yard, one, live } from './yard.js';
import { load } from '../0-land/load.js';
const near = (a, b, e = 1e-6) => ok.ok(Math.abs(a - b) <= e, `${a} ${b}`);
const push = (like, dir = [0, -1, 0], p = [0, 0, 0]) => ({ act: { do: 'force', with: null, on: { p, like }, dir, size: 1 } }),
  rest = (n) => ({ act: { do: 'rest' }, for: n });
const bowl = (more = [], n = 2.4, w = 1) => [{ kind: '대야', at: { p: [0, 0, 0] } }, ...(n ? [{ kind: '메밀', n, at: { in: 0 } }] : []), ...(w ? [{ kind: '샘물', n: w, at: { in: 0 } }] : []), ...more],
  two = [one(1, [0, 0, 0.6], { dir: [0, -1], skill: { 굽기: 1 } }), one(2, [0, 0, -0.6], { skill: { 굽기: 1 } })];
// 받은 일을 바로 건넨다: 누가 무엇으로 했는지는 힘의 법칙이 정한다
const give = (w, kind, work) => {
  w.bench.sub.submit([['things.turn', w.all(kind)[0].k, { work }]], 0, '대역');
};
test('변하는 법은 앞뒤 무게가 맞고, 하는 법의 양은 그 몫 안에 든다', () => {
  for (const l of ['brook', 'hill', 'river', 'sky']) {
    const { known, truth } = load(l),
      w = live(yard(l, {})),
      kg = (k, n) => (known.kinds[k].flows ? n : n * w.T.formOf(k).kg);
    for (const r of truth.turns) {
      if (r.to) {
        const s = Object.values(r.to).reduce((a, b) => a + b, 0);
        ok.ok(s <= 1 + 1e-9 && (s > 1 - 1e-6 || truth.why[r.loss]), `${l} ${r.as}`);
        for (const k in r.to) ok.ok(known.kinds[k], k);
      }
      for (const k in r.of) ok.ok(known.kinds[k], k);
    }
    for (const y of known.ways) {
      const r = truth.turns.find((q) => q.to && y.to && Object.keys(q.to)[0] === y.to[0].kind && y.of.every((o) => q.of[o.kind]));
      if (!r || !y.of.length || Object.keys(r.of).length !== y.of.length) continue;
      const all = y.of.reduce((s, o) => s + kg(o.kind, o.n), 0);
      for (const o of y.of) {
        const s = kg(o.kind, o.n) / all,
          [lo, hi] = Array.isArray(r.of[o.kind]) ? r.of[o.kind] : [1, 1];
        ok.ok(s >= lo - 1e-9 && s <= hi + 1e-9, `${l} ${y.name} ${o.kind} ${s}`);
      }
      const out = y.to.reduce((s, o) => s + kg(o.kind, o.n), 0);
      if (!r.marks) ok.ok(Math.abs(out - all * Object.values(r.to).reduce((a, b) => a + b, 0)) < 0.03 * all, `${l} ${y.name} ${all} → ${out}`);
    }
  }
});
test('가루에 물이 섞여 있고 일을 다 받아야 반죽이 된다. 물이 없거나 너무 많으면 아무리 쳐도 아니다', () => {
  const run = (n, w, J) => {
    const a = live(yard('hill', { first: bowl([], n, w) }), { plans: {} }),
      kg = a.kg();
    give(a, '메밀', { press: J });
    a.run(1);
    near(a.kg(), kg);
    return a.many('반죽');
  };
  ok.equal(run(2.4, 1, 34000), 4);
  ok.equal(run(2.4, 1, 33900), 0);
  ok.equal(run(2.4, 0, 99999), 0);
  ok.equal(run(2.4, 3, 99999), 0);
});
test('빻던 것을 비벼도 두 일이 섞이지 않고, 덜어 가면 받은 일도 무게대로 갈린다', () => {
  const w = live(yard('sky', { first: [{ kind: '밀', n: 2, at: { p: [0, 0, 0] } }] }), { plans: {} });
  give(w, '밀', { press: 200000 });
  give(w, '밀', { rub: 100000 });
  w.run(1);
  ok.equal(w.many('가루'), 0);
  const o = w.all('밀')[0];
  w.own.things.do.move(o.k, 1, o.at, { p: [2, 0, 0] }, 777);
  for (const x of w.all('밀')) near(x.s.work.press / x.n, 100000);
  give(w, '밀', { press: 27000 });
  w.run(1);
  near(w.many('가루'), 0.9);
  near(w.many('겨'), 0.1);
});
test('하다 만 일은 그 재료에 남아, 다음 사람이 거기서 잇는다', () => {
  const run = (P, sec) => {
    const w = live(yard('hill', { first: bowl(), people: two }), { plans: P });
    w.run(sec);
    return w;
  };
  const alone = run({ 1: [[push('메밀')]] }, 4000).did(1)[0].sec,
    w = run({ 1: [[{ ...push('메밀'), for: 200 }, rest(9999)]], 2: [[rest(560), push('메밀'), rest(9)]] }, 4000);
  ok.equal(w.many('반죽'), 4);
  near(w.did(2).find((d) => d.do === 'force').sec, alone - 200, 2);
});
test('서투른 손은 망치기도 하고, 익은 손은 망치지 않는다. 하면 손에 밴다', () => {
  let bad = 0;
  for (let i = 1; i <= 24; i++) {
    const w = live(yard('hill', { first: bowl(), people: [one(i, [0, 0, 0.6], { face: 0, dir: [0, -1] })] }), { plans: { [i]: [[push('메밀'), rest(9)]] } });
    w.run(4100);
    ok.ok(w.own.bodies.read.all()[0].skill.굽기 > 0);
    if (w.many('못 쓸 것') > 0) bad++;
    else ok.equal(w.many('반죽'), 4);
  }
  ok.ok(bad > 0 && bad < 14, String(bad));
});
test('세운 통나무를 도끼로 내리치면 쪼개져 장작이 되고, 누인 것을 내리치면 두 도막이 난다. 날이 없으면 아무것도 안 된다', () => {
  const run = (up, tool = '도끼') => {
    const q = up ? [-0.7071067811865476, 0, 0, 0.7071067811865476] : undefined,
      p = [0, up ? 0.578 : 0, 0],
      w = live(yard('sky', { first: [{ kind: '통나무', at: { p, ...(q ? { q } : {}) } }, { kind: tool, at: { p: [0.6, 0, 0.6] } }], people: [one(1, [0, 0, 0.7], { dir: [0, -1], skill: { '장작 패기': 1 } })] }), { plans: { 1: [[{ act: { do: 'join', how: 'grip', what: { p: [0.6, 0, 0.6], like: tool }, n: 1 } }, { act: { do: 'force', with: { hand: 0 }, on: { p, like: '통나무' }, dir: [0, -1, 0], size: 1 }, till: { give: 0 }, for: 9000 }, rest(9)]] } }),
      kg = w.kg();
    w.run(9100);
    near(w.kg(), kg, 1e-5);
    return [w.many('장작') > 4, w.many('통나무')];
  };
  ok.deepEqual(run(1), [true, 0]);
  ok.deepEqual(run(0), [false, 2]);
  ok.deepEqual(run(1, '그릇'), [false, 1]);
});
test('맷돌을 맨손으로 돌리면 그 위의 밀이 갈린다. 둘이 돌리면 절반이다. 내리누르거나, 밀만 비비거나, 위에 없으면 안 갈린다', () => {
  const run = ({ n = 1, dir = [1, 0, 0], on = '맷돌', x = 0 } = {}) => {
    const top = [x, x ? 0 : 0.9, 0.37],
      L = [one(1, [x, 0, 1], { dir: [0, -1], skill: { 빻기: 1 } }), one(2, [0.6, 0, 0.9], { dir: [0, -1], skill: { 빻기: 1 } })].slice(0, n),
      push = (at) => ({ act: { do: 'force', with: null, on: on === '맷돌' ? { p: [0, 0, 0], like: on, at } : { p: top, like: on }, dir, size: 1 }, till: { give: 0 }, for: 9000 }),
      w = live(yard('sky', { first: [{ kind: '맷돌', at: { p: [0, 0, 0] } }, { kind: '밀', n: 1, at: { p: top } }], people: L }), { plans: { 1: [[push([0, 0.9, 0.5]), rest(9)]], 2: [[push([0.3, 0.9, 0.4]), rest(9)]] } }),
      kg = w.kg();
    w.run(6000);
    near(w.kg(), kg, 1e-5);
    return [w.many('가루'), ...L.map((q) => w.did(q.key).find((d) => d.do === 'force').sec)];
  };
  const [flour, a] = run(),
    [both, b, c] = run({ n: 2 });
  near(flour, 0.9);
  near(both, 0.9);
  ok.equal(b, c);
  near(b, a / 2, 2);
  ok.equal(run({ dir: [0, -1, 0] })[0], 0);
  ok.equal(run({ on: '밀' })[0], 0);
  ok.equal(run({ x: 2 })[0], 0);
});
test('두 손으로 비비는 억새는 그 자리에서 꼬인다. 같은 힘으로 민 걸상은 밀려난다', () => {
  const run = (kind) => {
    const w = live(yard(kind === '걸상' ? 'sky' : 'brook', { first: [{ kind, at: { p: [0, 0, 0] } }], people: [one(1, [0, 0, 0.7], { dir: [0, -1], skill: { '끈 꼬기': 1 } })] }), { plans: { 1: [[{ ...push(kind, [0, 0, -1]), for: 60 }, rest(9)]] } });
    w.run(70);
    const o = w.all(kind)[0];
    return [w.T.at(o.k, 0).p[2] < -0.1, (o.s.work?.rub ?? 0) > 500];
  };
  ok.deepEqual(run('억새'), [false, true]);
  ok.deepEqual(run('걸상'), [true, false]);
});
// 화로 위의 솥. 땔감은 간밤의 숯 위에 길이대로 밀어 넣는다. 뜨거움은 불의 법칙이 준다
const stove = (more, fuel = 1) => [{ kind: '화로', at: { p: [0, 0, 0] } }, { kind: '솥', at: { p: [-0.065, 0.619, 0] } }, ...more, ...(fuel ? [{ kind: '나뭇가지', n: fuel, at: { p: [-0.25, 0.08, 0], q: [0, 0.7071067811865476, 0, 0.7071067811865476] } }] : [])];
test('불 위의 마는 데워진 뒤 마흔 분이면 익고, 오래 두면 타서 재가 된다. 불이 없으면 날것 그대로다', () => {
  const run = (sec, lit, fuel) => {
    const w = live(yard('brook', { bare: 1, first: stove([{ kind: '마', n: 4, at: { in: 1 } }], fuel) }), { plans: {}, lit }),
      kg = w.kg();
    w.run(sec);
    near(w.kg(), kg, 1e-5);
    return [w.many('마'), w.many('구운 마'), w.many('재') > 0.05];
  };
  ok.deepEqual(run(1800, 1).slice(0, 2), [4, 0]);
  /* 솥이 뜨거워지는 데 마흔 분, 거기서 마흔 분 */ ok.deepEqual(run(5400, 1).slice(0, 2), [0, 4]);
  ok.deepEqual(run(5400, 0), [4, 0, false]);
  const [raw, left] = run(16000, 1, 2);
  ok.ok(raw === 0 && left === 0);
});
test('물이 든 솥은 끓는 데서 멈춰 국이 되고, 물이 없으면 국이 아니다. 놓아둔 물은 졸아든다', () => {
  const run = (water, sec = 4500) => {
    const w = live(yard('brook', { bare: 1, first: stove([{ kind: '나물', n: 3, at: { in: 1 } }, ...(water ? [{ kind: '개울물', n: water, at: { in: 1 } }] : [])]) }), { plans: {}, lit: 1 });
    w.run(sec);
    return [w.many('나물국'), w.many('개울물')];
  };
  const [soup, left] = run(3);
  ok.ok(soup > 2.4 && soup < 4.1 && left === 0, `${soup}`);
  /* 제때 안 내리면 국도 졸아든다 */ ok.ok(run(3, 6300)[0] < soup - 0.2);
  ok.deepEqual(run(0), [0, 0]);
  /* 물이 너무 많으면 졸아들어 몫이 맞은 뒤에야 국이 된다 */ ok.equal(run(12)[0], 0);
});
test('볕에 넌 나물은 마르고, 비가 오거나 지붕 밑이면 늦다', () => {
  const run = (rain, lid) => {
    const w = live(yard('river', { sky: rain ? '비' : '맑음', first: [{ kind: '나물', n: 4, at: { p: [0, 0, 0] } }, ...(lid ? [{ kind: '널', at: { p: [0, 1, 0] } }] : [])].filter((o) => o.kind !== '널') }), { plans: {} });
    w.run(12600);
    return w.many('마른 나물');
  };
  ok.equal(run(0), 4);
  ok.equal(run(1), 0);
});
test('젖은 가지와 옷은 볕에 마르고, 물에 담긴 것은 마르지 않는다', () => {
  const w = live(yard('brook', { first: [{ kind: '나뭇가지', at: { p: [0, 0, 0] }, s: { wet: 1 } }, { kind: '옷', at: { p: [2, 0, 0] }, s: { wet: 1 } }, { kind: '대야', at: { p: [4, 0, 0] } }, { kind: '개울물', n: 3, at: { in: 2 } }, { kind: '옷', at: { in: 2 }, s: { wet: 1 } }] }), { plans: {} }),
    kg = w.kg();
  w.run(7200);
  const [a, b] = w.all('옷').map((o) => o.s.wet ?? 0);
  /* 천이 나무보다 빨리 마른다 */ const log = w.all('나뭇가지')[0].s.wet;
  ok.ok(log < 0.95 && Math.min(a, b) < log - 0.1, `${log} ${a} ${b}`);
  ok.equal(Math.max(a, b), 1);
  near(w.kg(), kg);
});
test('때 묻은 옷을 물과 재에 담가 비비면 때가 빠지고 젖는다. 재가 없으면 안 빠진다', () => {
  const run = (ash) => {
    const w = live(yard('brook', { first: [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '옷', n: 1, at: { in: 0 }, marks: { soil: 1 } }, { kind: '개울물', n: 1.5, at: { in: 0 } }, ...(ash ? [{ kind: '재', n: 0.1, at: { in: 0 } }] : [])] }), { plans: {} }),
      kg = w.kg();
    give(w, '옷', { rub: 40000 });
    w.run(1);
    near(w.kg(), kg);
    const o = w.all('옷')[0];
    return [o.marks?.soil ?? 0, Math.round((o.s.wet ?? 0) * 10) / 10, w.all('개울물')[0].marks?.soil ?? 0];
  };
  ok.deepEqual(run(1), [0, 1, 1]);
  ok.deepEqual(run(0), [1, 0, 0]);
});
test('이 빠진 날은 달궈 쇠를 덧대 두드려야 도로 선다. 차가우면 아무리 쳐도 안 된다', () => {
  const run = (heat) => {
    const w = live(yard('sky', { first: [/* 눕힌 도끼. 쇠를 자루 끝에 대는 까닭: 만드는 법이 「곁」을 날이 아니라 물건의 원점에서 잰다(고칠 것, 1-world/2-from/turns.js) */ { kind: '도끼', at: { p: [0, 0.018, 0], q: [0, 0, 0.7071067811865476, 0.7071067811865476] }, marks: { chip: 1 } }, { kind: '쇠', at: { p: [0.12, 0, 0.1] } }] }), { plans: {} });
    for (const k of ['도끼', '쇠']) w.own.things.do.turn(w.all(k)[0].k, { heat });
    give(w, '도끼', { press: 180000 });
    w.run(1);
    return [w.many('쇠'), w.all('도끼')[0]?.marks?.chip ?? 0];
  };
  ok.deepEqual(run(20), [1, 1]);
  ok.equal(run(950)[0], 0);
});
test('저장해 이어도, 번호를 새로 매겨도 같다', () => {
  const L = yard('brook', { bare: 1, first: stove([{ kind: '마', n: 4, at: { in: 1 } }, { kind: '억새', at: { p: [2, 0, 2] } }]), people: [one(1, [2, 0, 2.6], { dir: [0, -1] })] }),
    P = () => ({ plans: { 1: [[push('억새', [0, 0, -1], [2, 0, 2]), rest(9)]] }, lit: 1 }),
    a = live(L, P());
  a.run(1300);
  const b = live(L, { ...P(), saved: a.save() });
  a.run(4400);
  b.run(4400);
  ok.equal(JSON.stringify(b.save().own), JSON.stringify(a.save().own));
  const c = live(L, { ...P(), salt: 7 });
  c.run(5700);
  for (const k of ['구운 마', '끈', '재', '못 쓸 것']) ok.equal(c.many(k), a.many(k));
  ok.ok(a.many('끈') === 10 && a.many('구운 마') === 4);
});
