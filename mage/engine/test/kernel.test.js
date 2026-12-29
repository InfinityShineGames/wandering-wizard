import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { hash, chance, number } from '../0-kernel/rand.js';
import { route, straight, mapWith, cellOf, midOf, lengthOf, ahead, stalls } from '../0-kernel/path.js';
import { walks, lean, PLAIN } from '../0-kernel/rub.js';
import { props, balance } from '../0-kernel/strain.js';
import { solid, flow } from '../0-kernel/tumble.js';
import { spin } from '../0-kernel/shape.js';

test('우연은 누가 · 언제 · 무엇 때문에에서만 나오고 고르다', () => {
  ok.equal(chance(7, 100, 3, '떨림', 0), chance(7, 100, 3, '떨림', 0));
  ok.notEqual(chance(7, 100, 3, '떨림', 0), chance(7, 100, 3, '떨림', 1));
  ok.notEqual(chance(7, 100, 3, '떨림', 0), chance(7, 100, 3, '미끄러짐', 0));
  const n = Array(10).fill(0);
  for (let i = 0; i < 20000; i++) n[Math.floor(chance(1, i, 5, '고름') * 10)]++;
  for (const k of n) ok.ok(k > 1800 && k < 2200, n.join(' '));
});
test('번호는 겹치지 않고, 큰 번호가 나중 것이라는 뜻이 없다', () => {
  const S = new Set();
  let up = 0,
    was = 0;
  for (let t = 0; t < 40000; t++) {
    const k = number(t, 77, 0);
    ok.ok(Number.isSafeInteger(k));
    S.add(k);
    if (k > was) up++;
    was = k;
  }
  ok.equal(S.size, 40000);
  ok.ok(up > 19000 && up < 21000);
  ok.notEqual(hash(4294967296 + 5), hash(5));
});
const field = () => {
  const N = 100,
    m = { N, C: 0.2, wall: new Uint8Array(N * N), way: new Uint8Array(N * N).fill(10), h: new Float64Array(N * N), more: new Map() };
  for (let z = -6; z <= 6; z += 0.1) m.wall[cellOf(m, 0.1, z)] = 1;
  return m;
};
test('벽을 돌아가고, 트였다고 믿으면 곧장 간다. 지도는 그대로다', () => {
  const m = field(),
    a = [-4, 0, 0],
    b = [4, 0, 0],
    P = route(m, a, b);
  ok.ok(lengthOf(a, P) > 13, lengthOf(a, P) + '');
  let p = a;
  for (const q of P) {
    ok.notEqual(straight(m, p, q), null);
    p = q;
  }
  ok.deepEqual(P.at(-1), b);
  const over = new Map();
  for (let z = -1; z <= 1; z += 0.1) over.set(cellOf(m, 0.1, z), [0]);
  ok.deepEqual(route(mapWith(m, over), a, b), [b]);
  ok.ok(lengthOf(a, route(m, a, b)) > 13);
});
test('없던 벽을 믿으면 돌아가고, 갇혔으면 길이 없다', () => {
  const m = field(),
    over = new Map();
  for (let z = -2; z <= 2; z += 0.1) over.set(cellOf(m, -2.1, z), []);
  ok.ok(lengthOf([-4, 0, 0], route(mapWith(m, over), [-4, 0, 0], [-1, 0, 0])) > 4.5);
  const box = new Map();
  for (let v = -1; v <= 1.01; v += 0.1) for (const [x, z] of [[-5 + v, -1], [-5 + v, 1], [-6, v], [-4, v]]) box.set(cellOf(m, x, z), []);
  ok.equal(route(mapWith(m, box), [-5, 0, 0], [4, 0, 0]), null);
  ok.deepEqual(midOf(m, cellOf(m, 1.1, 1.1)).map((v) => Math.round(v * 10) / 10), [1.1, 1.1]);
});
// x 가 0 보다 큰 데는 z 가 줄수록 오르는 비탈이다(1m 에 rise m). 길 칸마다의 높이와, 땅이 얼마나 기울었는지를 함께 적는다
const slope = (rise, tilt = 1) => {
  const N = 100,
    m = { N, C: 0.2, wall: new Uint8Array(N * N), way: new Uint8Array(N * N).fill(10), h: new Float64Array(N * N), more: new Map() },
    y = (x, z) => (z < 0 ? -z * rise : 0);
  for (let c = 0; c < N * N; c++) m.h[c] = y(...midOf(m, c));
  return tilt ? { ...m, grip: PLAIN, tilt: (c) => ((u) => (u[0] || u[1] ? u : null))(lean(y, ...midOf(m, c), m.C)) } : m;
};
test('발이 못 미는 비탈로는 길을 안 낸다. 느린 비탈은 오르고, 가파른 비탈도 내려오는 길은 난다. 기울기를 안 적은 지도는 그대로다', () => {
  const low = [2, 0, 4],
    high = (rise) => [2, 4 * rise, -4];
  /* 문질림 0.6인 겉은 1m 에 0.6m 오르는 데서 발이 헛돈다(31도) */ ok.ok(stalls({ C: 0.2 }, walks(PLAIN, [0, -0.6], 0, -1)) && !stalls({ C: 0.2 }, walks(PLAIN, [0, -0.5], 0, -1)));
  ok.notEqual(route(slope(0.3), low, high(0.3)), null, '느린 비탈');
  ok.equal(route(slope(1.2), low, high(1.2)), null, '가파른 비탈을 오른다');
  ok.equal(straight(slope(1.2), [2, 1.2, -1], [2, 2.4, -2]), null, '가파른 비탈을 곧게 오른다');
  ok.notEqual(route(slope(1.2), high(1.2), low), null, '가파른 비탈을 내려온다');
  /* 거꾸로: 같은 높이의 지도인데 기울기를 안 적었다. 한 걸음(0.36m) 안이라 오른다고 본다 */ ok.notEqual(route(slope(1.2, 0), low, high(1.2)), null);
  /* 옆으로 기운 데를 가로지르는 것도 발이 버티는 만큼이다 */ ok.equal(straight(slope(1.2), [-2, 1.2, -1], [2, 1.2, -1]), null);
  ok.notEqual(straight(slope(0.3), [-2, 0.3, -1], [2, 0.3, -1]), null);
});
test('가던 길에서 아직 안 지난 점들: 첫 점에 못 갔으면 첫 점부터다', () => {
  const P = [[1, 0, 0], [1, 0, 3], [5, 0, 3]];
  ok.deepEqual(ahead(P, [0.8, 0, -0.1]), P, '첫 점의 앞');
  ok.deepEqual(ahead(P, [1, 0, 0]), P.slice(1), '첫 점에 닿았다');
  ok.deepEqual(ahead(P, [1, 0, 1]), P.slice(1), '첫 토막의 가운데');
  ok.deepEqual(ahead(P, [2, 0, 3.1]), P.slice(2), '둘째 토막');
});
test('여러 데가 받치는 막대는 휘어서 힘을 나눈다. 고르게 실린 막대를 양 끝과 가운데서 받치면 가운데가 열에 여섯을 넘게 받는다', () => {
  /* 이어진 두 칸 들보의 받치는 힘은 wL 의 3/16 · 10/16 · 3/16 */ const R = props(1, [-1, 0, 1], [], 100);
  for (const [i, v] of [37.5, 125, 37.5].entries()) ok.ok(Math.abs(R[i] - v) < 0.2, R.join());
  /* 받치는 데 바로 위를 누르면 거기로 다 간다 */ ok.ok(props(1.5, [-1.5, 0, 1.5], [[0, 600]], 0)[1] > 599);
  /* 짝: 가운데 받침이 없으면 양 끝이 반씩 */ ok.ok(Math.abs(props(1.5, [-1.5, 1.5], [[0, 600]], 0)[0] - 300) < 0.1);
  /* 받치지 못하는 데로 넘치게 실으면 없다 */ ok.equal(props(1, [-1, 0], [[0.5, 10]], 0), null);
  /* 거의 같은 데를 둘이 받쳐도 힘이 터지지 않는다. 반 길이나 받치는 데를 1e-17 에서 1mm 까지 흔들면 받는 힘도 그만큼만 달라진다(검토 74-1) */ const all = 15.35,
    at = (d, e = 0) => props(0.36 + d, [-0.36, 0, 0.36, ...(e ? [0.36 + e] : [])], [], all / (0.72 + 2 * d)),
    flat = at(0);
  for (let e = -17; e <= -3; e++) {
    const d = 10 ** e,
      R = at(d),
      T = at(0, d);
    ok.ok(Math.max(...R.map((v, i) => Math.abs(v - flat[i]))) < 1e-9 + 20 * d * all, `${d} ${R}`);
    ok.ok(Math.abs(T.reduce((a, b) => a + b, 0) - all) < 1e-6 && Math.abs(T[1] - flat[1]) < 1e-4 + 20 * d * all && Math.abs(T[2] + (T[3] ?? 0) - flat[2]) < 1e-4 + 20 * d * all, `${d} ${T}`);
  }
});
test('비탈에 놓인 덩이는 문질림이 버티는 만큼만 선다', () => {
  const on = (slope, mu) => {
    const l = Math.sqrt(1 + slope * slope),
      n = [-slope / l, 1 / l, 0];
    return balance([{ c: [0, 0.2, 0], kg: 10, push: [] }], [-0.3, 0.3].flatMap((x) => [-0.3, 0.3].map((z) => ({ a: 0, b: -1, p: [x, slope * x, z], kind: 'lean', n, mu, part: 4 })))).moves[0];
  };
  ok.deepEqual([on(0.2, 0.6), on(0.5, 0.6), on(0.7, 0.6), on(0.2, 0.1)], [0, 0, 1, 1]);
});
const box = (h, c = [0, 0, 0]) => ({ c, h, u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }),
  rod = (r, l) => ({ c: [0, 0, 0], h: [r, l, r], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0], round: true });
test('무거운 담 곁에 놓여도 받칠 데 없는 가는 막대는 가만히 못 있다', () => {
  const wall = { c: [0, 0.6, 0], kg: 5000 },
    lean = (a, p, part) => ({ a, b: -1, p, kind: 'lean', n: [0, 1, 0], mu: 0.6, part }),
    foot = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => lean(0, [x, 0, 0.2 * z], 4));
  /* 막대의 한쪽 끝만 받친다 */ const r = balance([wall, { c: [5, 1, 0], kg: 1 }], [...foot, lean(1, [4.4, 1, 0.02], 2), lean(1, [4.4, 1, -0.02], 2)]);
  ok.deepEqual(r.moves, [0, 1]);
  ok.deepEqual(balance([wall, { c: [5, 1, 0], kg: 1 }], [...foot, ...[4.4, 5.6].flatMap((x) => [lean(1, [x, 1, 0.02], 4), lean(1, [x, 1, -0.02], 4)])]).moves, [0, 0]);
});
test('무거운 것에 깔린 가는 막대도 들어온 힘보다 세게 튕기지 않고, 곧 멎는다', () => {
  const B = [solid({ boxes: [box([0.6, 0.15, 1.2])], kg: 120, p: [0, 1.2, 0], q: [0, 0, 0, 1] }), solid({ boxes: [rod(0.0185, 0.8)], kg: 1.1, p: [0.3, 0.6, 0.3], q: [0.2, 0.1, 0, 0.9746794] }), solid({ boxes: [rod(0.0185, 0.8)], kg: 1.1, p: [-0.4, 0.9, -0.2], q: [0, 0.3, 0.1, 0.9486833] })],
    has = () => B.reduce((s, b) => s + b.m * (9.81 * b.p[1] + 0.5 * b.v.reduce((n, v) => n + v * v, 0)), 0);
  let was = has(),
    n = 0,
    r;
  do {
    r = flow({ B, y: () => 0, sec: 1 });
    ok.ok(has() < was + 0.5, n + '초에 ' + was + ' 에서 ' + has());
    was = has();
  } while (!r.quiet && ++n < 12);
  ok.ok(r.quiet, '멎었다');
  for (const b of B) ok.ok(Math.abs(b.p[0]) < 2.5 && Math.abs(b.p[2]) < 2.5, '멀리 날아가지 않는다 ' + b.p);
  ok.ok(B[0].p[1] > 0.17, '막대 위에 얹혀 있다. 무거워도 막대를 땅속으로 눌러 넣지 않는다 ' + B[0].p);
});
test('물은 잠긴 만큼만 띄운다. 깊이 잠긴 통나무는 떠올라 물낯에 눕고, 돌은 가라앉는다. 흐르는 물은 물의 빠르기까지만 데려간다', () => {
  const run = (kg, v = [0, 0]) => {
    const b = solid({ boxes: [rod(0.12, 1.5)], kg, p: [0, -1.5, 0], q: [0.1, 0, 0, 0.9949874] });
    b.hull = [{ ...rod(0.12, 1.5), m3: 0.1357 }];
    let high = -9;
    for (let i = 0; i < 20; i++) {
      flow({ B: [b], y: () => -2, sea: () => 0, run: () => v, sec: 1 });
      high = Math.max(high, b.p[1]);
    }
    return { y: b.p[1], high, v: b.v, tilt: Math.abs(b.q[0]) };
  };
  const log = run(80);
  ok.ok(Math.abs(log.y - (0.12 - 0.24 * (80 / 135.7))) < 0.04 && log.high < 0.4 && log.tilt < 0.02 && Math.abs(log.v[1]) < 0.02, JSON.stringify(log));
  ok.ok(run(300).y < -1.8);
  const go = run(80, [0, 1.1]);
  ok.ok(go.v[2] > 0.9 && go.v[2] < 1.11, JSON.stringify(go));
});
test('벽에 홈 하나로 끼운 시렁은 비트는 힘을 버티는 만큼 그대로 있고, 약하면 돌아 내려간다', () => {
  const run = (turn) => {
    const b = solid({ boxes: [box([0.6, 0.015, 0.2])], kg: 9, p: [0, 1, 0], q: [0, 0, 0, 1] });
    /* 한쪽 끝의 한 점만 벽에 이었다. 무게가 55N·m로 비튼다 */ flow({ B: [b], y: () => 0, T: [{ a: 0, b: -1, pa: [-0.6, 0, -0.2], pb: [-0.6, 1, -0.2], to: 1, turn }], sec: 1 });
    return b.p[1];
  };
  ok.ok(Math.abs(run(80) - 1) < 1e-6 && run(20) < 0.9, [run(80), run(20)].join());
});
test('덩이의 면과 모서리도 닿는다. 어떤 크기의 덩이도 어떤 굵기의 막대도 지나가지 않고, 비켜 놓으면 떨어진다', () => {
  const run = (size, r, x = 0, q = [0, 0, 0, 1]) => {
    const b = solid({ boxes: [box([size, size, size])], kg: 20, p: [x, 1 + size + r + 0.4, 0], q }),
      bar = { boxes: [{ c: [0, 1, 0], h: [r, 1.5, r], u: [1, 0, 0], v: [0, 0, 1], w: [0, 1, 0], round: true, e: [r, r, 1.5] }] };
    /* 막히지 않으면 이때 밑이 0.535 + r 에 있다 */ flow({ B: [b], S: [bar], y: () => 0, sec: 0.42 });
    return b.p[1] - size;
  };
  for (const size of [0.05, 0.1, 0.2, 0.3]) for (const r of [0.01, 0.02, 0.05, 0.1]) for (const x of [0, 0.3 * size, 0.6 * size]) for (const q of [[0, 0, 0, 1], [0, 0.382683, 0, 0.92388], [0.13, 0.05, 0.2, 0.96975]]) ok.ok(run(size, r, x, q) > 0.65 + r, [size, r, x, run(size, r, x, q)].join());
  ok.ok(run(0.1, 0.02, 0.2) < 0.56);
});
// 지닌 힘의 합: 높이 · 가는 것 · 도는 것
const heldBy = (B) =>
  B.reduce((s, b) => {
    const back = spin([-b.q[0], -b.q[1], -b.q[2], b.q[3]], b.w),
      [xx, yy, zz, xy, xz, yz] = b.I,
      [x, y, z] = back;
    return s + b.m * 9.81 * b.p[1] + 0.5 * b.m * (b.v[0] * b.v[0] + b.v[1] * b.v[1] + b.v[2] * b.v[2]) + 0.5 * (xx * x * x + yy * y * y + zz * z * z) + xy * x * y + xz * x * z + yz * y * z;
  }, 0);
test('사람도 바람도 없으면 지닌 힘의 합은 늘지 않는다: 가는 막대 · 얇은 판 · 긴 것 · 덩이가 겹쳐 떨어져도', () => {
  const kinds = [[rod(0.01, 1.5), 0.53], [rod(0.005, 0.4), 0.035], [rod(0.04, 2), 11], [box([0.6, 0.015, 0.1]), 3], [box([0.5, 0.004, 0.5]), 4], [box([0.15, 0.15, 0.15]), 20], [box([1.5, 0.1, 0.1]), 34]],
    Q = [[0, 0, 0, 1], [0.19, 0.05, 0.23, 0.95303], [0.1, 0.3, 0.1, 0.94340], [0.5, 0.1, 0.3, 0.80623]],
    /* 우연 대신 고르게 훑는다 */ pick = (n, m) => hash(5, n, m) % 1000 / 1000;
  let most = 0;
  for (let n = 0; n < 60; n++) {
    const B = Array.from({ length: 2 + (n % 3) }, (_, i) => {
      const [b, kg] = kinds[(n * 3 + i * (1 + (n % 5))) % kinds.length],
        q = i ? Q[(n + i) % 4] : Q[0];
      return solid({ boxes: [b], kg, p: [(pick(n, i) - 0.5) * 0.6, i ? 0.5 + i * 1.9 : 0.1 + (b.round ? b.h[0] : b.h[1]), (pick(n, i + 9) - 0.5) * 0.6], q, v: i ? [0, -6 * pick(n, i + 20), 4 * (pick(n, i + 30) - 0.5)] : [0, 0, 0] });
    }),
      S = n % 2 ? [-0.9, 0.9].map((x, i) => ({ k: 10 + i, boxes: [{ ...box([0.05, 0.05, 0.3], [x, 0.05, 0]) }], rub: 0.6 })) : [],
      base = B.reduce((s, b) => s + b.m * 9.81 * 0.02, 0),
      all = heldBy(B) - base;
    let low = heldBy(B),
      up = 0;
    for (let i = 0; i < 130; i++) {
      flow({ B, S, y: () => 0, sec: 1 / 60, least: 9 });
      const e = heldBy(B);
      up = Math.max(up, e - low);
      low = Math.min(low, e);
    }
    most = Math.max(most, up / all);
    /* 겹친 자리를 맞추느라 조금 들리는 것이 백에 둘까지 */ ok.ok(up < 0.02 * all, n + ': ' + up.toFixed(2) + 'J / ' + all.toFixed(1) + 'J');
  }
  ok.ok(most < 0.02);
});
test('깔린 가는 막대는 튀어 나가지 않는다. 널이 비스듬히 떨어진 지름 2cm 막대', () => {
  for (const [sp, tilt, off] of [[4, 0.8, 0], [4, 0.8, 0.05], [8, 0, 0], [8, 0.8, 0.05]]) {
    const b = solid({ boxes: [box([0.6, 0.015, 0.1])], kg: 3, p: [0, 1.42, off - 0.8 * (tilt ? 1.02964 : 0)], q: [0.19, 0.05, 0.23, 0.95303], v: [0, -sp * (tilt ? 0.696707 : 1), tilt ? sp * 0.717356 : 0] }),
      r = solid({ boxes: [{ ...rod(0.01, 1.5), u: [0, 1, 0], v: [1, 0, 0], w: [0, 0, 1] }], kg: 0.53, p: [0, 0.61, 0], q: [0, 0, 0, 1] }),
      S = [-1.3, 1.3].map((x, i) => ({ k: 10 + i, boxes: [box([0.05, 0.05, 0.3], [x, 0.55, 0])], rub: 0.6 }));
    let fast = 0;
    for (let i = 0; i < 120; i++) {
      flow({ B: [b, r], S, y: () => 0, sec: 1 / 60, least: 9 });
      for (const x of [b, r]) fast = Math.max(fast, Math.sqrt(x.v[0] * x.v[0] + x.v[1] * x.v[1] + x.v[2] * x.v[2]));
    }
    ok.ok(fast < sp + 7, [sp, tilt, off, fast].join());
  }
});
test('처음부터 겹쳐 있던 것을 떼느라 땅속으로 밀어 넣지 않는다. 앞에서는 덩이가 40cm까지 들어갔다', () => {
  const run = (h, x, z, hit, on = 0) => {
    const b = solid({ boxes: [box([1.5, h, 0.2])], kg: 40 * h, p: [0, h + on, 0], q: [0, 0, 0, 1], v: hit ? [0, -0.5, 0.3] : [0, 0, 0] });
    b.still = hit ? 0 : 13;
    for (let i = 0; i < 3; i++) flow({ B: [b], S: [{ k: 1, boxes: [box([0.2, 0.2, 0.2], [x, 0.2, z])] }], y: () => 0, sec: 1 });
    return Math.min(...b.S.map((s) => b.p[1] + spin(b.q, s)[1] - s[3]));
  };
  for (const h of [0.03, 0.05, 0.1, 0.35]) for (const x of [0, 0.4, 0.9]) for (const z of [0, 0.15]) for (const hit of [0, 1]) ok.ok(run(h, x, z, hit) > -0.005, [h, x, z, hit, run(h, x, z, hit)].join());
  /* 짝: 받치는 쪽으로가 아니면 겹친 것은 떨어진다. 덩이의 위쪽에 겹친 널은 그 위로 올라온다 */ const up = run(0.03, 0, 0, 0, 0.36);
  ok.ok(up > 0.39, '' + up);
});
test('화로에 끼운 두 가지는 가만히 있다. 닿은 데를 한꺼번에 놓쳐 움직인다고 하지 않는다', () => {
  const lean = (a, b, p, n, part, roll) => ({ a, b, p, n, kind: 'lean', mu: 0.6, part, ...(roll ? { roll: 1 } : {}) }),
    down = [0, -0.967, 0.255],
    /* 강가의 화덕에서 뽑은 자리. 큰 가지가 땅과 화로의 턱과 작은 가지에 걸쳐 있다 */ run = (rim, small) => {
      const P = [{ c: [-0.35, -0.105, -0.145], kg: 654 }, { c: [-0.35, -0.55, -0.25], kg: 0.179 }, { c: [-0.35, -0.479, -0.446], kg: 1.486 }],
        L = [...(rim ? [lean(0, 2, [-0.35, -0.556, -0.424], down, 1, 1)] : []), ...[[0.03, -0.43], [-0.73, -0.43], [0.03, 0.07], [-0.73, 0.07]].map(([x, z]) => lean(0, -1, [x, -0.63, z], [0, 1, 0], 4)), lean(2, -1, [-0.35, -0.648, -0.774], [0, 0.967, -0.255], 1, 1)];
      if (small) L.push(...[[-0.273, -0.327], [-0.427, -0.327], [-0.427, -0.173], [-0.273, -0.173]].map(([x, z]) => lean(0, 1, [x, -0.57, z], [0, -1, 0], 4)), lean(1, 2, [-0.35, -0.531, -0.329], down, 1, 1));
      return balance(P, L).moves;
    };
  ok.deepEqual(run(1, 1), [0, 0, 0]);
  ok.equal(run(1, 0)[2], 0);
  /* 짝: 턱도 작은 가지도 없으면 땅에 닿은 끝 하나로는 못 선다 */ ok.equal(run(0, 0)[2], 1);
});
test('함께 풀어도 멎는 것은 저마다다: 하나가 떨어지는 동안 곁에 놓인 것은 멎고, 움직이는 것에 얹힌 것은 안 멎는다', () => {
  const box = (p, v = [0, 0, 0], kg = 5) => solid({ boxes: [{ c: [0, 0.1, 0], h: [0.1, 0.1, 0.1], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1], m: 1 }], kg, p, q: [0, 0, 0, 1], v }),
    r = flow({ B: [box([0, 0, 0]), box([0.6, 9, 0]), box([-0.6, 0, 0]), box([-0.6, 0.2, 0])], y: () => 0, sec: 1 });
  ok.deepEqual([r.quiet > 0, ...r.rests], [false, true, false, true, true]);
  /* 짝: 밑의 것이 미끄러져 가면 그 위의 것도 아직이다 */ const s = flow({ B: [box([0, 0, 0], [6, 0, 0], 50), box([0, 0.2, 0], [6, 0, 0])], y: () => 0, sec: 0.5 });
  ok.deepEqual(s.rests, [false, false]);
});
test('이은 데가 비틀어 버티는 힘은 한 번이다: 적힌 만큼까지는 안 돌고, 그보다 세게 비틀면 돈다', () => {
  /* 한 끝(-0.5)이 붙들린 1m 막대 3kg. 딴 끝을 F 로 들면 붙든 데에 F - 14.7 N·m 가 걸린다 */ const lift = (F, b = -1) => {
    const bar = (x) => solid({ boxes: [{ c: [0, 0, 0], h: [0.5, 0.02, 0.05], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1], m: 3 }], kg: 3, p: [x, 2, 0], q: [0, 0, 0, 1] }),
      A = bar(0),
      B = [A];
    A.push = [{ r: [0.5, 0, 0], F: [0, F, 0], v: 2 }];
    /* 짝: 붙든 것이 함께 떨어지는 무거운 것이어도 같다. 함께 떨어지므로 거기 걸리는 것은 F 그대로다 */ if (b === 0) (B.push(bar(-1)), (B[1].im /= 1e6), (B[1].iI = B[1].iI.map((v) => v / 1e6)));
    flow({ B, S: [], T: [{ a: 0, b: b === 0 ? 1 : -1, pa: [-0.5, 0, 0], pb: b === 0 ? [0.5, 0, 0] : [-0.5, 2, 0], turn: 100 }], y: () => 0, sec: 0.2 });
    return Math.abs(A.q[2]);
  };
  for (const b of [-1, 0]) {
    ok.ok(lift(95, b) < 0.01, `${b} ${lift(95, b)}`);
    ok.ok(lift(135, b) > 0.03, `${b} ${lift(135, b)}`);
  }
});
