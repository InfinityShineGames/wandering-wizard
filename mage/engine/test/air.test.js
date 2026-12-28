// 한 자리의 공기는 하나다. 누가 읽든 같은 점이면 같은 바람이다. 까닭(높이 · 가린 것의 쪽 · 스스로 가는 빠르기)을 하나씩 바꿔 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, rest, go } from './kit.js';
import { ground, scene, wild } from './kit4.js';
import { steady } from './skies.js';
const kinds = { 담: { mat: '나무', parts: [{ block: [0, 1.5, 0], h: [0.1, 1.5, 6] }] }, 토막: { mat: '나무', parts: [{ block: [0, 0.1, 0], h: [0.2, 0.1, 0.2], fill: 0.5 }] } };
// 바람은 늘 +x 로 분다
const yard = ({ first = [], people = [man(1, [0, 0, 7])], plans = { 1: [[rest(1e6)]] }, wind = 6, hill, more } = {}) => {
  const w = world(people, first, plans, { ground: ground(hill), more: { ...wild(null, { top: { sky: steady({ wind }) } }), kinds, ...more } });
  w.run(60);
  return w;
};
const rises = (L) => L.forEach((v, i) => ok.ok(!i || v > L[i - 1], String(L)));
test('바람은 바닥에서 높을수록 세다. 땅이 높아져도 바닥에서 잰다', () => {
  const at = (w, h, y = 0) => w.bench.from.air([0, y + h, 0]).v,
    w = yard(),
    hill = yard({ hill: () => 200 });
  rises([0.05, 0.3, 1, 2, 5, 10].map((h) => at(w, h)));
  ok.ok(Math.abs(at(w, 0.3) - at(hill, 0.3, 2)) < 1e-9);
});
test('불어오는 쪽이 막히면 잔잔하고, 옆이나 불어 가는 쪽이 막힌 것은 그대로다. 사방이 막히면 안 분다', () => {
  const by = (L) => yard({ first: L.map((p) => ({ kind: '담', at: p })) }).bench.from.air([0, 1, 0]).v,
    q = [0, 0.7071, 0, 0.7071],
    [W, E, N, S] = [{ p: [-2, 0, 0] }, { p: [2, 0, 0] }, { p: [0, 0, 2], q }, { p: [0, 0, -2], q }],
    open = by([]);
  ok.ok(by([E]) === open && by([W]) < 0.4 * open, String([open, by([E]), by([N]), by([W])]));
  ok.ok(by([W, E, N, S]) < 0.01 * open);
});
test('가림은 가린 것의 크기를 따라 멀리 간다. 높이의 5 · 10 · 15 · 20배 뒤에서 한데의 25 · 70 · 90 · 95%, 좁은 것은 너비로 잰다', () => {
  const by = (h, d, wide = 7, y = h / 2) => {
      const w = scene([{ kind: '둑', at: { p: [7 - d, 0, 0] } }], { more: { kinds: { 둑: { mat: '돌', parts: [{ block: [0, h / 2, 0], h: [0.02, h / 2, wide] }] } } } }),
        v = (w) => w.bench.from.air([7, y, 0], { sky: 6, way: [1, 0] }).v;
      return v(w) / v(scene([]));
    },
    book = [[5, 0.25], [10, 0.7], [15, 0.9], [20, 0.95]];
  for (const h of [0.2, 0.6]) for (const [r, v] of book) if (r * h < 13) ok.ok(Math.abs(by(h, r * h) - v) < 0.06, [h, r, by(h, r * h)].join());
  /* 짝: 같은 데의 더 높은 담은 더 가리고, 좁은 기둥은 덜 가린다 */ ok.ok(by(1, 4) > by(2, 4) && by(2, 4) < by(2, 4, 0.2) && by(2, 4, 0.2) < by(2, 4, 0.05));
  /* 담보다 높은 데는 안 가린다 */ ok.equal(by(0.6, 3, 7, 1), 1);
});
test('성긴 발은 찬 만큼만 막는다. 빽빽할수록, 두꺼울수록, 젖을수록 뒤가 잔잔하다', () => {
  const behind = (fill, th = 0.02, wet) => {
      const w = scene([{ kind: '발', at: { p: [6, 0, 0] } }], { more: { kinds: { 발: { mat: '나무', parts: [{ block: [0, 1, 0], h: [th, 1, 5], fill }] } } } });
      if (wet) w.own.things.do.turn(w.find('발').k, { wet });
      return w.bench.from.air([7, 1, 0], { sky: 6, way: [1, 0] }).v;
    },
    open = scene([]).bench.from.air([7, 1, 0], { sky: 6, way: [1, 0] }).v,
    L = [0.1, 0.3, 0.5, 0.8, 1].map((f) => behind(f) / open);
  ok.ok(L.every((v, i) => v < 1 && (!i || v < L[i - 1])) && L[4] < 0.01 && L[1] > 0.3, L.join());
  ok.ok(behind(0.3, 0.02, 0.8) < 0.5 * behind(0.3), String([behind(0.3, 0.02, 0.8), behind(0.3)]));
  /* 둘을 띄워 치면 두 번 앗기고, 맞붙이면 두꺼운 것 하나와 같다 */ const many = (X, th = 0.02) => scene(X.map((x) => ({ kind: '발', at: { p: [x, 0, 0] } })), { more: { kinds: { 발: { mat: '나무', parts: [{ block: [0, 1, 0], h: [th, 1, 5], fill: 0.4 }] } } } }).bench.from.air([7, 1, 0], { sky: 6, way: [1, 0] }).v,
    [one, two, close, thick] = [many([6]), many([5, 6]), many([5.96, 6]), many([5.98], 0.04)];
  ok.ok(Math.abs(two / open - (one / open) * (one / open)) < 0.02 && Math.abs(close - thick) < 0.02 * open, [one, two, close, thick].join());
});
test('스스로 가는 만큼 더하거나 덜 스친다: 맞바람을 안고 걸으면 세고, 바람과 함께 가면 여리다', () => {
  const walk = (x) => {
      const w = yard({ people: [man(1, [0, 0, 0])], plans: { 1: [[...(x ? [rest(60), go([x, 0, 0])] : []), rest(1e6)]] }, wind: 3 });
      w.run(4);
      return w.bench.from.air(w.k(1)).v;
    },
    [on, still, off] = [-20, 0, 20].map(walk);
  ok.ok(on > still + 0.5 && still > off + 0.5, String([on, still, off]));
});
test('담 뒤의 젖은 땅은 한데의 젖은 땅보다 천천히 마르고, 바람이 세면 둘 다 빨리 마른다', () => {
  const dry = (wall, wind) => {
      const w = yard({ first: wall ? [{ kind: '담', at: { p: [-1.5, 0, 0] } }] : [], wind, more: { ground: { soils: { 흙: { in: 60, hold: 60, film: 0 } } } } }),
        G = w.own.ground.read,
        c = G.cellOf(0.1, 0.1),
        was = G.damp(c);
      w.run(4 * 3600);
      return was - G.damp(c);
    },
    [open, lee, gale] = [dry(0, 4), dry(1, 4), dry(0, 9)];
  ok.ok(lee < 0.95 * open && gale > 1.05 * open, String([open, lee, gale]));
});
test('막힌 데의 기온은 지금 있는 것에서만 나온다. 같은 초에 달군 돌을 놓으면 바로 오르고, 저장해 이은 세계가 읽는 값과 같다', () => {
  const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }),
    first = [['벽x', 0, -1.55], ['벽x', 0, 1.55], ['벽z', -1.55, 0], ['벽z', 1.55, 0]].map(([kind, x, z]) => ({ kind, at: { p: [x, 0, z] } })).concat({ kind: '지붕', at: { p: [0, 2.4, 0] } }, { kind: '큰돌', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p: [1, 0, 0] } }),
    more = { kinds: { 벽x: box('나무', [1.6, 1.2, 0.05]), 벽z: box('나무', [0.05, 1.2, 1.5]), 지붕: box('나무', [1.7, 0.03, 1.7]), 큰돌: box('돌', [0.2, 0.2, 0.2]) } },
    sky = { air: { day: 5, night: 5 }, wind: 1 },
    w = scene(first, { sky, more }),
    at = (w) => w.bench.from.air([-1, 0.3, 0]).T;
  w.run(60);
  const was = at(w);
  w.bench.sub.submit([['things.turn', w.find('큰돌').k, { heat: 600 }]], 0, '달군다');
  const hot = at(w);
  ok.ok(hot > was + 5, String([was, hot]));
  /* 불을 붙이는 것도 그 초에 */ w.own.fire.do.light({ k: w.find('가지').k, t: 60, W: 5000 });
  const lit = at(w);
  ok.ok(lit > hot + 1, String([hot, lit]));
  const b = scene(first, { sky, more, saved: w.save() });
  ok.equal(at(b), lit);
});
