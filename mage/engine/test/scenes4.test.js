// 검토 22와 23이 깨뜨린 장면. 한 걸음이 아니라 여러 걸음을 이어서 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, land, go, grip, lay, gulp, pose, rest } from './kit.js';
import { build } from '../3-run/build.js';
import { load, LAND_NAMES } from '../0-land/load.js';
import { route } from '../0-kernel/path.js';
import { slab, apart, boxOf } from '../0-kernel/shape.js';
import { slide } from '../0-kernel/grid.js';
import { clock, dozes, drift, felt, wakes } from '../0-kernel/sleep.js';
const M = 60,
  kid = (key, p, x) => man(key, p, { tall: 1.1, kg: 18, strong: 3, age: 6, ...x });
test('벽 앞에서 같은 걸음을 몇 번을 내도 벽에 안 들어간다. 벽이 없으면 간다', () => {
  for (const wall of [0.23, 0.33, 0.6, null]) {
    const w = world([man(1, [0, 0, 0])], wall === null ? [] : [{ kind: '벽', at: { p: [0, 0, wall] } }], { 1: Array(5).fill([go([0, 0, 3])]) });
    let most = 0;
    for (let i = 0; i < 30; i++) {
      w.run(1);
      most = Math.max(most, w.at(1)[2]);
    }
    if (wall === null) ok.ok(most > 2.9);
    else ok.ok(most < wall - 0.08 - 0.15, `벽 ${wall} 에 ${most}`);
  }
});
test('탁자 · 낮은 침대 · 담 곁에서 걷기 시작해도 지나가지 못하고, 옆으로는 돌아 나온다', () => {
  const kinds = {
    탁자: { mat: '나무', parts: [{ block: [0, 0.68, 0], h: [0.6, 0.02, 0.35] }, ...[-1, 1].flatMap((i) => [-1, 1].map((j) => ({ block: [0.55 * i, 0.33, 0.3 * j], h: [0.03, 0.33, 0.03] })))] },
    낮은침대: { mat: '나무', parts: [{ block: [0, 0.21, 0], h: [0.6, 0.21, 0.35] }] },
    담: { mat: '나무', parts: [{ block: [0, 0.2, 0], h: [0.6, 0.2, 0.35] }] },
  };
  for (const kind in kinds) {
    const things = [{ kind, at: { p: [0, 0, 0.55] } }],
      run = (path) => {
        const w = world([man(1, [0, 0, 0.05])], things, { 1: Array(4).fill([go(...path)]) }, { more: { kinds } });
        w.run(40);
        return w.at(1);
      };
    ok.ok(run([[0, 0, 3]])[2] < 0.06, kind);
    ok.ok(run([[-1.2, 0, 0.05], [-1.2, 0, 1.6]])[2] > 1.5, kind);
  }
});
test('붙어 있던 것에서 떨어지는 쪽으로는 가고 더 붙는 쪽으로는 못 간다. 나란히는 간다', () => {
  const B = [boxOf({ block: [0, 0.9, 0.3], h: [1, 0.9, 0.1] })];
  ok.equal(slide(B, [0, 0, 0.1], [0, 0, -2], 0), 1);
  ok.equal(slide(B, [0, 0, 0.1], [0.5, 0, 0.1], 0), 1);
  ok.ok(slide(B, [0, 0, 0.1], [0, 0, 0.2], 0) < 0.01);
  /* 벽 속에 끼인 몸은 가까운 면으로만 나온다 */ ok.equal(slide(B, [0, 0, 0.25], [0, 0, -1], 0), 1);
  ok.ok(slide(B, [0, 0, 0.25], [0, 0, 1], 0) < 0.1);
  const L = slab(B[0], 0, 1);
  ok.ok(Math.abs(apart(L, 0, 0) - 0.2) < 1e-9 && Math.abs(apart(L, 0, 0.25) + 0.05) < 1e-9);
  ok.deepEqual(slab(B[0], 1.9, 3), []);
});
test('내려놓는 것은 벽에 들어가지도 벽을 넘지도 않는다. 벽이 없으면 가리킨 데에 놓인다', () => {
  for (const wall of [1, 0]) {
    const w = world([man(1, [0, 0, 0])], [{ kind: '받침', at: { p: [0.5, 0, 0] } }, ...(wall ? [{ kind: '벽', at: { p: [0, 0, 0.55] } }] : [])], { 1: [[grip([0.5, 0, 0], '받침'), lay(0, { p: [0, 0, 0.5] })]] });
    w.run(10);
    const at = w.show('받침')[0][1];
    ok.equal(!!at.p, !wall, JSON.stringify(at));
    if (wall) ok.equal(w.did(1).find((d) => d.how === 'lay').no, 1);
  }
});
test('빵을 먹으면 그 위에 얹힌 것은 배 속으로 안 가고 있던 데서 떨어진다', () => {
  const w = world([man(1, [0, 0, 0])], [{ kind: '빵', at: { p: [0, 0, 0.5] } }, { kind: '콩', at: { p: [0, 0.12, 0.5] } }], { 1: [[grip([0, 0, 0.5], '빵'), gulp({ hand: 0 }), go([0, 0, -3])]] });
  w.run(10 * M);
  const [, at] = w.show('콩')[0];
  ok.ok(at.p && at.p[1] < 0.05 && at.p[2] > 0, JSON.stringify(at));
});
test('하다 만 말도 곁의 사람은 듣는다', () => {
  const say = (c) => ({ acts: [rest(2)], say: { to: 'all', loud: 0.5, c }, why: '말' });
  const w = world([man(1, [0, 0, 0]), man(2, [1.5, 0, 0])], [], { 1: [say(Object.fromEntries(Array.from({ length: 15 }, (_, i) => ['ㄱ' + i, i]))), say({ 어이: 1 })], 2: [[rest(60)]] });
  w.run(20);
  const L = w.log[2].flatMap((v) => v.heard ?? []).map((h) => h.c);
  ok.ok(L.some((c) => c?.cut) && L.some((c) => c?.어이), JSON.stringify(L));
});
test('함께 쥔 것을 저마다 다른 데로 놓으면 있던 데서 떨어진다. 사람의 번호를 바꿔도 같다', () => {
  const S = new Set();
  for (const salt of [0, 1, 2, 3, 4]) {
    const plans = { 1: [[grip([0, 0, 0], '빵'), rest(5), lay(0, { p: [-0.6, 0, 0.6] })]], 2: [[grip([0, 0, 0], '빵'), rest(5), lay(0, { p: [0.6, 0, 0.6] })]] },
      minds = { born: (q) => ({ L: [...plans[q.key]] }), receive: (m, v) => ({ look: 0, think: v.floor || v.self.act ? 0 : 1 }), judge: (m) => ({ acts: m.L.shift() ?? [rest(1e5)], why: '' }) },
      w = build(land([{ kind: '빵', at: { p: [0, 0, 0] } }]), { strict: true, people: [man(1, [-0.6, 0, 0]), man(2, [0.6, 0, 0])], minds, salt }),
      T = w.bench.own.things.read;
    w.run(20);
    const o = T.all().find((x) => x.kind === '빵');
    S.add(JSON.stringify(T.at(o.k, 0).p.map((v) => Math.round(v * 100) / 100)));
  }
  ok.equal(S.size, 1);
  ok.ok(Math.abs(JSON.parse([...S][0])[0]) < 0.01);
});
test('남이 든 물은 멀리서 못 마신다. 땅에 놓인 그릇의 물은 떠 마신다', () => {
  for (const held of [1, 0]) {
    const w = world([man(1, [0, 0, 0]), man(2, [0, 0, 1.1], { dir: [0, -1] })], [{ kind: '통', at: { p: [0, 0, 0.6] } }, { kind: '물', n: 0.4, at: { in: 0 } }], { 2: [[...(held ? [grip([0, 0, 0.6], '통')] : []), rest(600)]], 1: [[rest(4), gulp({ p: held ? [0, 0.935, 0.8] : [0, 0, 0.6], like: '물' }, 0.3)]] });
    w.run(20);
    ok.equal(w.show('물').some(([, at]) => at.gut), !held, JSON.stringify(w.show('물')));
  }
});
test('안긴 채 잠들거나 숨진 몸은 늘어진다', () => {
  const w = world([man(1, [0, 0, 0], { strong: 12 }), kid(2, [0, 0, 0.5])], [], { 1: [[grip([0, 0, 0.5], '사람'), rest(600)]], 2: [[rest(600)]] });
  w.run(5);
  ok.ok(w.T.of(w.k(2)).at.hand);
  w.bench.sub.submit([['bodies.die', w.k(2), w.own.time.read.now()]], 0);
  w.run(2);
  ok.equal(w.T.pose(w.k(2)), 'lie');
});
test('졸림은 깨어 있은 만큼 차고 잔 만큼 풀린다. 시각은 사람마다 조금씩 다르다', () => {
  /* 사흘을 살려 본다. 처음이 어떻든 저마다 밤에 여섯에서 열 시간을 잔다 */ for (const [key, s0] of [[1, 5], [22, 40], [333, 20]]) {
    let s = s0,
      sl = 0,
      n = 0;
    for (let m = 0; m < 96 * 60; m++) {
      const h = (m / 60 + 7) % 24,
        c = clock(key, h);
      s += drift(s, !!sl, 30);
      if (!sl && dozes(s, c)) sl = 1;
      else if (sl && wakes(s, c)) sl = 0;
      if (m >= 48 * 60) n += sl / 60;
    }
    ok.ok(n / 2 > 5.5 && n / 2 < 10.5, `${key} ${n / 2}`);
  }
  ok.ok(felt(10, 0.5) <= felt(30, 0.5));
});
test('네 땅 모두 다니는 데는 걸어서 간다. 개울 건너만 다리가 있어야 한다', () => {
  for (const name of LAND_NAMES) {
    const L = load(name),
      m = build(L).bench.from.walls(),
      P = L.known.places,
      cut = P.map((_, i) => i).filter((i) => !route(m, P[1].p, P[i].p, (P[i].r ?? 1.2) + 1.2));
    ok.deepEqual(cut, L.truth.common.unseen, name);
  }
});
test('가 본 적 없는 건너편의 작은 것은 모르고, 이쪽에서 보이는 큰 나무는 안다', () => {
  const L = load('brook'),
    w = build(L),
    m = [...w.bench.minds.values()][0].save(),
    far = L.known.first.map((o, i) => [o, i]).filter(([o]) => o.at.p?.[0] > 10);
  ok.ok(far.some(([o, i]) => o.kind === '나무' && m.on[i] === 1));
  ok.ok(far.filter(([o]) => o.kind === '산열매').every(([, i]) => m.on[i] === 0));
});
test('먹어 본 것이라고 적힌 것은 모두 이로 먹을 수 있다', () => {
  for (const name of LAND_NAMES) {
    const { known, truth } = load(name),
      T = build(load(name)).bench.own.things.read,
      no = [...new Set([...truth.common.eaten, ...truth.people.flatMap((q) => q.knows?.eaten ?? [])])].filter((k) => !known.kinds[k].flows && Math.min(T.formOf(k).wide, known.kinds[k].bits ?? 1e9) > 0.05 && truth.mats[known.kinds[k].mat].hard > 5e6);
    ok.deepEqual(no, [], name);
  }
});
test('흐르는 것도 낟알은 씹는 만큼만 넘어간다. 물은 들이켠다', () => {
  const kinds = { 낟알: { mat: '나무', flows: 1, parts: [{ block: [0, 0.03, 0], h: [0.1, 0.03, 0.1] }] } },
    eaten = (kind) => {
      const w = world([man(1, [0, 0, 0])], [{ kind: '통', at: { p: [0, 0, 0.5] } }, { kind, n: 1, at: { in: 0 } }], { 1: [[gulp({ p: [0, 0, 0.5], like: kind }, 1)]] }, { more: { kinds, truth: { 낟알: { eat: { kcal: 3000 } } } } });
      w.run(20);
      w.run(1);
      return 1 - w.T.all().filter((o) => o.kind === kind && o.at.in).reduce((s, o) => s + o.n, 0);
    };
  ok.ok(eaten('물') > 0.9);
  ok.ok(eaten('낟알') < 0.12, eaten('낟알'));
});
