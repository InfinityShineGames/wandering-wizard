// 검토 20에서 깨진 장면. 하나씩 남긴다
import { luxOf } from '../0-kernel/light.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, land, go, grip, lay, drop, rest } from './kit.js';
import { make as mindOf } from '../2-mind/mind.js';
import { make as gridOf } from '../0-kernel/grid.js';
import { cellOf, roomOf } from '../0-kernel/path.js';
import { boxOf, moved } from '../0-kernel/shape.js';
test('자는 새 놓인 궤가 틈의 양 끝을 막으면, 막다른 틈은 좁은 데다', () => {
  const N = 40,
    C = 0.2,
    n = N * N,
    G = gridOf({ path: { N, C, way: Array(n).fill(10), wall: Array(n).fill(0) }, y: () => 0, deep: () => 0 }),
    d = new Set(),
    block = (x, z, a, b) => [moved(boxOf({ block: [0, 0.5, 0], h: [a, 0.5, b] }), [x, 0, z])];
  G.put(1, block(-1, 0, 0.3, 1.5), false, d);
  G.put(2, block(1, 0, 0.3, 1.5), false, d);
  G.all();
  const c = cellOf(G.map, 0, 0);
  ok.ok(roomOf(G.map, c, 0, 12) >= 12);
  const D = G.other(new Set(), [[block(0, 1.6, 1.3, 0.3), false], [block(0, -1.6, 1.3, 0.3), false]], []);
  ok.ok(roomOf(D, c, 0, 12) < 3);
});
test('비켜선 뒤 벌써 지나온 데로 되돌아가지 않는다. 좁은 길에서도 넓은 데서도', () => {
  for (const wall of [1, 0]) {
    const first = wall ? [-0.6, 0.6].flatMap((x) => [-5, -1, 3].map((z) => ({ kind: '벽', at: { p: [x, 0, z], q: [0, 0.7071067811865476, 0, 0.7071067811865476] } }))) : [],
      M = mindOf(land(first).known),
      m = M.born({ me: 1, tall: 1.7, nature: { 부지런: 0.5, 겁: 0.5, 성미: 0.1 }, curious: 0.5, bed: null, start: 36000, eats: {}, places: [], old: 1, on: first.map(() => 1) });
    Object.assign(m, { t: 36000, light: 1, movers: [{ face: 2, p: [0, 0, 4.2], v: [0, -1.3], soon: 1 }], why: { soon: 1 }, self: { p: [0, 0, 3], pose: 'stand', act: { i: 0, do: 'go' }, g: { hunger: 10, thirst: 10, tired: 10, sleepy: 10, cold: 0, full: 0, dirt: 0 }, load: 0, belly: 0, hands: [], worn: [], back: [] } });
    m.doing = { what: '새로움', key: {}, v: 5, t: 35990, acts: [{ act: { do: 'go', path: [[0, 0, -4], [0, 0, 7]], pace: 0.3 } }] };
    const r = M.judge(m),
      P = r.acts.flatMap((o) => o.act.path ?? []);
    ok.ok(P.length > 1 && !r.keep);
    ok.ok(P.every((p) => p[2] > -3.9), JSON.stringify(P));
    ok.equal(P.at(-1)[2], 7);
  }
});
test('한 줌 쥐었다 도로 놓고 다시 쥐어도 남은 더미가 보인다. 저장해 이어도 같다', () => {
  const p = [0, 0, 0],
    kinds = { 밀: { mat: '날것', flows: 1 } },
    /* 곁에 도로 쏟는다. 같은 데 쏟은 것이 한 더미가 되는 것은 눈의 일이 아니다 */ q = [0.25, 0, 0],
    P = { 1: [[grip(p, '밀', 0.3), lay(0, { p: q }), rest(2), grip(q, '밀', 0.3), rest(5)]] },
    F = [{ kind: '밀', n: 1, at: { p } }],
    w = world([man(1, [0, 0, 0.6], { dir: [0, -1] })], F, P, { more: { kinds } }),
    seen = (x) => {
      const v = x.bench.sense.round(x.k(1));
      return v.things.filter((o) => o.like === '밀' || o.i === 0).reduce((s, o) => s + (o.look?.n ?? 1), 0);
    },
    lying = (x) => x.show('밀').filter((o) => o[1].p).reduce((s, o) => s + o[0], 0);
  let least = 9;
  for (let i = 0; i < 14; i++) {
    w.run(1);
    /* 눈은 두 곱까지 어림한다. 어림의 가운데는 그 안에 든다 */ ok.ok(seen(w) < lying(w) * 1.45 && seen(w) > lying(w) / 1.45, `${i}: ${seen(w)} ${lying(w)}`);
    least = Math.min(least, lying(w));
    const b = world([man(1, [0, 0, 0.6])], F, P, { more: { kinds }, saved: w.save() });
    ok.equal(seen(b), seen(w));
  }
  ok.ok(least < 0.75);
});
test('한 분의 밝기는 누가 언제 먼저 보았는지에 달리지 않는다', () => {
  const at = (early) => {
    const w = world([man(1, [0, 0, 0])], [], {}, { more: {} });
    w.run(18.5 * 3600 - 36000 + 2);
    if (early) w.bench.from.see.lit([3, 0.1, 0], w.own.time.read.now());
    w.run(55);
    return w.bench.from.see.lit([3, 0.1, 0], w.own.time.read.now());
  };
  ok.equal(at(1), at(0));
});
test('높은 마루 위는 그 밑의 땅만큼 어둡지 않다', () => {
  /* 네 귀에 기둥을 받친 마루 */ const kinds = { 마루: { mat: '나무', parts: [{ block: [0, 0.05, 0], h: [3, 0.05, 3] }] }, 받침기둥: { mat: '나무', parts: [{ block: [0, 1.2, 0], h: [0.1, 1.2, 0.1] }] } },
    w = world([man(1, [0, 2.5, 0])], [{ kind: '마루', at: { p: [0, 2.4, 0] } }, { kind: '빵', at: { p: [2, 2.5, 0] } }, ...[[-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8]].map(([x, z]) => ({ kind: '받침기둥', at: { p: [x, 0, z] } }))], {}, { more: { kinds } }),
    { see } = w.bench.from,
    t = w.own.time.read.now();
  /* 눈은 그늘에서도 잘 보지만 드는 빛은 몇 곱 준다 */ const lx = (p) => luxOf(see.lit(p, t));
  ok.ok(see.lit([2, 2.54, 0], t) > 0.9);
  ok.ok(lx([1, 0.1, 1]) < lx([2, 2.54, 0]) / 5, [lx([1, 0.1, 1]), lx([2, 2.54, 0])].join());
  ok.ok(w.bench.sense.round(w.k(1)).things.some((o) => o.i === 1));
});
test('좁은 받침 둘에 걸친 널은 그 위에 놓이고 떨어지지 않는다. 받침이 끝에 있어도 가운데에 있어도', () => {
  for (const x of [0.12, 0.25, 0.36, 0.45]) {
    const kinds = { 말뚝: { mat: '나무', parts: [{ block: [0, 0.2, 0], h: [0.05, 0.2, 0.05] }] }, 짧은널: { mat: '나무', parts: [{ block: [0, 0.02, 0], h: [0.5, 0.02, 0.1] }] } },
      w = world([man(1, [0, 0, 0.7], { dir: [0, -1] })], [-x, x].map((a) => ({ kind: '말뚝', at: { p: [a, 0, 0] } })).concat([{ kind: '짧은널', at: { p: [0, 0, 1.2] } }]), { 1: [[grip([0, 0, 1.2], '짧은널'), lay(0, { p: [0, 0.4, 0] }), rest(20)]] }, { more: { kinds } });
    w.run(25);
    const [, at] = w.show('짧은널')[0];
    ok.deepEqual([at.p[0], at.p[1], at.p[2]], [0, 0.4, 0], String(x));
  }
});
test('모로 세워 놓은 널은 땅에 묻히지 않는다', () => {
  const kinds = { 짧은널: { mat: '나무', parts: [{ block: [0, 0.02, 0], h: [0.5, 0.02, 0.1] }] } },
    q = [0, 0, 0.7071067811865476, 0.7071067811865476],
    w = world([man(1, [0, 0, 0.7], { dir: [0, -1] })], [{ kind: '짧은널', at: { p: [0, 0, 1.2] } }], { 1: [[grip([0, 0, 1.2], '짧은널'), lay(0, { p: [0, 0, 0], q }), rest(20)]] }, { more: { kinds } });
  w.run(6);
  const o = w.T.all().find((x) => x.kind === '짧은널'),
    lo = Math.min(...w.T.boxes(o.k, w.own.time.read.now()).map((b) => b.c[1] - b.e[1]));
  ok.ok(Math.abs(lo) < 0.005, String(lo));
});
