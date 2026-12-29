// 빛: 해도 하늘도 불도 달군 쇠도 한 빛이다(docs/BIG.md 13의 경우). 데움은 열의 법칙이 이 값을 읽은 뒤에 함께 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { man, rest, town } from './kit.js';
import { scene } from './kit4.js';
import { eyes, falls, glows, hazy, luxOf, sunAt } from '../0-kernel/light.js';
const box = (x, y = x, z = x, o = {}) => ({ mat: '나무', parts: [{ block: [0, y, 0], h: [x, y, z] }], ...o }),
  /* 네 다리로 선 덮개 하나 */ hood = (fill) => ({ mat: '나무', parts: [{ block: [0, 2.4, 0], h: [1.2, 0.02, 1.2], fill }, ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ({ block: [1.1 * x, 1.19, 1.1 * z], h: [0.04, 1.19, 0.04] }))] }),
  /* 재질은 같고 빛깔만 다르다 */ truth = { 검은돌: { hue: [0.1, 0.1, 0.1] }, 흰돌: { hue: [0.95, 0.95, 0.95] } },
  kinds = { 담: box(0.1, 1.5, 3), 지붕널: box(2, 0.05, 2), 발지붕: box(2, 0.01, 2, { fill: 0.3 }), 처마: hood(1), 발처마: hood(0.15), 쇠: box(0.04, 0.04, 0.04, { mat: '쇠' }), 새쇠: box(0.04, 0.04, 0.04, { mat: '돌' }), 큰쇠: box(0.16, 0.16, 0.16, { mat: '쇠' }), 통집: { mat: '나무', parts: [[0.1, 0.1, 0, 0.01, 0.1, 0.1], [-0.1, 0.1, 0, 0.01, 0.1, 0.1], [0, 0.1, 0.1, 0.1, 0.1, 0.01], [0, 0.1, -0.1, 0.1, 0.1, 0.01], [0, 0.21, 0, 0.11, 0.01, 0.11]].map(([x, y, z, ...h]) => ({ block: [x, y, z], h })) }, 검은돌: box(0.06, 0.05, 0.06, { mat: '돌' }), 흰돌: box(0.06, 0.05, 0.06, { mat: '돌' }), 달걀: box(0.03), 궤: box(0.4), 기둥: box(0.05, 1.2, 0.05), 새가지: box(0.05, 0.05, 0.3) },
  at = (h, L, { people = [], turn, sky = {}, sec = 1, ...o } = {}) => {
    const w = scene(L, { sky: { wind: 1, ...sky }, people: [man(1, [0, 0, 0]), ...people], plans: { 1: [[rest(1e6)]], 2: [[rest(1e6)]], 3: [[rest(1e6)]] }, more: { kinds, truth, top: { start: h * 3600 } }, ...o });
    turn?.(w);
    w.run(sec);
    return { w, light: w.bench.from.light, lux: (p) => w.bench.from.light.lux(p), sees: (i) => w.bench.sense.round(w.k(1)).things.some((o) => o.i === i) };
  };
test('해는 동쪽에서 떠서 서쪽으로 진다. 담의 그늘은 아침에 서쪽에, 저녁에 동쪽에 지고, 한낮에는 누운 겉이, 아침저녁에는 선 겉이 더 받는다', () => {
  const side = (h) => ((r) => [r.lux([-0.6, 0.1, 0]), r.lux([0.6, 0.1, 0])])(at(h, [{ kind: '담', at: { p: [0, 0, 0] } }], { people: [] }));
  const [am, pm] = [side(8), side(16.4)];
  ok.ok(am[0] < am[1] / 3 && pm[1] < pm[0] / 3, JSON.stringify([am, pm]));
  const { light } = at(8, []),
    noon = at(12.2, []).light;
  ok.ok(light.on([3, 0.1, 3], [1, 0, 0]) > light.on([3, 0.1, 3], [0, 1, 0]) && light.on([3, 0.1, 3], [-1, 0, 0]) < 60);
  const W = noon.on([3, 0.1, 3], [0, 1, 0]);
  /* 맑은 한낮의 땅에 1㎡ 에 800 ~ 1100W 가 온다 */ ok.ok(W > 800 && W < 1100, String(W));
  ok.equal(at(1, []).light.on([3, 0.1, 3], [0, 1, 0]), 0);
  ok.ok(sunAt(9).to[0] > 0 && sunAt(16).to[0] < 0);
});
test('덮으면 그만큼 어둡다. 성긴 발은 성긴 만큼만 가리고, 덮개를 치우면 도로 밝다', () => {
  const posts = [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]].map(([x, z]) => ({ kind: '기둥', at: { p: [x, 0, z] } })),
    under = (kind) => at(12, [...(kind ? [{ kind, at: { p: [0, 2.4, 0] } }] : []), ...posts]).lux([0.3, 0.3, 0.5]),
    L = ['지붕널', '발지붕', null].map(under);
  ok.ok(L[0] < L[1] / 10 && L[1] < L[2] && L[1] > 0.3 * L[2], L.join());
});
test('해 질 녘과 구름과 안개는 이어져 어두워진다. 안개 속 먼 것부터 안 보인다', () => {
  const T = Array.from({ length: 40 }, (_, i) => at(17 + i * 0.08, []).light.outside());
  for (let i = 1; i < T.length; i++) ok.ok(T[i] <= T[i - 1] + 1e-9 && T[i - 1] - T[i] < 0.2, T.map((v) => v.toFixed(2)).join());
  ok.ok(T[0] > 0.95 && T.at(-1) < 0.2);
  const see = (z, mist) => at(12, [{ kind: '궤', at: { p: [0, 0, z] } }], { sky: {}, turn: (w) => mist && w.own.sky.do.turn({ ...w.own.sky.read.plan(), g: [0, 0], p: 0, q: 10, lump: 0, cloud: 0, mist: 1 }) }).sees(0);
  ok.ok(see(6, 1) && see(7.5, 0) && hazy(1, 60) < 0.021 && hazy(1, 0) === 1 && hazy(0.5, 20) > hazy(1, 20));
});
test('안개 속에서 못 본 먼 것을 없어졌다고 여기지 않는다. 걷힌 뒤에 보고 없으면 안다', () => {
  for (const mist of [1, 0]) {
    const w = town([{ at: [0, 0, -6] }], [{ kind: '상자돌', at: { p: [0, 0, 6] } }], { more: { kinds: { 상자돌: box(0.15) } }, start: 39600 });
    if (mist) w.own.sky.do.turn({ ...w.own.sky.read.plan(), g: [0, 0], p: 0, q: 10, lump: 0, cloud: 0, mist: 1 });
    const m = w.bench.minds.get(w.k(0)),
      look = () => (m.receive(w.bench.sense.near(w.k(0))), m.receive(w.bench.sense.round(w.k(0))));
    look();
    m.save().on[0] = 1;
    w.own.things.do.lose(w.T.all().find((o) => o.kind === '상자돌').k, 1);
    look();
    ok.equal(m.save().on[0], mist);
  }
});
test('캄캄한 밤에 뜨거운 겉은 저 혼자 보이고, 식으면 안 보인다. 타든 달궈졌든 온도가 같으면 같다. 찬 달걀은 안 보인다', () => {
  const see = (kind, heat, z = 3) => at(0, [{ kind, at: { p: [0, 0, z] } }], { turn: (w) => heat && w.own.things.do.turn(w.find(kind).k, { heat }) }).sees(0);
  ok.ok(see('쇠', 800) && !see('쇠', 300) && !see('쇠', 0) && !see('달걀', 0));
  ok.ok(!see('쇠', 560, 7) && see('쇠', 900, 7));
  /* 525도 언저리에서 보이기 시작한다 */ ok.ok(glows(450) < 0.001 && glows(525) > 0.01 && glows(800) / glows(525) > 1000);
  /* 한낮에는 달궈져도 더 멀리서 보이지 않는다 */ const noon = (heat) => at(12, [{ kind: '쇠', at: { p: [0, 0, 5] } }], { turn: (w) => heat && w.own.things.do.turn(w.find('쇠').k, { heat }) }).sees(0);
  ok.equal(noon(800), noon(0));
});
test('불을 더한 만큼 밝고, 앞에 앉은 사람이 뒤를 가린다', () => {
  const lx = (n, people = []) => at(0, Array.from({ length: n }, (_, i) => ({ kind: '새가지', at: { p: [0, 0, 3 + i * 0.01] } })), { people, turn: (w) => w.T.all().filter((o) => o.kind === '새가지').forEach((o) => w.own.things.do.turn(o.k, { heat: 900 })) }).lux([0, 0.5, 6]),
    [none, one, three] = [0, 1, 3].map((n) => lx(n));
  ok.ok(one > none && Math.abs((three - none) / (one - none) - 3) < 0.6, [none, one, three].join());
  ok.ok(lx(1, [man(2, [0, 0, 4.5], { at: { pose: 'sit' } })]) < one);
  ok.ok(eyes(luxOf(0.4)) - 0.4 < 1e-9);
});
test('불과 나 사이에 사람이 서면 그 그늘에 든다. 비켜서거나 내 뒤에 서면 그대로이고, 낮에는 티가 안 난다', () => {
  const by = (p, h = 0) => {
    const { w } = at(h, [{ kind: '쇠', at: { p: [0, 0.5, 5] } }], { people: [man(2, [2, 0, 5]), ...(p ? [man(3, p)] : [])], turn: (w) => w.own.things.do.turn(w.find('쇠').k, { heat: 1000 }) });
    return w.bench.sense.near(w.k(2)).light;
  };
  const open = by(null);
  ok.ok(open > 0.3 && by([1, 0, 5]) < 0.5 * open, [open, by([1, 0, 5])].join());
  for (const p of [[1, 0, 6.5], [3, 0, 5]]) ok.equal(by(p), open);
  ok.equal(by([1, 0, 5], 12), by(null, 12));
  /* 걸어서 불 앞을 지나는 동안만 어둡다 */ const { w } = at(0, [{ kind: '쇠', at: { p: [0, 0.5, 5] } }], { people: [man(2, [2, 0, 5]), man(3, [1, 0, 2.7])], sec: 0, plans: { 1: [[rest(1e6)]], 2: [[rest(1e6)]], 3: [[{ act: { do: 'go', path: [[1, 0, 9]], pace: 0.25 } }, rest(1e6)]] }, turn: (w) => w.own.things.do.turn(w.find('쇠').k, { heat: 1000 }) }),
    pass = Array.from({ length: 8 }, () => (w.run(1), [Math.abs(w.T.at(w.k(3), w.own.time.read.now()).p[2] - 5) < 0.17, w.bench.sense.near(w.k(2)).light]));
  ok.ok(pass.some(([before]) => before) && pass.every(([before, v]) => (before ? v < 0.5 * open : v === open)), JSON.stringify(pass));
  /* 불에 다가갈수록 이어져 밝다: 한 칸 안에서도 */ const L = [2, 1.8, 1.6, 1.4].map((x) => at(0, [{ kind: '쇠', at: { p: [0, 0.5, 5] } }], { turn: (w) => w.own.things.do.turn(w.find('쇠').k, { heat: 1000 }) }).w.bench.from.see.lit([x, 0.6, 5], 1));
  ok.ok(L.every((v, i) => !i || v > L[i - 1]), L.join());
});
test('뜨거운 겉은 온도와 트인 넓이만큼 빛을 낸다. 숯 무더기도 쇠도 돌도 한 셈이고, 이름도 개수도 안 묻는다. 식으며 이어져 어두워지고, 덮으면 안 보인다', () => {
  const hot = (kind, heat, o = {}) => {
      const { w } = at(0, [{ kind, at: { p: [0, 0, 1] }, ...o.x }, ...(o.L ?? [])], { ...o, turn: (w) => w.own.things.do.turn(w.find(kind).k, { heat }) });
      return { w, k: w.find(kind).k, lamp: w.bench.from.light.lamps().find((x) => x.k === w.find(kind).k) };
    },
    lm = (...a) => hot(...a).lamp?.lm ?? 0;
  /* 온도 */ const T = [300, 450, 525, 600, 700, 800, 1000].map((v) => lm('쇠', v));
  ok.ok(T[0] === 0 && T.every((v, i) => !i || v > T[i - 1]), T.join());
  /* 넓이: 한 변이 네 배면 겉은 열여섯 배 */ const big = lm('큰쇠', 800) / lm('쇠', 800);
  ok.ok(big > 9 && big < 27, String(big));
  /* 이름 · 재질 */ ok.equal(lm('새쇠', 800), lm('쇠', 800));
  /* 개수: 열둘은 하나의 열두 배쯤이다. 열을 넘으면 깜깜하던 것 */ const [one, many] = [1, 12].map((n) => lm('쇠', 800, { x: { n } }));
  ok.ok(many / one > 6 && many / one < 20, [one, many].join());
  /* 낸 빛은 둘레의 어느 공에서 받아 모아도 낸 만큼이다. 가까이서는 낸 겉이 보내는 것보다 세지 않다 */ for (const d of [5, 50]) ok.ok(Math.abs(falls(0.04, d) * 12.566 * d * d - 1) < 0.01);
  /* 525도는 코앞에서 겨우, 450도는 못 본다 */ const near = (heat) => ((o) => o.w.bench.from.see.sees([0, 0.4, 0.2], o.k, o.w.own.time.read.now(), o.w.k(1)))(hot('쇠', heat));
  ok.ok(near(525) && !near(450));
  /* 식으며 어두워진다 */ const { w, k } = hot('쇠', 900),
    L = Array.from({ length: 6 }, () => (w.run(60), w.bench.from.light.lamps().find((x) => x.k === k)?.lm ?? 0));
  ok.ok(L.every((v, i) => !i || v <= L[i - 1]) && L.at(-1) < L[0] / 10, L.join());
  /* 궤짝으로 덮으면 붉게 달아 있어도 안 보이고 둘레도 캄캄하다 */ const at3 = (o) => [o.w.bench.from.see.sees([0, 1.5, 4], o.k, o.w.own.time.read.now(), o.w.k(1)), o.w.bench.from.light.lux([0, 0.3, 2])],
    [bare, shut] = [[], [{ kind: '통집', at: { p: [0, 0, 1] } }]].map((L) => at3(hot('쇠', 800, { L })));
  ok.ok(bare[0] && !shut[0] && shut[1] < 0.2 * bare[1], JSON.stringify([bare, shut]));
});
test('지붕 밑과 담 그늘에 들면 어두운 만큼 함께 덜 데워진다. 성긴 발은 그만큼만, 담의 볕 드는 쪽은 그대로다', () => {
  const by = (h, L) => {
      const { w, lux } = at(h, [...L, { kind: '검은돌', at: { p: [0, 0, 0.3] } }, { kind: '흰돌', at: { p: [0, 0, -0.3] } }], { people: [], sec: 1200, sky: { cover: 0, damp: 3, air: { day: 15, night: 15 } } });
      return { lux: lux([0, 0.15, 0.3]), heat: ['검은돌', '흰돌'].map((n) => w.find(n).s.heat ?? 15) };
    },
    [open, thin, roof] = [[], ['발처마'], ['처마']].map((L) => by(12, L.map((kind) => ({ kind, at: { p: [0, 0, 0] } }))));
  for (const f of [(o) => o.lux, (o) => o.heat[0], (o) => o.heat[1]]) ok.ok(f(open) > f(thin) && f(thin) > f(roof), JSON.stringify([open, thin, roof]));
  /* 볕을 먹는 만큼 갈린다. 그늘에서는 안 갈린다 */ ok.ok(open.heat[0] - open.heat[1] > 1 && Math.abs(roof.heat[0] - roof.heat[1]) < 0.3, JSON.stringify([open, roof]));
  const wall = (h, x) => by(h, [{ kind: '담', at: { p: [x, 0, 0] } }]),
    [free, east, west] = [by(8, []), wall(8, 0.8), wall(8, -0.8)];
  /* 아침 해는 동쪽(x 의 큰 쪽)에 있다 */ ok.ok(east.lux < 0.2 * free.lux && east.heat[0] < free.heat[0] - 2, JSON.stringify([free, east, west]));
  ok.ok(west.lux > 0.9 * free.lux && Math.abs(west.heat[0] - free.heat[0]) < 0.5, JSON.stringify([free, east, west]));
});
