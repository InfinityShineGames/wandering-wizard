// @kind 까닭을 뒤집은 짝: 타는 세기는 겉에서 나는 김과 드는 공기 가운데 모자란 쪽이다. 땔감의 이름도 다 타는 동안도 적어 둔 데가 없다
import test from 'node:test';
import ok from 'node:assert/strict';
import fs from 'node:fs';
import { yard, live } from './yard.js';
import { yet } from './yet.js';
// 하나를 붙여 다 탈 때까지 본다 { kg, W 분마다의 세기, flame 불꽃이 난 분, end 다 탄 분, J }
const burns = (o, { kinds, most = 900, land = 'sky', more = [] } = {}) => {
  const w = live(yard(land, { kinds, first: [{ at: { p: [0, 0, 0] }, ...o }, ...more] }), { plans: {} }),
    b = w.all(o.kind)[0],
    kg = w.T.kg(b.k),
    W = [],
    v = { w, kg, W, flame: 0, end: 0 };
  w.own.things.do.turn(b.k, { heat: 600 });
  w.own.fire.do.light({ k: b.k, t: w.own.time.read.now(), W: 0 });
  for (; v.end < most; v.end++) {
    w.run(60);
    const f = w.bench.from.burn.fires().find((f) => f.k === b.k);
    if (!f) break;
    W.push(f.W);
    if (!f.ember) v.flame = v.end + 1;
  }
  v.J = 60 * W.reduce((a, b) => a + b, 0);
  return v;
};
const stick = (r, long, x = {}) => [{ mat: '나무', parts: [{ rod: [[0, r, -long / 2], [0, r, long / 2]], r }], ...x }, { rub: 0.6 }],
  top = (v) => Math.max(...v.W);
test('같은 나무 같은 무게라도 굵은 하나보다 쪼갠 것이 세고 짧게 탄다. 낸 열은 같다', () => {
  // 굵기를 반으로 하면 같은 무게에 넷이 되고 겉은 두 배다
  const kinds = { 굵은: stick(0.08, 0.5), 잔: stick(0.04, 0.5) },
    a = burns({ kind: '굵은' }, { kinds }),
    b = burns({ kind: '잔', n: 4 }, { kinds }),
    say = [a, b].map((v) => [v.kg, top(v), v.flame, v.end, v.J / v.kg]).join(' | ');
  ok.ok(Math.abs(a.kg - b.kg) < 1e-6, say);
  ok.ok(b.W[4] > 1.6 * a.W[4] && b.flame < 0.7 * a.flame, say);
  ok.ok(Math.abs(b.J / a.J - 1) < 0.05, say);
});
test('초는 심지가 빨아올린 만큼만 탄다. 심지가 굵으면 그만큼 세고, 심지가 없으면 안 탄다', () => {
  const wick = (x) => burns({ kind: '초', of: { 밀랍: 1 - x, 셀룰로스: x } }, { most: 60 }),
    [none, thin, thick] = [0, 0.01, 0.03].map(wick),
    say = [none, thin, thick].map((v) => v.W[9]).join(' ');
  /* 여느 초는 80W 안팎이다 */ ok.ok(thin.W[9] > 20 && thin.W[9] < 150, say);
  ok.ok(thin.W.length === 60 && thin.J < 0.05 * thin.kg * 42e6, say);
  ok.ok(Math.abs(thick.W[9] / thin.W[9] - 3) < 0.3, say);
  ok.ok(none.end === 0 || top(none) < 1, say);
});
test('타는 성분이 든 만큼만 뜨겁다. 돌가루가 섞인 토막은 그만큼 덜 낸다', () => {
  const run = (stone) => burns({ kind: '장작', of: { 셀룰로스: 0.85 * (1 - stone), 물: 0.15 * (1 - stone), 광물: stone } }),
    [pure, half] = [run(0), run(0.5)],
    say = [pure, half].map((v) => [v.kg, v.end, v.J / v.kg]).join(' | ');
  ok.ok(Math.abs(half.J / half.kg / (pure.J / pure.kg) - 0.5) < 0.08, say);
});
test('한 분 안에 다 타는 것의 열도 사라지지 않는다. 곁의 것이 그만큼 데워진다', () => {
  // 같은 짚 한 줌을 얇게 편 것과 뭉친 것
  const near = [{ kind: '판', at: { p: [0, 0, 0] } }],
    lay = (h) => [{ mat: '마른풀', parts: [{ block: [0, h, 0], h: [0.2, h, 0.2] , fill: 0.0012 / h }] }, { rub: 0.5 }],
    판 = [{ mat: '쇠', parts: [{ block: [0, 0.001, 0], h: [0.25, 0.001, 0.25] }] }, {}],
    run = (h) => {
      const v = burns({ kind: '짚', at: { p: [0, 0.002, 0] } }, { kinds: { 짚: lay(h), 판 }, more: near }),
        o = v.w.all('판')[0];
      return { ...v, hot: o.s.heat ?? 20 };
    },
    [fast, slow] = [run(0.002), run(0.05)],
    say = [fast, slow].map((v) => [v.kg, v.end, v.J / v.kg, v.hot]).join(' | ');
  ok.ok(fast.J > 0.7 * fast.kg * 15e6, say);
  ok.ok(Math.abs(fast.J / fast.kg / (slow.J / slow.kg) - 1) < 0.1, say);
  ok.ok(fast.hot > 30, say);
});
test('무엇도 저를 데우는 불보다 뜨거워지지 않는다. 작은 것도 큰 것도', () => {
  const hot = (h) => {
    const w = live(yard('brook', { kinds: { 조각: [{ mat: '돌', parts: [{ block: [0, h, 0], h: [h, h, h] }] }, {}] }, first: [{ kind: '나뭇가지', at: { p: [0, 0, 0] } }, { kind: '조각', at: { p: [3, 0, 0] } }] }), { plans: {} }),
      b = w.all('나뭇가지')[0],
      o = w.all('조각')[0],
      W = [];
    w.bench.sub.submit([['things.move', o.k, o.n, o.at, { on: b.k, p: [0, w.T.form(b.k).hi[1], 0] }]], 0);
    w.own.things.do.turn(b.k, { heat: 600 });
    w.own.fire.do.light({ k: b.k, t: w.own.time.read.now(), W: 0 });
    for (let i = 0; i < 45; i++) {
      w.run(60);
      W.push(w.all('조각')[0].s.heat ?? 0);
    }
    return Math.max(...W);
  };
  const L = [0.004, 0.02].map(hot);
  ok.ok(L.every((v) => v > 90 && v < 830), L.join(' '));
});
test('재는 못 타는 성분 그대로다. 흙을 섞은 토막은 그 흙이 남고, 마른 나무는 200에 하나가 남는다', () => {
  const run = (of) => {
      const v = burns({ kind: '장작', of }, { land: 'brook', kinds: { 장작: stick(0.03, 0.4) } }),
        A = v.w.all('재');
      return [A.reduce((s, o) => s + v.w.T.kg(o.k), 0) / v.kg, A[0]?.of ?? null, v.end];
    },
    [wood, clay] = [run({ 나무질: 0.995, 광물: 0.005 }), run({ 나무질: 0.6, 점토: 0.3, 광물: 0.1 })],
    say = JSON.stringify([wood, clay]);
  ok.ok(Math.abs(wood[0] - 0.005) < 0.0005 && wood[1] === null, say);
  ok.ok(Math.abs(clay[0] - 0.4) < 0.01 && Math.abs(clay[1].점토 - 0.75) < 0.01, say);
});
test('재는 타던 것의 온도로 생긴다. 새것을 만들며 온도를 안 적는 데는 까닭이 있는 데뿐이다', () => {
  const v = burns({ kind: '짚', at: { p: [0, 0, 0] } }, { kinds: { 짚: [{ mat: '마른풀', parts: [{ block: [0, 0.05, 0], h: [0.2, 0.05, 0.2] }], fill: 0.4 }, { rub: 0.5 }] } }),
    A = v.w.all('재');
  ok.ok(A.length === 1 && A[0].s.heat > 300, JSON.stringify(A.map((o) => o.s)));
  /* 온도를 안 적으면 공기의 온도로 생긴다. 그래도 맞는 데만 */ const FINE = { 'flow.js': '빗물은 공기의 온도다', 'grow.js': '열매와 밀려온 것은 공기의 온도다', 'gulp.js': '땅의 물에는 아직 온도가 없다', 'aside.js': '땅의 물에는 아직 온도가 없다', 'lay.js': '땅의 물에는 아직 온도가 없다', 'force.js': '땅에는 아직 온도가 없다' },
    bare = [];
  for (const d of ['../2-law/', '../1-world/2-from/'])
    for (const f of fs.readdirSync(new URL(d, import.meta.url)))
      if (f.endsWith('.js'))
        for (const l of fs.readFileSync(new URL(d + f, import.meta.url), 'utf8').split('\n'))
          for (const m of l.matchAll(/'things\.gain', (\{.*?\}), (?:o\.at|\{|at|to|spot|things\.still)/g)) if (!/heat|\bs\b(?!:)|\.\.\.s\b/.test(m[1]) && !FINE[f]) bare.push(f + ': ' + m[1]);
  ok.deepEqual(bare, []);
});
test('그릇 속에서 타는 것도 제 온도로 탄다. 그릇은 그 불을 쬐어 데워지고, 안 타는 뜨거운 것은 그릇과 한 온도가 된다', () => {
  const kinds = { 토막: stick(0.02, 0.1) },
    run = (lit) => {
      const w = live(yard('sky', { kinds, first: [{ kind: '재 단지', at: { p: [0, 0, 0] } }, { kind: '토막', n: 4, at: { in: 0 }, s: { burnt: 0.9, sere: 1, heat: 600 } }] }), { plans: {} }),
        at = w.own.time.read.now(),
        coal = () => w.all('토막')[0];
      if (lit) w.own.fire.do.light({ k: coal().k, t: at, ember: 2 });
      w.run(300);
      const f = lit && w.own.fire.read.of(coal().k);
      return { pot: w.all('재 단지')[0].s.heat, coal: coal().s.heat, burnt: coal().s.burnt, since: f ? f.t - at : null };
    },
    [on, off] = [run(1), run(0)],
    say = JSON.stringify([on, off]);
  /* 붙은 것에 다시 붙지 않는다 */ ok.equal(on.since, 0, say);
  ok.ok(on.coal > on.pot + 100 && on.burnt > 0.9, say);
  ok.ok(Math.abs(off.coal - off.pot) < 1 && off.burnt === 0.9, say);
  ok.ok(on.pot > 25, say);
});
// 통째(24cm 덩이)와 그것을 쪼갠 27토막. 빽빽이 쌓은 것, 70cm씩 떼어 놓은 것. 열 분 동안 2분마다의 세기(W)와 불꽃이 난 토막
const split = () => {
  const cube = (h) => [{ mat: '나무', parts: [{ block: [0, h, 0], h: [h, h, h] }] }, { rub: 0.6 }],
    kinds = { 통째: cube(0.12), 조각: cube(0.04) },
    run = (kind, P) => {
      const w = live(yard('brook', { kinds, first: P.map((p) => ({ kind, at: { p } })) }), { plans: {} }),
        W = [];
      for (const o of w.all(kind)) {
        w.own.things.do.turn(o.k, { heat: 600 - o.s.heat });
        w.own.fire.do.light({ k: o.k, t: w.own.time.read.now(), W: 0 });
      }
      for (let i = 0; i < 5; i++) {
        w.run(120);
        W.push(w.bench.from.burn.fires().reduce((s, f) => s + f.W, 0));
      }
      /* 맨 위 한가운데 토막: 윗면 하나만 트였다 */ const top = w.bench.from.burn.fires().find((f) => ((p) => Math.abs(p[0]) < 0.01 && Math.abs(p[2]) < 0.01 && p[1] > 0.15)(w.T.at(f.k, 0).p));
      return { W, top };
    },
    grid = (gap, up = 0.0802) => Array.from({ length: 27 }, (_, i) => [((i % 3) - 1) * gap, Math.floor(i / 9) * up, ((Math.floor(i / 3) % 3) - 1) * gap]);
  return { whole: run('통째', [[0, 0, 0]]), tight: run('조각', grid(0.0801)), apart: run('조각', Array.from({ length: 27 }, (_, i) => [((i % 9) - 4) * 0.7, 0, (Math.floor(i / 9) - 1) * 0.7])) };
};
test('겉만 바꾼다: 한 면만 트인 토막도 그 면에서 불꽃이 난다. 떼어 놓은 토막은 통째보다 훨씬 세고, 빽빽이 쌓으면 통째보다 세지 않다', () => {
  const { whole, tight, apart } = split(),
    say = JSON.stringify([whole.W, tight.W, apart.W]);
  ok.equal(tight.top.ember, 0, say);
  for (let i = 0; i < 5; i++) ok.ok(apart.W[i] > 2 * whole.W[i] && tight.W[i] < 1.1 * whole.W[i] && tight.W[i] > 0.7 * whole.W[i], say);
});
yet('빽빽이 쌓은 토막은 열 분 내내 통째의 9할은 낸다(위에 딴 토막이 얹힌 토막의 제 자리를 막힌 방으로 쳐서 공기가 묽어진다)', () => {
  const { whole, tight } = split();
  for (let i = 0; i < 5; i++) ok.ok(tight.W[i] > 0.9 * whole.W[i], JSON.stringify([whole.W, tight.W]));
});
