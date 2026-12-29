// 불과 열. 타는 것은 난 열만큼 줄고, 숯이 되고, 재가 되고, 옮고, 물에 꺼진다
import test from 'node:test';
import ok from 'node:assert/strict';
import { tub } from './kit.js';
import { scene, ground } from './kit4.js';
import { steady } from './skies.js';
import { load } from '../0-land/load.js';
import { build } from '../3-run/build.js';
import { make as commonOf } from '../2-mind/common.js';
import { make as natureOf } from '../2-mind/nature.js';
import { moved } from '../0-kernel/shape.js';
const { known: K } = load('brook');
/* 지운 옛 갈래로 돌던 시험. 처음 기억을 지닌 새 마음으로 옮겨야 선다 */ const OLD = { skip: '서지 않음: 새 마음으로 옮길 것' };
const HOME = { kind: '화로', at: { p: [0, 0, 0] } },
  IN = [-0.25, 0.06, 0],
  FUEL = { kind: '가지', at: { p: IN, q: [0, 0.7071067811865476, 0, 0.7071067811865476] } };
test('화덕의 가지는 난 열만큼만 준다. 다 타면 숯이 남고, 숯이 다하면 재가 된다. 무게를 다 댈 수 있다', () => {
  const w = scene([HOME, FUEL], { light: [['가지', 0]] }),
    o = () => w.find('가지'),
    m = w.T.kg(o().k);
  let J = 0;
  for (let i = 0; i < 30; i++) {
    w.run(60);
    J += w.fires()[0].W * 60;
  }
  const [f] = w.fires(),
    b = o().s.burnt;
  /* 1.5kg 이 한 시간 남짓 불꽃으로 탄다: 한 분에 겉이 0.65mm 드는 나무 */ ok.ok(f.W > 4000 && f.W < 5600, String(f.W));
  /* 30분 동안 낸 열이 준 무게의 열과 맞다 */ const lost = m - w.T.dry(o().k);
  /* 손셈: 나무 1kg의 열 19 × 0.995 × 0.85 = 16.1MJ에서 숯 0.12kg이 가진 3.5MJ를 빼고, 김이 되어 나간 0.875kg으로 나눈 14.4MJ */ ok.ok(Math.abs(J / lost / 1.44e7 - 1) < 0.02, `${J / lost}`);
  ok.ok(b > 0.3 && b < 0.5, String(b));
  w.run(5400);
  ok.ok(w.fires()[0].ember);
  /* 숯 0.2kg이 두 시간쯤 간다 */ ok.ok(w.fires()[0].W < 800, String(w.fires()[0].W));
  ok.ok(w.T.form(o().k).hi[1] < 0.06, '숯은 무너져 낮은 무더기다');
  w.run(4 * 3600);
  ok.equal(w.fires().length, 0);
  ok.equal(o(), undefined);
  /* 재는 못 타는 성분뿐이다: 마른 나무의 200에 하나쯤 */ ok.ok(Math.abs(w.find('재').n - 0.005 * m) < 0.001, String(w.find('재').n / m));
  ok.ok(w.even() < 1e-6);
});
test('짝: 재에 묻은 숯은 드러난 숯보다 몇 곱절 오래 산다', () => {
  const ember = (x) => scene([HOME, { ...FUEL, at: { p: [-0.07, 0.06, 0] } }, ...x], { light: [['가지', 0]], more: { top: { first: [{}, { s: { burnt: 0.895 } }] } } }),
    life = (w) => {
      for (let i = 1; i < 30; i++) {
        w.run(1800);
        if (!w.fires().length) return i / 2;
      }
      return 15;
    };
  const bare = life(ember([])),
    kept = life(ember([{ kind: '재', n: 0.6, at: { p: [-0.07, 0.06, 0] } }]));
  ok.ok(bare < 3.5, String(bare));
  ok.ok(kept > 8 && kept < 14, String(kept));
});
test('불은 닿을 만큼 가까운 마른 것에 옮는다. 멀거나 타지 않는 것에는 옮지 않고, 젖은 것은 마른 뒤에 붙는다', () => {
  // 불이 옮은 때(분). 안 옮으면 끝없음
  const near = (d, wet, kind = '짚단') => {
    const w = scene([{ kind: '가지', at: { p: [0, 0, 0] } }, { kind, at: { p: [d, 0, 0] } }], { light: [['가지', 0]], more: { top: { first: [{}, { s: wet ? { wet: 1 } : {} }] } } }),
      k = w.find(kind).k;
    for (let i = 1; i < 60; i++) {
      w.run(60);
      if (w.own.fire.read.all().some((f) => f.from) || !w.T.of(k)) return i;
    }
    return Infinity;
  };
  const dry = near(0.42),
    wet = near(0.42, 1);
  ok.ok(dry <= 3, String(dry));
  ok.ok(wet > dry + 3 && wet < 45, String(wet));
  ok.equal(near(2), Infinity);
  ok.equal(near(0.42, 0, '돌'), Infinity);
});
test('솥의 물은 끓고 졸아든다. 불이 없으면 그대로다', () => {
  const run = (lit) => {
    /* 재어 본 값과 견주려고 잰 그릇(지름 24cm, 다섯 되)을 바람 없는 데 둔다. 넓은 솥이나 바람 부는 한데서는 물낯이 열을 더 뺏겨 이 불로 안 끓는다 */ const w = scene([HOME, { kind: '냄비', at: { p: [-0.065, 0.619, 0] } }, { kind: '물', n: 5, at: { in: 1 } }, { ...FUEL, n: 2 }], { light: lit ? [['가지', 0]] : [], more: { kinds: { 냄비: { mat: '질그릇', holds: 6, opens: 1, parts: tub([0.12, 0.12, 0.12], 0.006) } }, top: { sky: steady({ wind: 0.3 }) } } }),
      L = [];
    for (let i = 0; i < 11; i++) {
      w.run(600);
      L.push([Math.round(w.find('물').s.heat ?? 0), +w.find('물').n.toFixed(2)]);
    }
    ok.ok(w.even() < 1e-6);
    return L;
  };
  const hot = run(1),
    cold = run(0);
  const at = hot.findIndex(([h]) => h >= 99);
  /* 다섯 되가 한 시간 반에 끓는다: 불의 열 가운데 1할 남짓이 물에 든다. 김으로 나가는 열을 세면서 반 시간 늦어졌다 */ ok.ok(at >= 1 && at <= 8, JSON.stringify(hot));
  ok.ok(hot.every(([h]) => h <= 100));
  ok.ok(hot.at(-1)[1] < 4.8 && hot.at(-1)[1] > 0.5);
  /* 식은 물도 솥의 입으로 조금은 마른다 */ ok.ok(cold.at(-1)[0] < 30 && cold.at(-1)[1] > 4.97, String(cold.at(-1)));
});
test('잠긴 만큼만 공기가 안 든다: 물이 오르는 대로 드는 공기가 이어져 줄고, 잠긴 몫을 한 번만 뺀다', () => {
  const L = [0, 4, 8, 12, 16, 20].map((cm) => {
    const w = scene([{ kind: '통나무', at: { p: [0, 0, 0] } }], { ground: ground(() => 0, () => cm), light: [['통나무', 0]] });
    return [w.bench.from.burn.strength(w.fires()[0]).s, w.bench.from.bath(w.fires()[0].k)?.part ?? 0];
  });
  L.forEach(([s, u], i) => ok.ok((!i || s < L[i - 1][0] - 0.05) && s > 1 - 2 * u - 0.05 && s <= 1, JSON.stringify(L)));
});
test('불은 붙은 데에서 번진다. 붙는 순간 없던 열이 나지 않고, 젖은 것에는 안 번진다', () => {
  const run = (wet) => {
    const w = scene([{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '통널', at: { p: [0.62, 0, 0] } }], { light: [['짚단', 0]], more: { kinds: { 통널: { mat: '나무', parts: [{ block: [0, 0.25, 0], h: [0.3, 0.25, 0.9] }], fill: 0.2 } }, top: { first: [{}, { s: { wet } }] } } }),
      k = w.find('통널').k,
      L = [];
    for (let i = 0; i < 12; i++) {
      const was = w.T.of(k).s.heat;
      w.run(60);
      const f = w.own.fire.read.of(k);
      L.push({ on: f ? (f.on ?? 1) : 0, W: f?.W ?? 0, J: (w.T.of(k).s.heat - was) * w.bench.from.burn.rind(k).C });
    }
    return L;
  };
  const dry = run(0),
    lit = dry.findIndex((x) => x.on > 0),
    say = JSON.stringify(dry.map((x) => [+x.on.toFixed(2), x.W, Math.round(x.J / 1000)]));
  ok.ok(lit >= 0 && dry[lit].on < 0.4 && dry.at(-1).on > 2 * dry[lit].on, say);
  dry.slice(lit).forEach((x, i, L) => i && ok.ok(x.on >= L[i - 1].on - 1e-9, say));
  /* 붙은 그 분에도 짚불이 비추는 만큼만 데워진다: 짚단은 백 kW 를 안 넘는다 */ ok.ok(dry[lit].J < 1e5 * 60 * 0.3, say);
  ok.ok(Math.max(...run(0.8).map((x) => x.W)) < 0.1 * dry.at(-1).W, '젖은 것');
});
test('비가 오면 한데의 불은 꺼지고 지붕 밑의 불은 산다', () => {
  const run = (sky, roof) => {
    const w = scene([{ kind: '가지', at: { p: [0, 0, 0] } }, ...(roof ? [{ kind: '판', at: { p: [0, 2.2, 0] } }, ...[-1.4, 1.4].flatMap((x) => [-1.4, 1.4].map((z) => ({ kind: '긴말뚝', at: { p: [x, 0, z] } })))] : [])], { sky, light: [['가지', 0]], more: { kinds: { 긴말뚝: { mat: '나무', parts: [{ block: [0, 1.1, 0], h: [0.05, 1.1, 0.05] }] } } } });
    w.run(1500);
    return w.fires().length;
  };
  ok.equal(run('비', 0), 0);
  ok.equal(run('비', 1), 1);
  ok.equal(run('맑음', 0), 1);
});
test('숯은 재에 묻혀 있으면 얹은 땔감에 옮지 않고, 드러나 있으면 옮는다. 드러난 숯에서도 떨어진 것에는 안 옮는다', () => {
  const FAGGOT = [{ rod: [[0, 0.08, -0.36], [0, 0.08, 0.36]], r: 0.08 }],
    lit = (ash, p, q) => {
      /* 무너져 납작해진 숯 */ const coal = [{ block: [0, 0.02, 0], h: [0.08, 0.02, 0.08], fill: 2.7 }],
        w = scene([HOME, { kind: '가지', shape: coal, at: { p: [-0.07, 0.06, 0] } }, { kind: '나뭇단', at: { p, q } }, ...(ash ? [{ kind: '재', n: 0.6, at: { p: [-0.07, 0.06, 0] } }] : [])], { light: [['가지', 0]], more: { kinds: { 나뭇단: { mat: '나무', use: ['땐다'], parts: FAGGOT, fill: 0.185 } }, top: { first: [{}, { s: { burnt: 0.895, heat: 600 } }] } } });
      w.run(600);
      return w.fires().filter((f) => !f.ember).length;
    };
  ok.deepEqual([lit(0, [-0.25, 0.1, 0], FUEL.at.q), lit(1, [-0.25, 0.1, 0], FUEL.at.q), lit(0, [-0.9, 0, 0])], [1, 0, 0]);
});
test('네 땅의 불 놓는 데마다 거기 있는 땔감이 들어간다', OLD, () => {
  for (const land of ['sky', 'hill', 'brook', 'river']) {
    const L = load(land),
      w = build(L, {}),
      { own, from } = w.bench,
      T = own.things.read,
      C = commonOf(L.known),
      N = natureOf(C, {}, {}),
      logs = Object.keys(L.known.kinds).filter((k) => C.can(k, 'burn') && !C.can(k, 'wear')),
      pits = N.pits({ on: L.known.first.map(() => 1), aims: [] });
    ok.ok(pits.length && logs.length);
    for (const h of pits)
      for (const like of logs) {
        const o = T.all().find((q) => q.kind === like && !q.s.burnt && q.at.twig === undefined);
        if (!o || !T.all().some((q) => q.kind === like && q.at.p && Math.abs(T.at(q.k, 0).p[0] - h.p[0]) + Math.abs(T.at(q.k, 0).p[2] - h.p[2]) < 4)) continue;
        const { p, q } = N.feed(h, like),
          at = (y) => T.form(o.k).boxes.map((b) => moved(b, [p[0], y, p[2]], q)),
          y = p[1] + 0.15 - from.gap(o.k, at(p[1] + 0.15), 0);
        ok.ok(!from.full(o.k, at(y), [p[0], y, p[2]], L.truth.start, (b) => own.bodies.read.of(b.k)), `${land} ${h.kind} ${like} ${p}`);
      }
  }
});
// 막힌 데의 공기에는 양이 있다. 상자의 반너비 r, open 이면 벽 하나를 뺀다. 불꽃이 살아 있던 분
const sealed = (r, open) => {
  const h = 0.3,
    W = (p, q) => ({ block: p, h: q }),
    상자 = { mat: '돌', parts: [W([0, 2 * h + 0.05, 0], [r + 0.05, 0.05, r + 0.05]), W([0, h, r], [r, h, 0.05]), W([0, h, -r], [r, h, 0.05]), W([r, h, 0], [0.05, h, r]), W([-r, h, 0], [0.05, h, r])].slice(0, open ? 4 : 5) },
    w = scene([{ kind: '상자', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p: [0, 0, 0] } }], { light: [['가지', 0]], more: { kinds: { 상자 } } });
  let n = 0;
  for (let i = 0; i < 60; i++) {
    w.run(60);
    const f = w.fires()[0];
    if (f && !f.ember) n = i + 1;
  }
  return n;
};
test('꽉 막힌 데의 불꽃은 그 안의 공기를 다 쓰면 죽는다. 넓을수록 오래 가고, 한쪽이 트이면 안 죽는다', () => {
  const [a, b, c, d, open] = [sealed(0.45), sealed(0.9), sealed(1.8), sealed(2.4), sealed(0.45, 1)];
  ok.ok(a < b && b < c && c < d && d < 60 && open === 60, [a, b, c, d, open].join());
});
test('비를 많이 맞을수록, 불은 꺼지기 앞에도 그만큼 여리다', () => {
  const L = [0, 3, 6, 9].map((mm) => {
    const w = scene([{ kind: '가지', at: { p: [0, 0, 0] } }], { light: [['가지', 0]], sky: { rain: mm } });
    w.run(480);
    return w.fires()[0]?.W ?? 0;
  });
  L.forEach((v, i) => i && ok.ok(v < L[i - 1] - 100, L.join()));
});
test('드러난 숯은 바람이 셀수록 세게 탄다', () => {
  /* 이보다 센 바람에는 숯 무더기가 통째로 날려 간다 */ const L = [0, 4, 7.5, 9].map((v) => {
    const w = scene([{ kind: '통나무', at: { p: [0, 0, 0] } }], { light: [['통나무', 0]], sky: { wind: v }, more: { top: { first: [{ s: { burnt: 0.895 } }] } } });
    w.run(1200);
    return w.fires()[0]?.W ?? 0;
  });
  ok.ok(L[0] <= L[1] && L[1] < L[2] && L[2] < L[3], L.join());
});
test('솥의 물이 다 말라 없어져도 세계는 이어진다. 저절로 섞이는 물은 겉과 속이 함께 뜨겁다', () => {
  for (const kg of [0.1, 0.5]) {
    const w = scene([HOME, { kind: '솥', at: { p: [-0.065, 0.619, 0] } }, { kind: '물', n: kg, at: { in: 1 } }, { ...FUEL, n: 2 }], { light: [['가지', 0]] });
    let far = 0;
    for (let i = 0; i < 90 && w.find('물'); i++) {
      const { heat, core } = w.find('물').s;
      if (i > 5 && core !== undefined) far = Math.max(far, heat - core);
      w.run(60);
    }
    ok.equal(w.find('물'), undefined);
    ok.ok(far < 12, String(far));
    ok.ok(w.even() < 1e-6);
  }
});
// 숯이 된 나뭇가지를 덮는다. 세 시간 뒤의 세기(W)와 온도, 산 시간(끝까지면 h). d 덮은 두께(m)
const bury = (kind, d, { wet = 0, h = 24 } = {}) => {
  const T = { 재: 1600 * K.kinds.재.fill, 흙: 1600 * K.kinds.흙.fill },
    w = scene([{ kind: '나뭇가지', at: { p: [0, 0, 0] } }], { more: { kinds: { 나뭇가지: K.kinds.나뭇가지, 흙: K.kinds.흙 }, top: { first: [{ s: { burnt: 0.877, heat: 600 } }] } } }),
    k = w.find('나뭇가지').k,
    now = () => w.own.time.read.now();
  w.own.fire.do.light({ k, t: now() });
  w.run(120);
  const b = w.own.things.read.boxes(k, now())[0];
  if (d) w.own.things.do.gain({ kind, n: d * 4 * (b.h[0] * b.h[2] + b.h[1] * (b.h[0] + b.h[2])) * T[kind], s: wet ? { wet } : {} }, { p: [0, b.c[1] + b.e[1], 0] }, 999);
  let W = 0;
  for (let i = 1; i <= h * 4; i++) {
    w.run(900);
    const f = w.fires()[0];
    if (!f) return { W, life: i / 4 };
    if (i === 4) W = f.W;
  }
  return { W, life: h };
};
test('재를 두껍게 덮을수록 천천히 타고 오래 산다. 아주 두꺼워도 숨과 열이 함께 막혀 안 꺼진다', () => {
  const L = [0, 0.01, 0.03, 0.1].map((d) => bury('재', d)),
    say = JSON.stringify(L);
  for (let i = 1; i < L.length; i++) ok.ok(L[i].W < L[i - 1].W && L[i].life > L[i - 1].life, say);
  ok.ok(L[0].life < 3 && L[2].life > 8, say);
  /* 거꾸로: 열을 잘 나르는 흙과 젖은 재는 두꺼우면 끈다 */ ok.ok(bury('흙', 0.1, { h: 2 }).life < 1 && bury('재', 0.1, { wet: 1, h: 2 }).life < 1);
});
test('숯이 된 것은 위에 무엇이 얹혔든 무너져 앉고, 얹힌 것도 함께 내려온다', () => {
  for (const kind of ['돌', '재', null]) {
    const w = scene([{ kind: '나뭇가지', at: { p: [0, 0, 0] } }, ...(kind ? [{ kind, at: { p: [0, 0.16, 0] } }] : [])], { more: { kinds: { 나뭇가지: K.kinds.나뭇가지 }, top: { first: [{ s: { burnt: 0.87, heat: 600 } }, {}] } } }),
      T = w.own.things.read,
      k = w.find('나뭇가지').k,
      low = (k) => Math.min(...T.boxes(k, w.own.time.read.now()).map((b) => b.c[1] - b.e[1])),
      top = () => Math.max(...T.boxes(k, w.own.time.read.now()).map((b) => b.c[1] + b.e[1]));
    w.own.fire.do.light({ k, t: w.own.time.read.now() });
    w.run(2400);
    ok.ok(top() < 0.06, `${kind} ${top()}`);
    if (kind) ok.ok(Math.abs(low(w.find(kind).k) - top()) < 0.03, kind);
    ok.ok(w.even() < 1e-6);
  }
});
