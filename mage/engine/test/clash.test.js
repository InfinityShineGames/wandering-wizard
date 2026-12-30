// 부딪힘은 하나다. 떨어진 사람도 떨어진 짚단도 날아온 돌도 휘두른 도끼도, 만나는 빠르기와 저마다의 무게와 닿은 넓이와 겉의 단단함만으로 풀린다. 누가 움직였는지는 묻지 않는다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, rest, pose, force, grip, carry } from './kit.js';
import { scene } from './kit4.js';
import { more } from './tools.js';
const Q = [0, 0, 0, 1],
  side = Math.cbrt(63 / 2500) / 2,
  kinds = {
    ...more.kinds,
    돌63: { mat: '돌', parts: [{ block: [0, side, 0], h: [side, side, side] }] },
    짚63: { mat: '마른풀', parts: [{ block: [0, 0.3, 0], h: [0.6, 0.3, 0.6] }], fill: 0.4861 },
    작은돌: { mat: '돌', parts: [{ block: [0, 0.03, 0], h: [0.03, 0.03, 0.03] }] },
    단: { mat: '돌', parts: [{ block: [0, 0.6, 0], h: [0.6, 0.6, 0.6] }] },
  },
  mats = { ...more.mats, 마른풀: { soft: 1, dens: 150, hard: 8e6, pile: { hard: 3e4, solid: 1500 } } },
  M = { ...more, kinds, mats },
  all = (w, kind) => w.T.all().filter((o) => o.kind === kind),
  hurt = (w, k) => Object.values(w.own.bodies.read.of(w.k(k)).wounds).reduce((s, v) => s + v, 0),
  now = (w) => w.own.time.read.now();
// 곧게 떨어뜨린다. 몸은 곧게, 굳은 것은 굴리며
const drop = (w, k, p, h, v = [0, 0, 0], q = Q) => {
  const o = w.T.of(k),
    flesh = !!w.own.bodies.read.of(k);
  w.bench.sub.submit([['things.move', k, 1, o.at, { way: flesh ? [[p[0], p[1] + h, p[2]], p] : [[p[0], p[1] + h, p[2]]], from: now(w), v: flesh ? 4 : 0, end: now(w) + 1, q, falls: 1, ...(flesh ? {} : { go: { v, w: [0, 0, 0] } }) }]]);
  w.run(4);
};
// 누운 사람 2와 그 위로 떨어지는 것
const onto = (what, h = 3) => {
  const w = world([man(1, [-6, 0, -6]), man(2, [0, 0, 0])], [{ kind: '짚63', at: { p: [6, 0, 6] } }, { kind: '돌63', at: { p: [6, 0, -6] } }], { 1: [[rest(999)]], 2: [[pose('lie'), rest(999)]] }, { more: M });
  w.run(5);
  const b = w.T.boxes(w.k(2), now(w))[0];
  drop(w, what === '사람' ? w.k(1) : all(w, what)[0].k, [b.c[0], b.c[1] + b.e[1], b.c[2]], h);
  return [hurt(w, 1), hurt(w, 2)];
};
test('떨어진 몸도 밑의 것을 친다. 밑에 누운 사람도 떨어진 사람도 다친다', () => {
  const [a, b] = onto('사람');
  ok.ok(a > 20 && b > 20, [a, b].join());
  /* 짝: 낮은 데서면 둘 다 멀쩡하다 */ const c = onto('사람', 0.25);
  ok.ok(c[0] < 1 && c[1] < 0.4 * b, c.join());
});
test('짚단에 떨어지든 짚단이 떨어지든 같다. 같은 무게의 돌은 어느 쪽이든 크게 다친다', () => {
  const under = (kind) => {
    const w = world([man(1, [-3, 0, -3])], [{ kind, at: { p: [0, 0, 0] } }], { 1: [[pose('lie'), rest(999)]] }, { more: M });
    w.run(5);
    const b = w.T.boxes(all(w, kind)[0].k, now(w))[0];
    drop(w, w.k(1), [0, b.c[1] + b.e[1], 0], 3);
    return hurt(w, 1);
  };
  ok.ok(under('짚63') < 3 && onto('짚63')[1] < 3, [under('짚63'), onto('짚63')[1]].join());
  ok.ok(under('돌63') > 60 && onto('돌63')[1] > 60, [under('돌63'), onto('돌63')[1]].join());
});
test('좁게 닿을수록 깊이 상한다: 떨어진 도끼도 날로 맞으면 더 다친다', () => {
  const run = (q) => {
    const w = world([man(1, [0, 0, 0])], [{ kind: '도끼', at: { p: [6, 0, 6] } }], { 1: [[rest(99)]] }, { more: M });
    drop(w, all(w, '도끼')[0].k, [0, 1.75, 0], 1.5, [0, 0, 0], q);
    return hurt(w, 1);
  };
  const [flat, edge] = [run(Q), run([0, 0, Math.SQRT1_2, Math.SQRT1_2])];
  ok.ok(edge > 1.5 * flat && flat > 5, [flat, edge].join());
});
test('맞은 몸은 받은 운동량만큼 밀려난다. 주먹에는 거의 안 밀리고, 무겁고 빠를수록 멀리, 벽이 있으면 거기까지, 끝이면 떨어진다', () => {
  const run = (kind, v, { at = [0, 0, 0], first = [] } = {}) => {
    const w = world([man(1, at)], [{ kind, at: { p: [6, 0, 6] } }, ...first], { 1: [[rest(99)]] }, { more: M }),
      k = all(w, kind)[0].k;
    w.run(1);
    drop(w, k, [at[0], at[1] + 1.1, at[2] - 0.6], 0, [0, 0, v]);
    const p = w.T.at(w.k(1), now(w)).p;
    return [p[2] - at[2], p[1] - at[1]];
  };
  const [slow, fast, light] = [run('돌63', 4), run('돌63', 9), run('작은돌', 9)];
  ok.ok(fast[0] > 2 * slow[0] && slow[0] > 0.1 && light[0] < 0.05, JSON.stringify([slow, fast, light]));
  ok.ok(run('돌63', 9, { first: [{ kind: '벽', at: { p: [0, 0, 0.5] } }] })[0] < 0.6 * fast[0]);
  /* 짝: 1.2m 높이의 단 끝에 선 사람은 떨어진다 */ const edge = run('돌63', 9, { at: [0, 1.2, 0.35], first: [{ kind: '단', at: { p: [0, 0, 0] } }] });
  ok.ok(edge[1] < -1, JSON.stringify(edge));
  const w = world([man(1, [0, 0, 0]), man(2, [0, 0, 0.7], { dir: [0, -1] })], [], { 1: [[force({ p: [0, 0, 0.7], face: 2, at: [0, 1.2, 0.6] }, [0, 0, 1], 1, 1), rest(99)]], 2: [[rest(999)]] }, { more: M });
  w.run(5);
  ok.ok(Math.abs(w.T.at(w.k(2), now(w)).p[2] - 0.7) < 0.05);
});
test('말뚝은 무엇에 맞든 박힌다. 떨어진 무거운 돌도 망치도, 무거울수록 높을수록 깊다', () => {
  const run = (kind, h) => {
    const w = world([man(1, [-6, 0, -6])], [{ kind: '말뚝', at: { p: [0, 0, 0] } }, { kind, at: { p: [6, 0, 6] } }], { 1: [[rest(99)]] }, { more: M }),
      k = all(w, '말뚝')[0].k;
    w.run(1);
    drop(w, all(w, kind)[0].k, [0, 1.2, 0], h);
    return w.T.of(k) ? -w.T.at(k, now(w)).p[1] : NaN;
  };
  const [a, b, c] = [run('돌63', 1), run('돌63', 0.3), run('작은돌', 1)];
  ok.ok(a > 0.05 && a > 1.5 * b && b > 0 && c < 0.1 * a, [a, b, c].join());
});
test('다리는 그 사람의 힘만큼 삼킨다. 짐을 지거나 여리면 낮은 데서도 다친다', () => {
  const run = (h, x = {}, heavy) => {
    const w = world([man(1, [0, 0, 0], x)], [{ kind: '돌63', at: { p: [6, 0, 6] } }], { 1: [[rest(99)]] }, { more: M });
    if (heavy) w.bench.sub.submit([['things.move', all(w, '돌63')[0].k, 1, all(w, '돌63')[0].at, { back: w.k(1) }]]);
    drop(w, w.k(1), [0, 0, 0], h);
    return hurt(w, 1);
  };
  ok.ok(run(1.1) < 1 && run(3) > 20, [run(1.1), run(3)].join());
  ok.ok(run(1.1, {}, 1) > 20 && run(1.1, { strong: 5 }) > 20, [run(1.1, {}, 1), run(1.1, { strong: 5 })].join());
});
test('한 초에 여럿이 같은 데를 쳐도 저마다 제 일만 쓴다. 흙이 먹은 몫은 친 쪽과 맞은 쪽이 함께 준다', () => {
  const kinds = { ...more.kinds, 말뚝: { mat: '나무', parts: [{ rod: [[0, 0, 0], [0, 1, 0]], r: 0.04 }] } },
    run = (X) => {
      const w = world([man(1, [5, 0, 5])], [{ kind: '말뚝', at: { p: [0, -0.2, 0] } }, { kind: '작은돌', at: { p: [3, 0, 3] } }], { 1: [[rest(99)]] }, { more: { ...M, kinds: { ...M.kinds, ...kinds } } }),
        k = all(w, '말뚝')[0].k,
        B = w.own.blows,
        spend = B.do.spend;
      let left = [];
      B.do.spend = (...a) => {
        spend(...a);
        left = B.read.all().map((b) => b.J);
      };
      w.bench.sub.submit(X.flatMap((x, pair) => [['blows.put', { on: k, p: [x, 0.8, 0], dir: [0, -1, 0], J: 200, P: Math.sqrt(800), E: 200, round: 0.05, hard: 3e8, foot: 0.004, pair }], ['blows.put', { on: all(w, '작은돌')[0].k, p: [x, 0.8, 0], dir: [0, 1, 0], J: 200, P: 0, E: 200, round: 0.05, hard: 3e8, back: 1, pair }]]));
      w.run(1);
      return left.map((v) => Math.round(v));
    },
    [one] = run([0]);
  ok.ok(one > 50 && one < 190, String(one));
  ok.deepEqual([run([0]), run([0, 0]), run([0, 0.001])], [[one, one], [one, one, one, one], [one, one, one, one]]);
});
test('자다 떨어진 몸은 높이만큼 이어져 다친다. 어느 높이에서 뚝 생기지 않고, 깨어 선 몸은 다리가 삼킨다', () => {
  const falls = (h, pose, asleep) => {
      const w = world([man(1, [0, h, 0], { at: { p: [0, h, 0], pose, asleep } })], [], { 1: [[rest(99)]] });
      w.run(4);
      return hurt(w, 1);
    },
    H = [0.05, 0.1, 0.2, 0.29, 0.31, 0.5],
    L = H.map((h) => falls(h, 'lie', 1));
  /* 1m 에 느는 만큼 */ const by = L.slice(1).map((v, i) => (v - L[i]) / (H[i + 1] - H[i]));
  ok.ok(L[0] < 5 && by.every((v) => v > 0) && by[3] < 1.5 * by[2], L.map((v) => v.toFixed(1)).join());
  ok.equal(falls(0.5, 'stand', 0), 0);
});
test('먼저 닿는 데가 받는다: 같은 높이에서 선 몸은 다리가 굽히며 삼키고, 앉은 몸은 엉덩이로 받는다. 곧게 떨어지든 던져지든 같다', () => {
  const lands = (pose, h, { flung, asleep } = {}) => {
    const w = world([man(1, [0, 0, 0], { at: { pose, ...(asleep ? { asleep: 1 } : {}) } })], [], { 1: [[rest(999)]] }, { more: M }),
      k = w.k(1);
    w.run(1);
    if (flung) (w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { way: [[0, h, 0]], from: now(w), v: 0, end: now(w) + 1, q: Q, falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } }]], 0), w.run(4));
    else drop(w, k, [0, 0, 0], h);
    return w.own.bodies.read.of(k).wounds;
  };
  const [stand, sit] = [lands('stand', 1), lands('sit', 1)];
  ok.ok((stand.leg ?? 0) < 1 && (sit.body ?? 0) > 20 && (sit.leg ?? 0) < sit.body, JSON.stringify([stand, sit]));
  /* 높으면 선 몸의 다리도 못 버틴다 */ ok.ok(lands('stand', 3).leg > 50);
  /* 던져져 구르는 셈으로 가도 같다 */ const [low, high] = [lands('stand', 0.3, { flung: 1 }), lands('stand', 3, { flung: 1 })];
  ok.ok((low.leg ?? 0) < 1 && high.leg > 50, JSON.stringify([low, high]));
  /* 짝: 자는 몸의 다리는 안 삼킨다 */ ok.ok(lands('stand', 0.3, { flung: 1, asleep: 1 }).leg > 20);
});
test('부위가 버티는 세기는 그 몸의 살과 뼈의 양만큼이다: 같은 매에 아이가 더 다치고, 닮은 몸이 같은 높이에서 떨어지면 똑같이 다친다', () => {
  const at = (tall, kg, f) => {
      const w = world([man(1, [0, 0, 0], { tall, kg, at: { pose: 'lie' } })], [], { 1: [[rest(999)]] }, { more: M });
      w.run(1);
      f(w, w.k(1));
      return w.own.bodies.read.of(w.k(1)).wounds;
    },
    hit = (tall, kg) => at(tall, kg, (w, k) => (w.bench.sub.submit([['blows.put', { on: k, p: w.T.at(k, now(w)).p, dir: [0, -1, 0], J: 60, P: 1, hard: 1e9, part: 'head' }]], 0), w.run(2))).head,
    fall = (tall, kg) => at(tall, kg, (w, k) => drop(w, k, [0, 0, 0], 1)).head,
    S = [[1.2, 63 * (1.2 / 1.7) ** 3], [1.7, 63], [3.4, 504]];
  const H = S.map((x) => hit(...x)),
    F = S.map((x) => fall(...x));
  ok.ok(H[0] > 1.1 * H[1] && H[1] > 2 * H[2], H.join());
  ok.ok(Math.max(...F) - Math.min(...F) < 0.05 * F[1], F.join());
});
// 큰 법칙 11의 「나눠 쓴다」. 어디서든 거저 놓이던 것: 2.6m 를 짐을 지고 내려서도 상처가 없었다
test('내려서는 것도 떨어지는 것이다: 다리 길이까지는 제 힘으로 내려서고, 그 밑으로는 다리가 못 삼킨 만큼 다친다. 짐을 졌으면 더 다친다', () => {
  const block = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }),
    down = (H, stone) => {
      const w = scene([{ kind: '단', at: { p: [0, 0, 0] } }], { sky: '맑음', people: [man(1, [0, H, 0], { body: { hunger: 20, thirst: 20, tired: 10, sleepy: 8, gut: 0 }, ...(stone ? { hand: [{ kind: '진돌' }] } : {}) })], plans: { 1: [[rest(2), { act: { do: 'pose', pose: 'stand', at: [1, 0, 0] } }, rest(1e5)]] }, more: { kinds: { 단: block('돌', [0.6, H / 2, 0.6]), 진돌: block('돌', [0.15, 0.1, 0.24]) } } });
      w.run(15);
      ok.ok(w.at(1)[1] < 0.05, '장면이 틀렸다: 안 내려섰다');
      return hurt(w, 1);
    };
  const [low, bare, load, high, both] = [down(0.7, 1), down(1.6), down(1.6, 1), down(2.6), down(2.6, 1)];
  ok.deepEqual([low, bare], [0, 0]);
  ok.ok(load > 10 && high > 10 && both > high, [load, high, both].join());
});
// 검토 78-4 · 84: 어른을 업고 2.6m 를 내려서면 업은 이는 다리 83 · 몸통 43 을 다치는데 업힌 이는 0 이었다
test('멈추는 힘은 지닌 것에도 간다: 업은 이의 몸통까지 온 만큼 업힌 이도 다치고, 다리와 등이 덜어 준 만큼 덜하다', () => {
  const block = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }),
    down = (H, two, me = {}) => {
      const w = scene([{ kind: '단', at: { p: [0, 0, 0] } }], { sky: '맑음', people: [man(1, [0, H, 0], me), man(2, [0, H, 0.35], two)], plans: { 1: [[rest(2), carry({ p: [0, H, 0.35], face: 2 }), rest(1), { act: { do: 'pose', pose: 'stand', at: [1, 0, 0] } }, rest(1e5)]] }, more: { kinds: { 단: block('돌', [0.6, H / 2, 0.6]) } } });
      w.run(15);
      ok.ok(w.at(1)[1] < 0.05 && w.T.of(w.k(2)).at.back === w.k(1), '장면이 틀렸다: 업고 안 내려섰다');
      return [hurt(w, 1), hurt(w, 2)];
    },
    L = [0.7, 2.6, 3, 3.5, 5].map((H) => down(H, {}));
  ok.deepEqual(L[0], [0, 0]);
  L.slice(1).forEach(([me, on], i) => ok.ok(on > 5 && on > L[i][1] && on < me, JSON.stringify(L)));
  /* 짝: 다리가 다 삼키는 거인에게 업혔으면 둘 다 멀쩡하다. 자는 이도 깬 이와 거의 같다 */ ok.deepEqual(down(2.6, {}, { tall: 3.4, kg: 504, strong: 48 }), [0, 0]);
  const doze = down(3, { body: { hunger: 40, thirst: 40, tired: 20, sleepy: 95, gut: 0, asleep: 1 } });
  ok.ok(Math.abs(doze[1] - L[2][1]) < 0.15 * L[2][1], String([doze, L[2]]));
});
