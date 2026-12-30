// 뜨거운 것. 온도가 있는 것은 모두 준 만큼 식는다. 불은 그 가운데 제 열을 만드는 하나다. 까닭마다 뒤집은 짝을 둔다
import test from 'node:test';
import { yet } from './yet.js';
import ok from 'node:assert/strict';
import { man, rest, gulp, grip, tub, wear, pose } from './kit.js';
import { yard, live, one } from './yard.js';
import { scene, ground } from './kit4.js';
import { steady } from './skies.js';
import { load } from '../0-land/load.js';
import { settle, holds, level, loses } from '../0-kernel/heat.js';
import { leaves } from '../0-kernel/dry.js';
import { dewy, latent, steamy } from '../0-kernel/steam.js';
const { known: K } = load('brook');
const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  kinds = { 덩이돌: box('돌', [0.12, 0.1, 0.12]), 큰돌: box('돌', [0.3, 0.15, 0.3]), 천벽: box('천', [0.01, 0.1, 0.12]), 흙더미: { mat: '흙', flows: 1, fill: 1, vol: 1 / 1300 }, 이불: box('천', [0.6, 0.03, 0.5]), 돌판: box('돌', [0.6, 0.05, 0.5]), 마른덤: box('마른풀', [0.1, 0.1, 0.2], { fill: 0.4 }), 생덤: box('생풀', [0.1, 0.1, 0.2], { fill: 0.4 }) },
  Q = [0, Math.SQRT1_2, 0, Math.SQRT1_2],
  body = (w) => w.own.bodies.read.all()[0],
  /* 없는 것의 온도를 물으면 시험이 떨어진다. 0으로 받으면 부서지거나 타 없어진 것이 가장 찬 것으로 보인다 */ heat = (w, kind) => {
    const T = w.find(kind)?.s.heat;
    ok.ok(Number.isFinite(T), kind + ' 이 없거나 온도가 없다');
    return T;
  },
  /* 그 온도로 */ set = (w, k, T) => w.own.things.do.turn(k, { heat: T - w.T.of(k).s.heat }),
  chilled = (w) => body(w).g.cold;
test('주고받은 열의 합이 맞는다. 하나가 잃은 열은 다른 것이 얻었거나 공기로 나갔다. 차례를 바꿔도 같다', () => {
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i++) {
    const n = 2 + Math.floor(rnd() * 6),
      N = Array.from({ length: n }, () => ({ T: 10 + 800 * rnd() * rnd(), C: 500 + 30000 * rnd(), A: 0.02 + 0.3 * rnd(), W: rnd() < 0.3 ? 900 * rnd() : 0, ...(rnd() < 0.3 ? { by: [leaves({ A: 0.1, hc: 8, has: 1.2, most: 0.002 })] } : {}), ...(rnd() < 0.3 ? { stay: [{ at: 60, J: 90000 * rnd(), in: 0 }, { at: 100, J: 200000 * rnd(), in: 0 }] } : {}), ...(rnd() < 0.15 ? { fix: 1 } : {}) })),
      L = Array.from({ length: n }, () => ({ i: Math.floor(rnd() * n), j: Math.floor(rnd() * n), ...(rnd() < 0.5 ? { G: 6 * rnd() } : { K: 0.05 * rnd() }) })).filter((l) => l.i !== l.j),
      R = settle(N, L, 15, 60),
      gain = N.reduce((a, o, k) => a + (o.fix ? 0 : o.C * (R[k].T - o.T) + R[k].in.reduce((x, y) => x + y, 0)), 0),
      fixed = N.reduce((a, o, k) => a + (o.fix ? R[k].got : 0), 0),
      out = R.reduce((a, r) => a + r.air - r.by.reduce((x, q) => x + q[0] * 60, 0), 0),
      put = N.reduce((a, o) => a + o.W * 60, 0);
    ok.ok(Math.abs(gain + fixed + out - put) < 1e-6 * (1 + Math.abs(out) + put), `${gain} ${fixed} ${out} ${put}`);
    /* 거꾸로 늘어놓아도 끝자리까지 같다 */ const B = settle([...N].reverse(), L.map((l) => ({ ...l, i: n - 1 - l.j, j: n - 1 - l.i })), 15, 60);
    N.forEach((_, k) => ok.equal(B[n - 1 - k].T, R[k].T));
  }
  /* 식는 것은 둘레를 지나쳐 더 식지 않고, 받는 만큼에서 멎는다 */ ok.ok(settle([{ T: 700, C: 100, A: 0.3 }], [], 15, 60)[0].T >= 15 - 1e-6);
  ok.ok(Math.abs(loses(level(9000, 20), 20) - 9000) < 5);
});
test('달군 돌에 맞댄 마른 짚은 붙고, 찬 돌에 맞댄 짚은 그대로다. 맞댄 찬 돌은 데워진다', () => {
  const run = (T) => {
    const w = scene([{ kind: '덩이돌', at: { p: [0, 0, 0] } }, { kind: '짚단', at: { p: [0.42, 0, 0] } }, { kind: '돌판', at: { p: [-0.72, 0, 0] } }], { more: { kinds, top: { first: [{ s: T ? { heat: T } : {} }] } } });
    /* 붙은 짚이 돌을 도로 데우기 앞에 본다 */ w.run(180);
    return [w.fires().length > 0 || !w.find('짚단'), heat(w, '돌판'), heat(w, '덩이돌')];
  };
  const [hot, cold] = [run(800), run(0)];
  /* 여든 킬로가 넘는 판이라 통째로는 조금만 오른다 */ ok.ok(hot[0] && !cold[0] && hot[1] > cold[1] + 0.1 && hot[2] < 800, JSON.stringify([hot, cold]));
  /* 얼마나 뜨거운지를 훑는다: 붙는 온도를 넘어야 붙는다 */ ok.deepEqual([150, 300, 600].map((T) => run(T)[0]), [false, false, true]);
});
test('틈을 두고 마주 보는 것은 닿은 것이 아니다: 맞댄 짚은 붙고, 한 뼘 떨어진 짚은 비치는 열만큼 데워질 뿐이다', () => {
  const run = (gap) => {
    const w = scene([{ kind: '덩이돌', at: { p: [0, 0, 0] } }, { kind: '짚단', at: { p: [0.42 + gap, 0, 0] } }], { more: { kinds, top: { start: 23 * 3600, first: [{ s: { heat: 700 } }] } } });
    w.run(1200);
    return [w.fires().length > 0 || !w.find('짚단'), w.find('짚단')?.s.heat];
  };
  const L = [0, 0.2, 0.6].map(run);
  ok.ok(L[0][0] && !L[1][0] && !L[2][0] && L[1][1] > L[2][1] + 1, JSON.stringify(L));
});
/* 데어도 버틸 양을 실은 몸짓 */ const brave = (s) => ({ ...s, act: { ...s.act, bear: 100 } });
// 맑은 밤 한데에 누운 사람
const night = (first, S, { wears = 1, cold = 10, sec = 3600, sleepy = 5, act = rest(1e6), after } = {}) => {
  const w = scene(first, { people: [man(1, [0, 0, 0], { at: { p: [0, 0, 0], dir: [0, 1], pose: 'lie' }, body: { hunger: 5, thirst: 5, tired: 5, sleepy, gut: 0, cold }, ...(wears ? { clad: [{ kind: '옷' }] } : {}) })], plans: { 1: [[act]] }, sky: '맑음', more: { kinds, top: { start: 23 * 3600, first: S.map((s) => ({ s })) } } });
  /* 버티는 몸짓을 시작한 뒤에 첫 물건이 달궈진다. 몸짓이 없는 첫 순간의 반사에는 실은 양이 없다 */ if (after !== undefined) {
    w.run(2);
    set(w, w.find(first[0].kind).k, after);
  }
  w.run(sec);
  return { w, cold: chilled(w), hurt: Object.values(body(w).wounds).reduce((a, b) => a + b, 0) };
};
test('추운 밤 곁에 둔 달군 돌은 몸을 덥히고, 찬 돌은 덥히지 않는다. 돌은 그만큼 식는다', () => {
  const at = [{ kind: '큰돌', at: { p: [0.65, 0, 0] } }],
    hot = night(at, [{ heat: 500 }]),
    warm = night(at, [{ heat: 200 }]),
    cold = night(at, [{}]);
  ok.ok(hot.cold < warm.cold - 2 && warm.cold < cold.cold - 1, [hot.cold, warm.cold, cold.cold].join());
  ok.ok(heat(hot.w, '큰돌') < 500);
});
test('달군 돌에 살을 대면 데고, 천으로 싼 것은 안 데고도 덥다', () => {
  /* 맨살이다. 옷을 입었으면 옷이 막는다 */ const stone = (x) => ({ kind: '덩이돌', at: { p: [0.26 + x, 0, 0] } }),
    /* 뜨거워도 버티고 그대로 있는 몸이다. 반사로 물러나면 돌을 재지 못한다 */ skin = { wears: 0, act: brave(rest(1e6)) },
    bare = night([stone(0)], [], { ...skin, after: 90 }),
    wrapped = night([stone(0.02), { kind: '천벽', at: { p: [0.15, 0, 0] } }], [], { ...skin, after: 90 }),
    none = night([], [], skin);
  ok.ok(bare.hurt > 0 && wrapped.hurt === 0, [bare.hurt, wrapped.hurt].join());
  ok.ok(bare.cold < none.cold - 3 && wrapped.cold < none.cold - 3, [bare.cold, wrapped.cold, none.cold].join());
});
test('뜨거운 국은 몸을 덥히고 입을 데게 한다. 따뜻한 국은 덥히기만 하고, 찬 국은 덜 덥힌다', () => {
  const run = (T) => {
    const w = scene([{ kind: '그릇', at: { p: [0, 0, 0.4] } }, { kind: '국', n: 0.4, at: { in: 0 } }], { people: [man(1, [0, 0, 0], { body: { hunger: 50, thirst: 50, tired: 5, sleepy: 5, gut: 0, cold: 30 } })], /* 뜨거워도 그릇을 놓지 않고 마신다 */ plans: { 1: [[grip([0, 0, 0.4], '그릇'), gulp({ hand: 0, in: '국' }, 0.4), rest(1e6)].map(brave)] }, more: { top: { first: [{ s: T ? { heat: T } : {} }, { s: T ? { heat: T } : {} }] } } });
    w.run(400);
    return [chilled(w), body(w).wounds.head ?? 0];
  };
  const [hot, warm, cold] = [98, 50, 0].map(run);
  ok.ok(hot[0] < warm[0] - 1 && warm[0] < cold[0] - 1, JSON.stringify([hot, warm, cold]));
  ok.ok(hot[1] > 0 && warm[1] === 0 && cold[1] === 0);
});
test('불 곁의 돌은 불이 다한 뒤에도 한참 열을 낸다. 불이 없었으면 내지 않는다', () => {
  const run = (lit) => {
    const w = scene([{ kind: '가지', at: { p: [0, 0, 0] } }, { kind: '큰돌', at: { p: [0.42, 0, 0] } }], { light: lit ? [['가지', 0]] : [], more: { kinds } });
    w.run(4 * 3600);
    return [w.fires().length, heat(w, '큰돌')];
  };
  const [[n, hot], [, cold]] = [run(1), run(0)];
  ok.equal(n, 0);
  ok.ok(hot > cold + 5, [hot, cold].join());
});
test('같은 무게, 재질, 모양이면 산 것이었든 아니든 불에서 같은 열을 받는다. 멀면 덜, 막히면 덜 받는다', () => {
  const LUMP = { mat: '살', parts: [{ rod: [[0, 0.14, -0.85], [0, 0.14, 0.85]], r: 0.14, fill: 0.6017 }] },
    T = (dead, x, wall, lit) => {
      const w = scene([{ kind: '가지', at: { p: [x, 0, 0] } }, ...(wall ? [{ kind: '판벽', at: { p: [x / 2, 0, 0] } }] : []), ...(dead ? [] : [{ kind: '살덩이', at: { p: [0, 0, 0] } }])], { people: dead ? [man(1, [0, 0, 0], { at: { p: [0, 0, 0], dir: [0, 1], pose: 'lie' } })] : [], plans: { 1: [[rest(1e6)]] }, light: lit ? [['가지', 0]] : [], more: { kinds: { 살덩이: LUMP, 판벽: box('돌', [0.03, 0.5, 1.2]) }, truth: { 살덩이: { of: { 물: 0.7, 단백질: 0.2, 기름: 0.1 } } } } }),
        k = dead ? w.k(1) : w.find('살덩이').k;
      if (dead) w.own.bodies.do.die(k, w.own.time.read.now(), '');
      for (const n of ['heat', 'core']) w.own.things.do.turn(k, { [n]: 20 - (w.T.of(k).s[n] ?? 0) });
      w.run(1200);
      return w.T.of(k).s.heat;
    },
    /* 불에서 받은 것만: 같은 데에 불만 없는 것과의 차이. 벽은 바람과 볕도 가린다. 돌벽은 셋에 하나쯤을 지나 보낸다(burn.js 의 passes) */ run = (dead, x, wall) => T(dead, x, wall, 1) - T(dead, x, wall, 0),
    [body, lump, far, shut] = [run(1, 0.7), run(0, 0.7), run(0, 1.4), run(0, 0.7, 1)];
  ok.ok(Math.abs(body - lump) < 0.7 && lump > far + 1 && lump > 1.6 * shut, [body, lump, far, shut].join());
});
test('숨진 몸도 덴다. 산 몸처럼 피하지는 못하고, 제 열은 내지 않아 식는다', () => {
  const run = (dead, lit) => {
    const w = scene([{ kind: '짚단', at: { p: [0.75, 0, 0] } }], { light: lit ? [['짚단', 0]] : [], people: [man(1, [0, 0, 0])], plans: { 1: [[rest(1e6)]] }, sky: '맑음', more: { top: { start: 23 * 3600 } } });
    if (dead) w.bench.sub.submit([['bodies.die', w.k(1), w.own.time.read.now(), 'test']], 0);
    w.run(lit ? 500 : 3600);
    /* 낮은 불에 선 이는 다리가, 누운 이는 온몸이 덴다 */ return [Object.values(body(w).wounds).reduce((s, v) => s + v, 0), w.T.of(w.k(1)).s.heat ?? null];
  };
  ok.ok(run(1, 1)[0] > 1 && run(0, 1)[0] > 1);
  ok.equal(run(1, 0)[0], 0);
  const T = run(1, 0)[1];
  ok.ok(T !== null && T < 36 && T > 12, String(T));
});
// 타는 짚을 무엇으로 덮는다. 몇 분 뒤의 세기
const smother = (x) => {
  const w = scene([{ kind: '짚단', at: { p: [0, 0, 0] } }, ...(x ? [{ kind: x.kind, ...(x.n ? { n: x.n } : {}), at: { p: [4, 0, 0] } }] : [])], { more: { kinds }, light: [['짚단', 0]] });
  w.run(20);
  if (x) {
    const o = w.find(x.kind);
    w.bench.sub.submit([['things.move', o.k, o.n, o.at, { p: [x.off ?? 0, 0.21, 0], q: [0, 0, 0, 1] }], ...(x.wet ? [['things.turn', o.k, { wet: 1 }, '하늘이 내림']] : [])], 0);
  }
  w.run(180);
  const f = w.fires().find((q) => w.T.of(q.k)?.kind === '짚단');
  return f?.W ?? 0;
};
test('불은 덮인 만큼 공기가 모자라 여려진다. 다 막히면 꺼진다. 덜 덮으면 덜 여려진다', () => {
  const bare = smother(),
    slab = smother({ kind: '돌판' }),
    soil = [2, 8, 60].map((n) => smother({ kind: '흙더미', n })),
    quilt = smother({ kind: '이불', wet: 1 });
  ok.ok(slab < bare * 0.8 && slab > bare * 0.3, `위만 덮은 돌판 ${slab} ${bare}`);
  ok.equal(quilt, 0);
  ok.ok(soil[0] < bare && soil[1] < soil[0] && soil[2] === 0, soil.join());
  /* 옆으로 비켜 놓으면 안 꺼진다 */ ok.ok(smother({ kind: '흙더미', n: 60, off: 1.5 }) > bare * 0.9);
});
test('화덕은 둘러싼 돌이다: 이름이 달라도, 낱낱의 돌로 둘러도 같은 모양이면 같게 탄다. 돌이 없으면 다르다', () => {
  const { pit, use, ...bare } = K.kinds.화로,
    P = K.kinds.화로.parts,
    bits = Object.fromEntries(P.map((p, i) => ['낱돌' + i, { mat: '돌', parts: [{ ...p, block: [0, 0, 0] }] }])),
    run = (first) => {
      const w = scene([...first, { kind: '토막', at: { p: [-0.14, 0.06, 0], q: Q } }], { light: [['토막', 0]], more: { kinds: { 돌담: bare, ...bits, 토막: { mat: '나무', parts: [{ rod: [[0, 0.07, -0.24], [0, 0.07, 0.24]], r: 0.07 }], fill: 0.3 } } } }),
        L = [];
      for (let i = 0; i < 5; i++) {
        w.run(1800);
        const f = w.fires()[0];
        L.push(f ? [f.W, f.ember] : 0);
      }
      return L;
    };
  void pit;
  void use;
  const a = run([{ kind: '화로', at: { p: [0, 0, 0] } }]),
    b = run([{ kind: '돌담', at: { p: [0, 0, 0] } }]),
    c = run(P.map((p, i) => ({ kind: '낱돌' + i, at: { p: p.block } }))),
    none = run([]);
  ok.deepEqual(b, a);
  ok.ok(Math.abs(c[0][0] / a[0][0] - 1) < 0.02, JSON.stringify([a, c]));
  ok.ok(none[0][0] > a[0][0] * 1.25, JSON.stringify([a, none]));
});
test('실제와 견준다: 장작 한 단(1.5kg)은 한 시간 반쯤 불꽃으로 타고, 그 숯은 두어 시간, 재에 묻으면 하룻밤을 간다', () => {
  const life = (s, ash) => {
    const w = scene([{ kind: '화로', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p: s ? [-0.07, 0.06, 0] : [-0.25, 0.06, 0], q: Q } }, ...(ash ? [{ kind: '재', n: ash, at: { p: [-0.07, 0.06, 0] } }] : [])], { light: [['가지', 0]], more: { top: { first: [{}, { s: s ? { burnt: 0.895 } : {} }] } } });
    let flame = 0;
    for (let i = 1; i < 90; i++) {
      w.run(600);
      if (w.fires().some((f) => !f.ember)) flame = i / 6;
      if (!w.fires().length) return [flame, i / 6];
    }
    return [flame, 15];
  };
  const [flame, all] = life(0, 0);
  ok.ok(flame > 0.8 && flame < 2, String(flame));
  ok.ok(all - flame > 1.2 && all - flame < 4, String(all));
  const L = [0, 0.2, 0.6, 1.5].map((n) => life(1, n)[1]);
  ok.ok(L.every((v, i) => !i || v > L[i - 1]), L.join());
  ok.ok(L[2] > 7 && L[2] < 13, L.join());
});
// 옷에 불이 붙은 사람
const ablaze = () => {
  const w = scene([{ kind: '옷', at: { p: [-2, 0, 0.4] } }, { kind: '양동이', at: { p: [0, 0, 3] } }, { kind: '물', n: 8, at: { in: 1 } }], { people: [man(1, [-2, 0, 0])], plans: { 1: [[grip([-2, 0, 0.4], '옷'), wear(0), rest(1e6)]] } });
  w.run(40);
  const o = w.find('옷');
  set(w, o.k, 500);
  w.own.fire.do.light({ k: o.k, t: w.own.time.read.now() });
  return w;
};
test('입은 옷에 불이 붙으면 살이 덴다. 물을 맞거나 물에 들면 꺼진다', () => {
  const a = ablaze();
  a.run(130);
  ok.ok(body(a).wounds.body > 10, JSON.stringify(body(a).wounds));
  const b = ablaze(),
    p = b.at(1);
  b.bench.sub.submit([['things.gain', { kind: '물', n: 5 }, { p: [p[0], p[1] + 1.5, p[2]] }, '하늘이 내림']], 0);
  b.run(130);
  ok.equal(b.fires().length, 0);
  ok.ok((body(b).wounds.body ?? 0) < 5, JSON.stringify(body(b).wounds));
  /* 물에 떠 있는 사람 */ const deep = (cm) => {
    const c = scene([], { ground: ground(() => -cm, () => Math.max(0, cm - 5)), people: [man(1, [0, cm > 5 ? -0.5 : 0, 0], { clad: [{ kind: '옷' }] })], plans: { 1: [[rest(1e6)]] } }),
      o = c.find('옷');
    set(c, o.k, 500);
    c.own.fire.do.light({ k: o.k, t: c.own.time.read.now() });
    /* 처음에는 물속에 서 있다. 첫 분에 떠올라 눕고 그다음 분에 꺼진다. 살에 밴 기름도 함께 타므로 옷의 불만 센다 */ c.run(130);
    return c.own.fire.read.of(o.k) ? 1 : 0;
  };
  ok.deepEqual([deep(0), deep(240)], [1, 0]);
});
test('타는 옷은 그 온도로 살에 닿아 있다. 속에 한 벌 더 입었으면 덜 데우고, 안 타면 안 데운다', () => {
  const run = (n, lit) => {
    const w = scene([], { people: [man(1, [0, 0, 0], { clad: Array.from({ length: n }, () => ({ kind: '옷' })) })], plans: { 1: [[rest(1e6)]] } }),
      o = w.T.worn(w.k(1)).reduce((a, b) => (b.at.i > a.at.i ? b : a));
    if (lit) w.own.fire.do.light({ k: o.k, t: w.own.time.read.now() });
    w.run(120);
    return w.T.of(w.k(1)).s.heat;
  };
  const [one, two, none] = [run(1, 1), run(2, 1), run(1, 0)];
  ok.ok(one > two + 3 && two > none + 3 && none < 35, [one, two, none].join());
});
test('불 곁의 옷은 바닥에 놓였든 입었든 데워진다. 멀면 덜 데워진다', () => {
  const run = (how, x) => {
    const w = scene([{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '옷', at: { p: [x, 0, 0] } }], { people: how ? [man(1, [x, 0, 0.5])] : [], plans: { 1: [[grip([x, 0, 0], '옷'), wear(0), { act: { do: 'go', path: [[x, 0, 0]], pace: 0.3 } }, rest(3000)]] } });
    w.run(40);
    set(w, w.find('짚단').k, 500);
    w.own.fire.do.light({ k: w.find('짚단').k, t: w.own.time.read.now() });
    /* 짚이 다 뜨거워지는 데 몇 분 걸린다 */ w.run(240);
    return heat(w, '옷');
  };
  const [a, b, c] = [run(0, 0.9), run(1, 0.9), run(1, 1.8)];
  /* 개어 놓은 것은 두꺼워 속이 천천히 데워진다(처음 22도) */ ok.ok(a > 32 && b > 50 && c < b - 10, [a, b, c].join());
});
test('마른 덤불은 붙고 생 덤불은 품은 물이 마를 때까지 안 붙는다. 산 것이라는 표시는 없다', () => {
  const run = (kind) => {
    const w = scene([{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind, at: { p: [0.45, 0, 0] } }], { more: { kinds }, light: [['짚단', 0]] });
    for (let i = 1; i < 12; i++) {
      w.run(60);
      const o = w.find(kind);
      if (!o || w.own.fire.read.of(o.k)) return i;
    }
    return 99;
  };
  const dry = run('마른덤'),
    raw = run('생덤');
  ok.ok(dry <= 2 && raw > dry, [dry, raw].join());
});
test('물은 많이 부을수록 빨리 끈다. 모자라면 못 끈다. 곁에 고인 물도 퍼져 끈다', () => {
  const run = (n) => {
    const w = scene([{ kind: '짚단', at: { p: [0, 0, 0] } }], { light: [['짚단', 0]] });
    w.run(120);
    w.bench.sub.submit([['things.gain', { kind: '물', n }, { p: [0, 0.3, 0] }, '하늘이 내림']], 0);
    w.run(2);
    return w.fires().length;
  };
  ok.deepEqual([0.1, 0.25, 3, 8].map(run), [1, 1, 0, 0]);
  const pool = (n) => {
    const w = scene([{ kind: '가지', at: { p: [0, 0, 0] } }], { light: [['가지', 0]], more: { top: { first: [{ s: { burnt: 0.895 } }] } } });
    if (n) w.bench.sub.submit([['things.gain', { kind: '물', n }, { p: [0.14, 0, 0] }, '하늘이 내림']], 0);
    for (let i = 1; i < 20; i++) {
      w.run(60);
      if (!w.fires().length) return i;
    }
    return 99;
  };
  /* 토막에 담긴 열은 500J/도 × 325도 = 160kJ, 물 1kg 이 앗는 열은 2.6MJ 다: 0.02kg(50kJ)으로는 안 꺼지고 0.4kg 이면 꺼진다 */ const L = [0, 0.02, 0.4, 2, 8].map(pool);
  ok.ok(L[0] === 99 && L[1] === 99 && L[2] < 5 && L[3] <= L[2] && L[4] <= L[3], L.join());
});
// 산 몸이 가만히 누운 자리. 깐 것 · 덮은 것 · 입은 것과 그 온도
const LIE = { 이불: box('천', [0.7, 0.03, 0.95], { fill: 0.2 }), 널: box('나무', [0.7, 0.01, 0.95]), 돌판: box('돌', [0.7, 0.05, 0.95]), 돌: box('돌', [0.15, 0.1, 0.15]) },
  bed = ({ under, over, clad = ['옷'], T, at, air = 5, cold = 0, start = 23 }) => {
    const y = under ? 2 * LIE[under].parts[0].h[1] : 0,
      w = scene([...(under ? [{ kind: under, at: { p: [0, 0, 0] } }] : []), ...(at ? [{ kind: at, at: { p: [4, 0, 0] } }] : [])], {
        people: [man(1, [0, y, 0], { at: { p: [0, y, 0], dir: [0, 1], pose: 'lie' }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold }, clad: clad.map((kind) => ({ kind })) })],
        plans: { 1: [[rest(1e6)]] },
        sky: { air: { day: air, night: air } },
        more: { kinds: LIE, top: { start: start * 3600, first: under || at ? [{ s: T === undefined ? {} : { heat: T } }] : [] } },
      });
    if (over) w.own.things.do.gain({ kind: over, n: 1, s: T === undefined ? {} : { heat: T } }, { on: w.k(1), p: [0, w.T.form(w.k(1)).hi[1], 0] }, 999);
    return w;
  };
test('몸과 바깥 사이에 낀 것은 입었든 덮었든 깔았든 저마다 제 자리의 온도를 지닌다. 곁에 뜨거운 것이 없어도 그렇다', () => {
  const w = bed({ clad: ['옷', '옷', '옷'], air: 12 });
  w.run(3600);
  const L = w.T.worn(w.k(1))
    .map((o) => o.s.heat)
    .sort((a, b) => a - b);
  ok.ok(L[0] > 14 && L[1] > L[0] + 1 && L[2] > L[1] + 1 && L[2] < 36, L.join());
  const v = bed({ under: '널', over: '이불', air: 12 });
  v.run(3600);
  const spot = (kind) => heat(v, kind) + (v.find(kind).s.spot ?? 0);
  ok.ok(spot('이불') > 18 && heat(v, '이불') < spot('이불') - 1, String(spot('이불')));
  /* 짝: 사람이 없으면 밤새 식기만 한다 */ const u = scene([{ kind: '널', at: { p: [0, 0, 0] } }], { sky: { air: { day: 12, night: 12 } }, more: { kinds: LIE, top: { start: 23 * 3600 } } });
  u.run(3600);
  ok.ok(heat(u, '널') < heat(v, '널') - 2, [heat(u, '널'), heat(v, '널')].join());
});
/* 널의 가운데 온도가 공기와 같아지면(몸이 데운 데와 밤하늘에 식은 데가 비긴다) 데워진 데를 0으로 자른다(mantle 의 split). 바닥의 바람이 1.16에서 0.22m/s로 준 뒤에 드러났다 */ test('누운 몸 밑의 널은 몸이 닿은 데가 따뜻하다', () => {
  const v = bed({ under: '널', over: '이불', air: 12 });
  v.run(3600);
  ok.ok(heat(v, '널') + (v.find('널').s.spot ?? 0) > 13);
});
test('닿은 것이 1도 다를 때마다 추위가 다르다. 찬 것에는 잃고 뜨거운 것에게는 얻는다. 저쪽은 그만큼 달라진다', () => {
  for (const clad of [['옷'], []]) {
    const L = [5, 8, 12, 16, 20, 40].map((T) => {
      const w = bed({ under: '돌판', T, cold: 20, air: 14, clad });
      w.run(clad.length ? 3600 : 900);
      return [T, chilled(w), heat(w, '돌판')];
    });
    L.forEach(([T, c], i) => i && ok.ok((L[i - 1][1] - c) / (T - L[i - 1][0]) > (clad.length ? 0.3 : 0.1), JSON.stringify(L)));
    ok.ok(L[0][2] > 5.05, '누운 데가 데워진다');
  }
});
test('바깥보다 찬 것도 제 온도를 지니고, 조금씩 식는 것도 끝까지 식는다', () => {
  const day = bed({ under: '돌판', T: 3, air: 30, cold: 40, start: 11 }),
    even = bed({ under: '돌판', T: 30, air: 30, cold: 40, start: 11 });
  for (const w of [day, even]) w.run(1200);
  ok.ok(heat(day, '돌판') < 15 && chilled(day) > chilled(even) + 3, [heat(day, '돌판'), chilled(day), chilled(even)].join());
  /* 곁에 아무도 없어도 같다 */ const w = bed({ at: '돌', T: 14 }),
    v = bed({ at: '돌', T: 3, air: 30, start: 11 });
  v.run(1200);
  ok.ok(heat(v, '돌') > 3.5 && heat(v, '돌') < 15, String(heat(v, '돌')));
  /* 14도 돌은 5도 밤에 새벽까지 식고, 해가 오르면 볕에 도로 데워진다 */ w.run(7 * 3600);
  const dawn = heat(w, '돌');
  w.run(5 * 3600);
  v.run(12 * 3600);
  ok.ok(dawn < 7 && heat(w, '돌') > dawn + 3 && heat(v, '돌') > 28.5, [dawn, heat(w, '돌'), heat(v, '돌')].join());
});
test('큰 것은 제 무게만큼 열을 지닌다. 같은 온도라도 두꺼운 것이 오래 덥히고, 한 데만 데워진 것도 합이 맞는다', () => {
  const run = (kind) => {
    const w = bed({ under: kind, T: 45, cold: 30 });
    w.run(3600);
    return [heat(w, kind), chilled(w)];
  };
  const [thin, thick] = [run('널'), run('돌판')];
  ok.ok(thick[0] > thin[0] + 10 && thick[1] < thin[1] - 3, JSON.stringify([thin, thick]));
});
// 놓아둔 것 하나와 그 둘레. 하늘과 땅만 바꾼다
const lone = ({ T = 90, sky = {}, g, first = [], kind = '덩이돌', n = 1, at = [0, 0, 0], sec = 1800, start = 10, more = {}, light = [], people = [], plans = {}, S = {} } = {}) => {
  const w = scene([{ kind, n, at: { p: at } }, ...first], { ground: g, people, plans, light, more: { kinds: { ...kinds, ...LIE, ...more }, top: { start: start * 3600, sky: steady(sky), first: [{ s: { ...(T === null ? {} : { heat: T }), ...S } }] } } });
  w.run(sec);
  return w;
};
const order = (L, by, name) => L.forEach((v, i) => i && ok.ok(L[i - 1] > v + by, `${name}: ${L.map((x) => x.toFixed(3)).join(' > ')}`));
test('식는 것은 무엇에 둘러싸였느냐를 따른다: 바람이 셀수록, 물에 잠기면 더. 곁에 사람이 없어도 같다', () => {
  order([0.1, 4.5, 15].map((wind) => heat(lone({ sky: { wind } }), '덩이돌')), 0.5, '바람');
  order([lone(), lone({ g: ground(() => -50, () => 40), at: [0, -0.5, 0] })].map((w) => heat(w, '덩이돌')), 5, '물');
  /* 물이 겉의 반만 덮으면 그 사이다 */ const half = heat(lone({ g: ground(() => -50, () => 10), at: [0, -0.5, 0] }), '덩이돌');
  ok.ok(half < heat(lone(), '덩이돌') && half > heat(lone({ g: ground(() => -50, () => 40), at: [0, -0.5, 0] }), '덩이돌'), String(half));
  /* 물이 조금씩 오를 때마다 조금씩 더 식는다 */ order([0, 3, 6, 9, 12, 15, 18].map((cm) => heat(lone({ g: ground(() => -50, () => cm), at: [0, -0.5, 0], sec: 600 }), '덩이돌')), 0.2, '물의 깊이');
  /* 물속에서 손에 쥔 돌도 물에 식는다. 쥔 채 물 밖이면 천천히 식는다 */ const held = (deep) => {
    const w = scene([{ kind: '조약돌', at: { p: [0, -deep, 0.4] } }], { ground: deep ? ground(() => -90, () => 90) : ground(), people: [man(1, [0, -deep, 0])], plans: { 1: [[grip([0, -deep, 0.4], '조약돌'), { act: { do: 'pose', pose: 'sit' } }, rest(1e6)]] }, more: { kinds: { 조약돌: box('돌', [0.05, 0.05, 0.05]) } } }),
      o = () => w.find('조약돌');
    w.run(8);
    ok.ok(o().at.hand, '쥐었다');
    set(w, o().k, 60);
    w.run(600);
    return heat(w, '조약돌');
  };
  order([held(0), held(0.9)], 8, '쥔 돌');
  /* 찬 것은 거꾸로 바람이 셀수록 빨리 데워진다 */ order([15, 4.5, 0.1].map((wind) => heat(lone({ T: 2, sky: { wind } }), '덩이돌')), 0.3, '찬 돌');
});
test('밤의 겉은 하늘이 보이는 만큼 식는다. 위를 가리면 덜 식는다. 가린 것이 무엇이든 같다', () => {
  /* 공기가 말라 안개가 안 끼는 밤이다 */ const T = ({ sky, ...o }) => heat(lone({ T: 14, sky: { wind: 0.5, air: { day: 12, night: 12 }, damp: 2, ...sky }, start: 23, sec: 7200, ...o }), '덩이돌'),
    /* 네 다리로 선 지붕. 다리가 없으면 떨어져 밑의 돌을 부순다 */ roof = (mat) => ({ first: [{ kind: '덮개', at: { p: [0, 0, 0] } }], more: { 덮개: { mat, parts: [{ block: [0, 2, 0], h: [2, 0.05, 2] }, ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ({ block: [1.9 * x, 0.975, 1.9 * z], h: [0.05, 0.975, 0.05] }))] } } }),
    [bare, wood, stone, cloud] = [T({}), T(roof('나무')), T(roof('돌')), T({ sky: { cover: 1 } })];
  ok.ok(wood > bare + 0.3 && Math.abs(wood - stone) < 0.05 && cloud > bare + 0.3, [bare, wood, stone, cloud].join());
  /* 처음 온도를 안 적은 돌도 똑같이 식고, 공기와 비슷한 데서 시작했다고 멈추지 않는다 */ const L = [null, 11.7, 12.3].map((T0) => T({ T: T0, sec: 6 * 3600 }));
  ok.ok(Math.max(...L) < 10 && Math.max(...L) - Math.min(...L) < 0.3, L.join());
});
test('움직이는 것에는 그만큼 바람이 스친다: 든 불은 뛰면 세지고 젖은 옷은 걸을수록 빨리 마른다', () => {
  /* 바람 없는 날 횃불을 쥐고 젖은 옷을 입은 이가 머물거나 오간다. pace 0이면 머문다 */ const run = (pace, sec = 900) => {
    const w = scene([{ kind: '가지', at: { p: [-6.6, 0, 0] } }], {
      people: [man(1, [-7, 0, 0], { body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 }, clad: [{ kind: '옷' }] })],
      /* 뜨거워도 횃불을 놓지 않는다 */ plans: { 1: [[grip([-6.6, 0, 0], '가지'), ...(pace ? Array.from({ length: 200 }, (_, i) => ({ act: { do: 'go', path: [[i % 2 ? -7 : 7, 0, 0]], pace } })) : [rest(1e6)])].map(brave)] },
      more: { top: { start: 36000, sky: steady({ wind: 0.1, air: { day: 14, night: 14 } }) } },
    });
    w.run(10);
    w.own.things.do.turn(w.find('옷').k, { wet: 0.9 });
    set(w, w.find('가지').k, 500);
    w.own.fire.do.light({ k: w.find('가지').k, t: w.own.time.read.now() });
    w.run(sec);
    return [w.find('가지')?.s.burnt ?? 1, -w.out()['마름']];
  };
  const L = [0, 0.3, 1].map((v) => run(v));
  /* 불꽃은 제가 끌어올리는 바람보다 센 바람이라야 더 세다. 걷는 만큼으로는 그대로다 */ order([L[2][0], L[0][0]], 0.005, '탄 몫');
  /* 뛰는 이는 땀이 옷을 도로 적시므로 옷에 남은 물이 아니라 공기로 간 물을 잰다 */ order(L.map((x) => x[1]).reverse(), 0.05, '마른 물');
});
test('밑의 땅이 꺼지면 닿은 데가 준다. 저장해 이어도 같다', () => {
  const w = bed({ clad: [], air: 14 }),
    soil = (x) => x.bench.from.bonds.view(x.k(1)).soil.S;
  w.run(5);
  const a = soil(w),
    b = w.T.boxes(w.k(1), w.own.time.read.now())[0],
    c = w.own.ground.read.cellOf(b.c[0], b.c[2]);
  w.own.ground.do.dig(c, -0.3);
  w.run(2);
  ok.ok(soil(w) < a - 0.05 && soil(w) > 0, `${a} ${soil(w)}`);
});
test('김의 누름과 김이 되는 열은 증기표(NISTIR 5078)의 값이다. 끓는 온도는 누름이 둘레와 같아지는 데다', () => {
  for (const [T, p, L] of [[0.01, 0.6117, 2500.9], [20, 2.3393, 2453.5], [50, 12.352, 2381.9], [100, 101.42, 2256.4], [120, 198.67, 2202.1], [150, 476.16, 2113.7], [168, 754.62, 2055.6], [200, 1554.9, 1939.7], [250, 3976.2, 1715.2]]) {
    ok.ok(Math.abs(steamy(T) / p - 1) < 2e-4, `${T}도 ${steamy(T)}`);
    ok.ok(Math.abs(latent(T) / (L * 1000) - 1) < 0.015, `${T}도 ${latent(T)}`);
  }
  ok.ok(Math.abs(dewy(101.325) - 99.97) < 0.02 && Math.abs(dewy(740) - 167) < 1 && Math.abs(dewy(steamy(13)) - 13) < 1e-6);
});
test('녹고 끓는 동안은 온도가 머문다. 지닌 열에서 온도와 바뀐 몫이 함께 나온다', () => {
  /* 물 1kg: 0도에서 334kJ, 100도에서 2.25MJ */ const water = [{ at: 0, J: 334000 }, { at: 100, J: 2.25e6 }],
    at = (H) => holds(4190, H, water);
  ok.deepEqual([at(-41900), at(100000), at(334000 + 41900), at(334000 + 419000 + 1e6)].map((x) => [Math.round(x.T * 1e6) / 1e6, ...x.in]), [[-10, 0, 0], [0, 100000, 0], [10, 334000, 0], [100, 334000, 1e6]]);
  /* 식을 때도 같은 길을 되짚는다: 5도 물이 영하 10도 둘레에서 0도에 머물다 다 언 뒤에야 더 식는다 */ let n = { T: 5, C: 4190, A: 0.1, stay: [{ at: 0, J: 334000, in: 334000 }] };
  const L = [];
  for (let i = 0; i < 80; i++) {
    const [r] = settle([n], [], -10, 3600);
    n = { ...n, T: r.T, stay: [{ ...n.stay[0], in: r.in[0] }] };
    L.push([r.T, r.in[0]]);
  }
  const zero = L.filter(([T]) => T === 0).length,
    cold = L.filter(([T]) => T > 0).length;
  ok.ok(zero > 5 * cold && L.at(-1)[0] < -9.5 && L.at(-1)[1] === 0, JSON.stringify([zero, cold, L.at(-1)]));
});
test('담긴 것과 그릇은 지닌 열을 합쳐 한 온도가 된다. 부은 물의 열은 사라지지 않고, 찬 물이 달군 솥에서 없던 열을 얻지도 않는다', () => {
  const mix = (pot, T, Tw) => {
      const w = scene([{ kind: pot, at: { p: [0, 0, 0] } }, { kind: '물', n: 2, at: { in: 0 } }], { more: { top: { start: 36000, sky: steady({ wind: 0, air: { day: 10, night: 10 } }) } } }),
        o = w.find(pot),
        c = w.T.dry(o.k) * w.bench.from.cloak.of(o).c;
      if (T !== null) set(w, o.k, T);
      if (Tw !== null) set(w, w.find('물').k, Tw);
      w.run(60);
      return [w.find('물').s.heat, w.find(pot).s.heat, (c * (T ?? 10) + 8380 * (Tw ?? 10)) / (c + 8380)];
    },
    L = [mix('양동이', null, 90), mix('솥', 200, null)];
  /* 한 분 사이에 공기로 조금 나간다 */ for (const [a, b, want] of L) ok.ok(a === b && a <= want + 0.01 && a > want - 6, JSON.stringify(L));
});
test('김으로 나간 물은 제 열을 가지고 간다. 공기가 마를수록 물이 더 줄고 더 식고, 식은 차이는 더 나간 물이 가져간 열이다', () => {
  const run = (damp) => {
    const w = scene([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '물', n: 2, at: { in: 0 } }], { more: { kinds: { 대야: K.kinds.대야 }, top: { start: 36000, sky: steady({ wind: 1, cover: 1, air: { day: 22, night: 22 }, damp }) } } });
    for (const kind of ['대야', '물']) set(w, w.find(kind).k, 60);
    w.run(600);
    return [2 - w.find('물').n, w.find('물').s.heat, w.T.dry(w.find('대야').k) * w.bench.from.cloak.of(w.find('대야')).c];
  };
  const [a, b] = [run(2), run(18)],
    /* 더 식은 만큼의 열과 더 나간 물이 가져간 열 */ less = (b[1] - a[1]) * (a[2] + 2 * 4190),
    more = (a[0] - b[0]) * latent(50);
  ok.ok(a[0] > b[0] && a[1] < b[1] - 0.2, JSON.stringify([a, b]));
  /* 더 식은 쪽은 공기로는 그만큼 덜 잃는다 */ ok.ok(less < more && less > 0.6 * more, `${less} ${more}`);
});
test('그릇의 물낯도 제 자리의 바람과 볕을 만난다. 깊이 든 물일수록 덜하다', () => {
  const run = (n, sky, h = 0.08, start = 10, hours = 4) => {
    const w = scene([{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '물', n, at: { in: 0 } }], { more: { kinds: { 통: { mat: '나무', holds: 100, parts: tub([0.2, h, 0.2], 0.01) } }, top: { start: start * 3600, sky: steady({ damp: 5, ...sky }) } } });
    w.run(hours * 3600);
    return n - (w.find('물')?.n ?? 0);
  };
  order([12, 4.5, 0.5].map((wind) => run(8, { wind })), 0.01, '바람');
  /* 덮인 하늘도 고른 빛을 내려보내므로 아주 없는 것보다는 덜 벌어진다 */ order([run(8, { wind: 1 }), run(8, { wind: 1, cover: 1 })], 0.005, '볕');
  /* 볕이 있으면 적은 물이 먼저 데워져 더 마르므로 흐린 밤에 견준다(흐린 낮에도 고른 빛은 든다). 반쯤만 내려가도 바람이 거의 안 든다. 그 밑으로는 잔잔한 물낯이다 */ order([run(100, { wind: 8, cover: 1 }, 0.5, 21, 8), run(50, { wind: 8, cover: 1 }, 0.5, 21, 8)], 0.02, '깊이');
  /* 반 밑으로는 스치는 것이 같다. 적은 물이 공기의 온도에 먼저 닿는 만큼만 다르다 */ const [half, least] = [50, 3].map((n) => run(n, { wind: 8, cover: 1 }, 0.5, 21, 8));
  ok.ok(Math.abs(half - least) < 0.1 * half, `${half} ${least}`);
});
test('1도 데우는 열은 섞을 때와 데울 때가 하나다. 무엇이든 껍질과 속을 더하면 그 물건의 열이다', () => {
  for (const [kind, s] of [['꽃', {}], ['빵', {}], ['나물', { sere: 0.5 }], ['옷', { wet: 0.8 }], ['마', { wet: 0.1 }], ['돌', {}]]) {
    const w = scene([{ kind, at: { p: [0, 0, 0] } }], { more: { kinds: { 꽃: box('생풀', [0.05, 0.05, 0.05], { fill: 0.1 }), 빵: K.kinds.빵 ?? box('날것', [0.1, 0.05, 0.1]), 나물: K.kinds.나물, 마: K.kinds.마 }, top: { first: [{ s }] } } }),
      k = w.find(kind).k,
      { C, deep } = w.bench.from.burn.rind(k);
    ok.ok(Math.abs((C + deep) / w.T.warmth(k) - 1) < 1e-9, `${kind} ${C + deep} ${w.T.warmth(k)}`);
  }
});
// 가만있는 몸 하나. 바람 없는 흐린 밤
const alone = ({ air, damp = Math.min(air - 5, 12), h, clad = 0, ...who }) => {
  const w = scene([], { people: [man(1, [0, 0, 0], { body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 }, clad: Array.from({ length: clad }, () => ({ kind: '옷' })), at: { p: [0, 0, 0], dir: [0, 1], pose: 'sit' }, ...who })], plans: { 1: [[rest(1e7)]] }, more: { top: { start: 23 * 3600, sky: steady({ wind: 0.1, cover: 1, air: { day: air, night: air }, damp }) } } });
  let died = Infinity;
  for (let i = 1; i <= h * 6 && died === Infinity; i++) {
    w.run(600);
    if (!body(w).alive) died = i / 6;
  }
  return { w, died, ...w.bench.from.blood.now(body(w).k), wet: w.T.of(body(w).k).s.wet ?? 0, thirst: body(w).g.thirst };
};
test('산 몸도 바깥 온도를 끝까지 따라간다. 추울수록, 가벼울수록 빨리 숨지고, 숨진 뒤에도 같은 몸이 이어서 식는다', () => {
  const [mild, frost, bitter] = [0, -30, -60].map((air) => alone({ air, h: 10 })),
    kid = alone({ air: -30, h: 10, tall: 1.05, kg: 17 });
  ok.ok(mild.died === Infinity && mild.T[1] > 36, JSON.stringify(mild.T));
  ok.ok(bitter.died < frost.died && kid.died < frost.died, [mild.died, frost.died, bitter.died, kid.died].join());
  /* 짝: 숨진 몸은 여느 물건이다 */ const { w } = bitter,
    k = body(w).k,
    was = w.T.of(k).s.core;
  w.run(6 * 3600);
  ok.ok(w.T.of(k).s.core < was - 5 && w.T.of(k).s.heat > -61, [was, w.T.of(k).s.core].join());
});
test('더위는 땀이 마르는 만큼 견딘다. 마른 45도는 견디고 축축한 45도는 못 견딘다. 땀은 목마름으로 나간다', () => {
  const [spring, dry, damp] = [alone({ air: 24, h: 8 }), alone({ air: 45, damp: 10, h: 8 }), alone({ air: 45, damp: 38, h: 8 })];
  ok.ok(dry.died === Infinity && dry.T[1] < 38.5 && damp.died < 8, [dry.T, damp.died].join());
  ok.ok(dry.thirst > spring.thirst + 20 && dry.wet < 0.1 && damp.wet > 0.8, [spring.thirst, dry.thirst, dry.wet, damp.wet].join());
  /* 짝: 실제의 한계는 젖은 온도 35도쯤이다(Sherwood · Huber 2010). 그 밑이면 아슬하게 버틴다 */ const edge = alone({ air: 36, damp: 33.5, h: 8 });
  ok.ok(edge.died === Infinity && edge.T[1] > 37.2, JSON.stringify(edge.T));
});
test('붙들어 둔 답은 그 답이 읽는 것이 하나라도 달라지면 다시 센다: 젖은 덮개가 마르는 동안에도 이은 세계와 닿은 넓이가 같다', () => {
  const kinds = { 발: box('마른풀', [0.5, 0.02, 0.5], { fill: 0.2 }), 돌판: box('돌', [0.4, 0.05, 0.4]) },
    more = { kinds, top: { start: 36000, sky: steady({ wind: 8 }), first: [{ s: { heat: 40 } }, { s: { wet: 0.9 } }] } },
    first = [{ kind: '돌판', at: { p: [0, 0, 0] } }, { kind: '발', at: { p: [0, 0.1, 0] } }],
    w = scene(first, { more }),
    of = (x) => JSON.stringify(x.bench.from.bonds.of(x.find('돌판').k)),
    was = of(w);
  w.run(3600);
  const s = scene(first, { more, saved: w.save() });
  ok.ok(w.find('발').s.wet < 0.8 && of(w) !== was);
  ok.equal(of(s), of(w));
});
test('볕은 해를 마주 보는 만큼, 그 빛깔이 먹는 만큼 데운다. 빛깔이 달라도 볕이 없으면 같다', () => {
  const run = (hue, start) => {
    const w = scene([{ kind: '판돌', at: { p: [0, 0, 0] } }], { sky: '맑음', more: { kinds: { 판돌: { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.2, 0.05, 0.2] }] } }, truth: { 판돌: { hue: [hue, hue, hue] } }, top: { start: start * 3600 } } });
    w.run(3 * 3600);
    return w.T.of(w.find('판돌').k).s.heat;
  };
  order([run(0.05, 10), run(0.5, 10), run(0.95, 10)], 3, '검을수록 볕에 덥다');
  ok.ok(Math.abs(run(0.95, 22) - run(0.05, 22)) < 0.01, '밤에는 빛깔을 안 읽는다');
});
test('땀에 섞여 나온 기름은 그 땅에 흙이 있든 없든 살에 남고, 몸에서 준 만큼이다', () => {
  const run = (kinds, day) => {
    const w = scene([], { people: [man(1, [0, 0, 0], { body: { heat: 60, hunger: 10, thirst: 10 } })], plans: { 1: [[rest(1e6)]] }, sky: { air: { day, night: day } }, more: { kinds } });
    w.run(1800);
    return w.T.all().filter((o) => o.at.smear === w.k(1) && o.kind === '기름').reduce((s, o) => s + o.n, 0);
  };
  const [bare, soil, cool] = [run({}, 38), run({ 흙: { mat: '흙', flows: 1 } }, 38), run({}, 5)];
  ok.ok(bare > 1e-4 && Math.abs(bare - soil) < 1e-9 && cool < bare / 5, `${bare} ${soil} ${cool}`);
});
test('땅은 닿은 때부터 데워진다. 처음에는 열을 많이 앗고 갈수록 덜 앗으며, 딴 데로 옮겨 누우면 도로 많이 앗는다. 열이 잘 가는 땅일수록 더 춥고, 몸이든 돌이든 같다', () => {
  const lies = (x) => {
      const Y = yard('brook', { sky: { air: { day: 10, night: 10 } }, air: { day: 10, night: 10 }, start: 21 * 3600, people: [one(1, [0, 0, 0], { body: { cold: 0 } })], first: [{ kind: '돌', at: { p: [3, 0, 3] } }] });
      Y.truth.mats = { ...Y.truth.mats, 흙: { ...Y.truth.mats.흙, lead: Y.truth.mats.흙.lead * x } };
      const w = live(Y, { plans: { 1: [[pose('lie', [0, 0, 0], [0, 1]), rest(3600)], [pose('stand', [1, 0, 0]), pose('lie', [1, 0, 0], [0, 1]), rest(1e6)]] } }),
        R = (k) => w.bench.from.mantle.skin(k).soil.R,
        me = w.k(1);
      w.run(60);
      const L = [R(me)],
        s = [R(w.all('돌')[0].k)];
      w.run(3500);
      L.push(R(me));
      s.push(R(w.all('돌')[0].k));
      const cold = w.bench.from.blood.now(me).cold;
      w.run(120);
      return { L: [...L, R(me)], s, cold };
    },
    [low, now, high] = [0.1, 1, 10].map(lies);
  ok.ok(now.L[1] > 2 * now.L[0] && now.L[2] < 1.5 * now.L[0] && now.s[1] > 1.1 * now.s[0], JSON.stringify(now));
  /* 한 시간 뒤: √(0.5 × 1600 × 1000 ÷ 3600π) = 8.4 에 옆으로 새는 만큼을 더한 것 */ ok.ok(Math.abs(now.L[1] - 0.14) < 0.02, String(now.L[1]));
  ok.ok(high.cold > now.cold + 2 && now.cold > low.cold + 2, JSON.stringify([low.cold, now.cold, high.cold]));
});
