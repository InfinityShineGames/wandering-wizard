// 한 자리의 공기는 하나다. 누가 읽든 같은 점이면 같은 바람이다. 까닭(높이 · 가린 것의 쪽 · 스스로 가는 빠르기)을 하나씩 바꿔 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, rest, go } from './kit.js';
import { ground, wild } from './kit4.js';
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
  const at = (w, h, y = 0) => w.bench.from.air([0, y + h, 0]).wind,
    w = yard(),
    hill = yard({ hill: () => 200 });
  rises([0.05, 0.3, 0.6, 0.9].map((h) => at(w, h)));
  ok.ok(Math.abs(at(w, 0.3) - at(hill, 0.3, 2)) < 1e-9);
});
test('불어오는 쪽이 막히면 잔잔하고, 불어 가는 쪽이 막힌 것은 거의 그대로다. 사방이 막히면 안 분다', () => {
  const by = (L) => yard({ first: L.map((p) => ({ kind: '담', at: p })) }).bench.from.air([0, 1, 0]).wind,
    q = [0, 0.7071, 0, 0.7071],
    [W, E, N, S] = [{ p: [-2, 0, 0] }, { p: [2, 0, 0] }, { p: [0, 0, 2], q }, { p: [0, 0, -2], q }],
    open = by([]);
  ok.ok(open > by([E]) && by([E]) > by([N]) && by([N]) > by([W]) && by([W]) > by([W, N, S]), String([open, by([E]), by([N]), by([W])]));
  ok.ok(by([E]) > 0.85 * open && by([W]) < 0.4 * open);
  ok.equal(by([W, E, N, S]), 0);
});
test('스스로 가는 만큼 더하거나 덜 스친다: 맞바람을 안고 걸으면 세고, 바람과 함께 가면 여리다', () => {
  const walk = (x) => {
      const w = yard({ people: [man(1, [0, 0, 0])], plans: { 1: [[...(x ? [rest(60), go([x, 0, 0])] : []), rest(1e6)]] }, wind: 3 });
      w.run(4);
      return w.bench.from.breeze.on(w.k(1)).wind;
    },
    [on, still, off] = [-20, 0, 20].map(walk);
  ok.ok(on > still + 0.5 && still > off + 0.5, String([on, still, off]));
});
test('담 뒤의 웅덩이는 한데의 웅덩이보다 천천히 마르고, 바람이 세면 둘 다 빨리 마른다', () => {
  const dry = (wall, wind) => {
    const w = yard({ first: wall ? [{ kind: '담', at: { p: [-1.5, 0, 0] } }] : [], wind, more: { ground: { soils: { 흙: { in: 0, hold: 0, film: 50 } } } } }),
      G = w.own.ground,
      c = G.read.cellOf(0.1, 0.1);
    G.do.pour(c, 5);
    w.run(60);
    const was = G.read.depth(c);
    w.run(3600);
    return 1e6 * (was - G.read.depth(c));
  };
  const [open, lee, gale] = [dry(0, 4), dry(1, 4), dry(0, 9)];
  ok.ok(lee < 0.9 * open && gale > 1.1 * open, String([open, lee, gale]));
});
