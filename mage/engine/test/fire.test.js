// 불과 열. 타는 것은 난 열만큼 줄고, 숯이 되고, 재가 되고, 옮고, 물에 꺼진다
import test from 'node:test';
import ok from 'node:assert/strict';
import { scene } from './kit4.js';
const HOME = { kind: '화로', at: { p: [0, 0, 0] } },
  IN = [-0.25, 0.06, 0],
  FUEL = { kind: '가지', at: { p: IN, q: [0, 0.7071067811865476, 0, 0.7071067811865476] } };
test('화덕의 가지는 난 열만큼만 준다. 다 타면 숯이 남고, 숯이 다하면 재가 된다. 무게를 다 댈 수 있다', () => {
  const w = scene([HOME, FUEL], { light: [['가지', 0]] }),
    o = () => w.find('가지'),
    m = w.T.kg(o().k);
  w.run(1800);
  const [f] = w.fires(),
    b = o().s.burnt;
  ok.ok(f.W > 3000 && f.W < 4000, String(f.W));
  /* 30분 동안 낸 열이 준 무게의 열과 맞다 */ const J = f.W * 1800,
    lost = m - w.T.dry(o().k);
  ok.ok(Math.abs(J / lost / 1.6e7 - 1) < 0.1, `${J / lost}`);
  ok.ok(b > 0.2 && b < 0.4);
  w.run(5400);
  ok.equal(w.fires()[0].ember, 1);
  ok.ok(w.fires()[0].W < 800);
  ok.ok(w.T.form(o().k).hi[1] < 0.06, '숯은 무너져 낮은 무더기다');
  w.run(4 * 3600);
  ok.equal(w.fires().length, 0);
  ok.equal(o(), undefined);
  ok.ok(Math.abs(w.find('재').n - 0.1 * m) < 0.01);
  ok.ok(w.even() < 1e-6);
});
test('짝: 재에 묻은 숯은 드러난 숯보다 몇 곱절 오래 산다', () => {
  const ember = (x) => scene([HOME, { ...FUEL, at: { p: [-0.07, 0.06, 0] } }, ...x], { light: [['가지', 0]], more: { top: { first: [{}, { s: { burnt: 0.8 } }] } } }),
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
  ok.ok(kept > 8 && kept < 12, String(kept));
});
test('불은 닿을 만큼 가까운 마른 것에 옮는다. 멀거나 타지 않는 것에는 옮지 않고, 젖은 것은 마른 뒤에 붙는다', () => {
  const near = (d, wet, kind = '짚단', sec = 180) => {
    const w = scene([{ kind: '가지', at: { p: [0, 0, 0] } }, { kind, at: { p: [d, 0, 0] } }], { light: [['가지', 0]], more: { top: { first: [{}, { s: wet ? { wet: 1 } : {} }] } } }),
      k = w.find(kind).k;
    w.run(sec);
    return w.own.fire.read.all().some((f) => f.from) || !w.T.of(k);
  };
  ok.equal(near(0.42), true);
  ok.equal(near(2), false);
  ok.equal(near(0.42, 1), false);
  ok.equal(near(0.42, 1, '짚단', 480), true);
  ok.equal(near(0.42, 0, '돌'), false);
});
test('솥의 물은 끓고 졸아든다. 불이 없으면 그대로다', () => {
  const run = (lit) => {
    const w = scene([HOME, { kind: '솥', at: { p: [-0.065, 0.619, 0] } }, { kind: '물', n: 5, at: { in: 1 } }, FUEL], { light: lit ? [['가지', 0]] : [] }),
      L = [];
    for (let i = 0; i < 8; i++) {
      w.run(600);
      L.push([Math.round(w.find('물').s.heat ?? 0), +w.find('물').n.toFixed(2)]);
    }
    ok.ok(w.even() < 1e-6);
    return L;
  };
  const hot = run(1),
    cold = run(0);
  const at = hot.findIndex(([h]) => h >= 99);
  ok.ok(at >= 1 && at <= 6, JSON.stringify(hot));
  ok.ok(hot.every(([h]) => h <= 100));
  ok.ok(hot.at(-1)[1] < 4.8 && hot.at(-1)[1] > 0.5);
  ok.deepEqual(cold.at(-1), [0, 5]);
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
const FAGGOT = [{ rod: [[0, 0.08, -0.36], [0, 0.08, 0.36]], r: 0.08 }];
test('묻힌 불씨에 바로 얹은 땔감은 재를 헤치고 붙는다. 곁에 둔 것과 화덕 밖의 것은 안 붙는다', () => {
  const lit = (p, q) => {
    /* 무너져 납작해진 숯 */ const coal = [{ block: [0, 0.02, 0], h: [0.08, 0.02, 0.08], fill: 2.7 }],
      w = scene([HOME, { kind: '가지', shape: coal, at: { p: [-0.07, 0.06, 0] } }, { kind: '재', n: 0.6, at: { p: [-0.07, 0.06, 0] } }, { kind: '나뭇단', at: { p, q } }], { light: [['가지', 0]], more: { kinds: { 나뭇단: { mat: '나무', use: ['땐다'], parts: FAGGOT, fill: 0.185 } }, top: { first: [{}, { s: { burnt: 0.86, heat: 600 } }] } } });
    w.run(300);
    return w.fires().filter((f) => !f.ember).length;
  };
  ok.equal(lit([-0.25, 0.16, 0], FUEL.at.q), 1);
  ok.equal(lit([-0.9, 0, 0]), 0);
  ok.equal(lit([0, 0, 0.8]), 0);
});
