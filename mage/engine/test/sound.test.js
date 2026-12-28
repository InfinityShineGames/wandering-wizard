// 소리는 지나온 것의 무게와 두께, 돌아온 길, 거리만큼 여려진다. 말소리도 물소리도 같은 자다. 까닭을 하나씩 바꿔 본다
import test from 'node:test';
import ok from 'node:assert/strict';
import { world, man, rest } from './kit.js';
import { ground, scene } from './kit4.js';
import { around, layers, through } from '../0-kernel/sound.js';
import { spread } from '../0-kernel/water.js';
/* 둘레를 다 막은 방 한 칸의 네 벽과 지붕. gap 문간의 너비 */ const room = (dens, thick, gap = 0) => {
  const h = thick / 2,
    side = (p, H) => ({ block: p, h: H });
  return { kinds: { 방: { mat: '막', parts: [side([0, 1.25, -1.5], [1.5, 1.25, h]), side([-1.5, 1.25, 0], [h, 1.25, 1.5]), side([1.5, 1.25, 0], [h, 1.25, 1.5]), side([0, 2.5, 0], [1.5, h, 1.5]), ...(gap ? [side([-(1.5 + gap / 2) / 2, 1.25, 1.5], [(1.5 - gap / 2) / 2, 1.25, h]), side([(1.5 + gap / 2) / 2, 1.25, 1.5], [(1.5 - gap / 2) / 2, 1.25, h])] : [side([0, 1.25, 1.5], [1.5, 1.25, h])])] } }, mats: { 막: { dens } } };
};
// 방 안의 사람이 외치면 밖에서 얼마나 들리나
const call = ({ dens, thick, gap, x = 0, z = 4, loud = 1 } = {}) => {
  const w = world([man(1, [0, 0, 0]), man(2, [x, 0, z])], dens ? [{ kind: '방', at: { p: [0, 0, 0] } }] : [], { 1: [{ acts: [rest(50)], say: { to: 'all', loud, c: { s: 'hunger', w: 'i' } } }] }, { more: dens ? room(dens, thick, gap) : undefined });
  w.run(8);
  const h = (w.log[2] ?? []).flatMap((v) => v.heard ?? []).find((o) => o.voice === 1);
  return { loud: h?.loud ?? 0, clear: !!h?.c };
};
test('막은 것이 무겁고 두꺼울수록 여리다: 천막 너머의 말은 알아듣고 돌집 안의 말은 안 들린다', () => {
  const open = call(),
    tent = call({ dens: 300, thick: 0.002 }),
    felt = call({ dens: 300, thick: 0.01 }),
    stone = call({ dens: 2500, thick: 0.3 });
  ok.ok(open.loud >= tent.loud && tent.loud > felt.loud && felt.loud > stone.loud, JSON.stringify([open, tent, felt, stone]));
  ok.ok(tent.clear && !stone.clear && stone.loud === 0);
  /* 짝: 같은 돌이라도 종잇장만큼 얇으면 천처럼 샌다 */ ok.ok(call({ dens: 2500, thick: 0.00024 }).loud > felt.loud);
});
test('무게가 같으면 재질이 달라도 같게 막고, 두 겹은 붙은 한 겹보다 더 막는다', () => {
  ok.ok(Math.abs(layers([[0, 0.02, 600]]) - layers([[0, 0.005, 2400]])) < 1e-9);
  ok.ok(layers([[0, 0.02, 600], [0.5, 0.52, 600]]) < layers([[0, 0.04, 600]]));
  ok.ok(Math.abs(layers([[0, 0.02, 600], [0.02, 0.04, 600]]) - through(24)) < 1e-9);
  ok.ok(around(0) > around(0.5) && around(0.5) > around(2));
});
test('돌집에도 문간이 트여 있으면 그리로 샌다. 문간 앞이 옆보다 잘 들린다', () => {
  const front = call({ dens: 2500, thick: 0.3, gap: 0.9 }),
    side = call({ dens: 2500, thick: 0.3, gap: 0.9, x: 4, z: 0 });
  ok.ok(front.loud > side.loud && front.loud > 0.1, JSON.stringify([front, side]));
});
// 도랑. 비탈을 따라 한 분마다 L 리터를 흘려보낸다. 처음 지도에는 물길이 없다. 마지막에 들은 물소리. wait 붓기를 멈추고 기다린 분
const ditch = ({ tilt = 30, L = 0, wall = 0, wait = 0 } = {}) => {
  const w = world([man(1, [0, 0, 1])], wall ? [{ kind: '방', at: { p: [0, 0, 1] } }] : [], { 1: [[rest(1e6)]] }, { ground: ground((x, z) => (z > 3 && z < 3.6 ? -20 - tilt * (8 - x) * 0.5 : 0)), more: { ...(wall ? room(2500, 0.3) : {}), ground: { soils: { 흙: { in: 0, hold: 0, film: 0.6 } } } } });
  for (let i = 0; i < 10; i++) {
    if (L) w.own.ground.do.pour(w.own.ground.read.cellOf(6, 3.3), L);
    w.run(60);
  }
  w.run(60 * wait);
  const v = w.bench.sense.near(w.k(1));
  return v.heard.find((h) => h.noise === 'water')?.loud ?? 0;
};
test('살면서 튼 도랑도 물이 흐르면 소리가 난다. 많이, 가파르게 흐를수록 크고, 멎으면 없다. 돌집 안에서는 안 들린다', () => {
  const much = [0, 900, 1800, 3600].map((L) => ditch({ L })),
    steep = [15, 30, 60].map((tilt) => ditch({ tilt, L: 1800 }));
  ok.equal(much[0], 0);
  for (const T of [much, steep]) for (let i = 1; i < T.length; i++) ok.ok(T[i] > T[i - 1], String([much, steep]));
  ok.equal(ditch({ L: 3600, wait: 60 }), 0);
  ok.equal(ditch({ L: 3600, wall: 1 }), 0);
});
// 두 사람의 머리 사이에서 남는 몫. 가운데에 벽(재질의 무게, 너비, 높이, 두께)이나 언덕을 둔다
const left = ({ dens, wide = 4, high = 8, thick = 0.3, half = 1.5, hill, skew = 0 } = {}) => {
  const w = world([man(1, [-skew, 0, -half]), man(2, [skew, 0, half])], dens ? [{ kind: '벽', at: { p: [0, 0, 0] } }] : [], { 1: [[rest(1e6)]], 2: [[rest(1e6)]] }, { ...(dens ? { more: { kinds: { 벽: { mat: '막', parts: [{ block: [0, high / 2, 0], h: [wide / 2, high / 2, thick / 2] }] } }, mats: { 막: { dens } } } } : {}), ...(hill ? { ground: ground(hill) } : {}) }),
    e = (k) => ((p) => [p[0], p[1] + 1.5, p[2]])(w.T.at(w.k(k), 0).p),
    [a, b] = [w.bench.from.muffles(e(1), e(2)), w.bench.from.muffles(e(2), e(1))];
  ok.equal(a, b);
  return a;
};
const falls = (L, most = 1) => L.forEach((v, i) => ok.ok(v <= most && (!i || v < L[i - 1]), String(L)));
test('벽이 넓을수록, 높을수록 멀리 돌아 여리다. 아무리 넓어도 도로 커지지 않는다', () => {
  falls([1, 2, 4, 6, 7.8, 8.2, 10, 15].map((wide) => left({ dens: 2500, wide })));
  falls([1.6, 2.4, 4, 5.2, 6, 8].map((high) => left({ dens: 2500, wide: 15, high })));
  falls([2, 6, 12].map((wide) => left({ dens: 2500, wide, skew: 1.2 })));
});
test('땅도 벽처럼 막는다. 높은 언덕일수록 여리고, 파인 데는 안 막는다', () => {
  falls([0, 200, 300, 400].map((h) => left({ half: 5, hill: (x, z) => (Math.abs(z) < 2 ? h : 0) })));
  ok.equal(left({ half: 5, hill: (x, z) => (Math.abs(z) < 2 ? -200 : 0) }), 1);
});
test('물결보다 가는 것은 소리를 안 막는다. 굵어질수록 막는다', () => {
  const L = [0.01, 0.08, 0.2, 0.5, 2].map((d) => left({ dens: 600, wide: d, thick: d, high: 3 }));
  falls(L);
  ok.ok(L[0] > 0.99 && L[1] > 0.9 && L[4] < 0.1, String(L));
});
// 사람의 양쪽에 도랑이 하나씩. 앞(z 3.3)과 뒤(z -3.3)에 붓는 양. wall 앞을 막는 돌벽
const both = (front, back, wall) => {
  const w = world([man(1, [0, 0, 0])], wall ? [{ kind: '벽', at: { p: [0, 0, 1.6] } }] : [], { 1: [[rest(1e6)]] }, { ground: ground((x, z) => (Math.abs(Math.abs(z) - 3.3) < 0.3 ? -20 - 15 * (8 - x) : 0)), more: { kinds: { 벽: { mat: '막', parts: [{ block: [0, 2.5, 0], h: [8, 2.5, 0.2] }] } }, mats: { 막: { dens: 2500 } }, ground: { soils: { 흙: { in: 0, hold: 0, film: 0.6 } } } } });
  for (let i = 0; i < 10; i++) {
    for (const [L, z] of [[front, 3.3], [back, -3.3]]) if (L) w.own.ground.do.pour(w.own.ground.read.cellOf(6, z), L);
    w.run(60);
  }
  const h = w.bench.sense.near(w.k(1)).heard.find((o) => o.noise === 'water');
  return { loud: h?.loud ?? 0, z: h ? Math.sign(h.from[1]) : 0 };
};
test('벽 하나는 그 너머의 물소리만 막는다. 다른 데서 나는 물소리는 제 길로 온다', () => {
  const open = both(3600, 1800),
    wall = both(3600, 1800, true),
    back = both(0, 1800);
  /* 막힌 것이 없으면 큰 물 쪽에서 들린다 */ ok.equal(open.z, 1, JSON.stringify([open, wall, back]));
  /* 큰 물을 벽으로 막으면 뒤의 작은 물이 그대로 들리고, 소리는 그쪽에서 온다 */ ok.ok(back.loud > 0.02 && wall.loud >= back.loud && wall.loud < open.loud && wall.z === -1, JSON.stringify([open, wall, back]));
  /* 짝: 뒤에 물이 없으면 같은 벽이 다 막는다 */ ok.ok(both(3600, 0, true).loud < back.loud);
});
test('떨어지며 잃는 힘은 높이의 차이만큼이다', () => {
  const N = 5,
    run = (high) => {
      const LOSS = new Float64Array(25),
        W = new Float64Array(25);
      W[12] = 0.1;
      spread({ N, O: [12], Z: Float64Array.from({ length: 25 }, (_, i) => (i === 12 ? high : 0)), W, F: new Float64Array(25), STAY: new Uint8Array(25), LOSS });
      return LOSS[12];
    };
  ok.ok(run(1) > run(0.2) && run(0.2) > run(0) && run(0) > 0);
});
// 1번이 듣는다. 2번이 z 에서 loud 로(안 적으면 작게 0.15) 말하고, 더 있는 이들도 같은 초에 소리친다. rain 한 시간에 mm
const amid = ({ loud: said, z = 2.5, others = [], rain = 0 } = {}) => {
  /* 비가 내리기 시작한 뒤에 말한다 */ const say = (loud) => [[rest(90)], { acts: [rest(50)], say: { to: 'all', loud, c: { s: 'well', w: 'i' } } }],
    w = scene([], { sky: { rain, wind: 1 }, people: [man(1, [0, 0, -7]), man(2, [0, 0, z - 7]), ...others.map(([x, z], i) => man(3 + i, [x, 0, z - 7]))], plans: { 1: [[rest(1e6)]], 2: say(said ?? 0.15), ...Object.fromEntries(others.map(([, , v], i) => [3 + i, say(v)])) } });
  w.run(98);
  const h = (w.log[1] ?? []).flatMap((v) => v.heard ?? []).find((o) => o.voice === 2);
  return { loud: h?.loud ?? 0, clear: !!h?.c };
};
test('함께 난 소리는 세기를 더한 만큼 말을 묻는다. 여럿이 외치는 속의 작은 말은 못 알아듣고, 크게 하거나 외치던 이들이 소곤거리면 알아듣는다', () => {
  const near = [[1.5, 2], [-1.5, 2], [2, 0.5]].map((p) => [...p, 1]),
    soft = near.map(([x, z]) => [x, z, 0.1]);
  ok.ok(amid().clear && !amid({ others: near }).clear && amid({ others: soft }).clear);
  ok.ok(amid({ loud: 1, others: near.slice(0, 1) }).clear);
  /* 하나씩 더할수록 묻힌다 */ const L = [0, 1, 2, 3].map((n) => amid({ loud: 0.6, others: near.slice(0, n) }).clear);
  ok.ok(L[0] && !L[3] && L.every((v, i) => !i || v <= L[i - 1]), L.join());
});
test('비가 쏟아질수록 가까이서 크게 말해야 알아듣는다. 여느 말은 곁에서 알아듣는다', () => {
  const heard = (rain) => [0.15, 0.2, 0.3, 0.45, 0.6, 1].map((loud) => amid({ loud, rain, z: 12 }).clear),
    [dry, some, storm] = [0, 5, 25].map(heard),
    n = (L) => L.filter(Boolean).length;
  ok.ok(n(dry) > n(storm) && n(dry) >= n(some) && n(some) >= n(storm) && dry[2] && !storm[2] && storm[5], JSON.stringify([dry, some, storm]));
  ok.ok(amid({ loud: 0.3, rain: 25 }).clear && amid({ z: 4 }).clear && !amid({ z: 4, rain: 25 }).clear);
});
test('안 보이는 데서 난 소리는 어느 쪽 얼마쯤인지만 안다. 보이면 눈으로 안다', () => {
  const at = (first) => {
    const w = world([man(1, [0, 0, 0]), man(2, [1.3, 0, 7.1])], first, { 1: [[rest(1e6)]], 2: [{ acts: [rest(50)], say: { to: 'all', loud: 1, c: { s: 'well', w: 'i' } } }] }, { more: { kinds: { 담: { mat: '나무', parts: [{ block: [0, 1, 0], h: [3, 1, 0.02] }] } } } });
    w.run(8);
    const h = w.log[1].flatMap((v) => v.heard ?? []).find((o) => o.voice === 2);
    return Math.sqrt((h.from[0] - 1.3) * (h.from[0] - 1.3) + (h.from[1] - 7.1) * (h.from[1] - 7.1));
  };
  const [open, hid] = [at([]), at([{ kind: '담', at: { p: [0, 0, 5] } }])];
  ok.ok(open < 0.2 && hid > open && hid < 2, [open, hid].join());
});
// 1번이 sleepy 만큼 졸린 채 자고 있다. 1.5m 옆의 사람들이 저마다 이만큼 크게 말한다. 깼나
const roused = (voices, { sleepy = 80, h = 1, rain = 0 } = {}) => {
  /* 비는 살에 닿으면 깨운다. 소리만 보려고 지붕 밑에 눕힌다 */ const w = scene([{ kind: '지붕', at: { p: [0, 0, 0] } }], {
    sky: { rain, wind: 0.3, air: { day: 24, night: 24 } },
    people: [man(1, [0, 0, 0], { at: { p: [0, 0, 0], pose: 'lie', asleep: 1, slept: 600 }, body: { hunger: 10, thirst: 10, tired: 60, sleepy, gut: 0 } }), ...voices.map((_, i) => man(2 + i, [i ? -1.5 : 1.5, 0, i > 1 ? 1 : 0]))],
    plans: { 1: [[rest(1e6)]], ...Object.fromEntries(voices.map((loud, i) => [2 + i, [[rest(100)], { acts: [rest(200)], say: { to: 'all', loud, c: { s: 'well', w: 'i' } } }]])) },
    more: { top: { start: h * 3600 }, kinds: { 지붕: { mat: '나무', parts: [{ block: [0, 2.2, 0], h: [3, 0.05, 3] }, ...[[-2.9, -2.9], [2.9, -2.9], [-2.9, 2.9], [2.9, 2.9]].map(([x, z]) => ({ mat: '나무', rod: [[x, -0.5, z], [x, 2.16, z]], r: 0.04 }))] } } },
  });
  w.run(98);
  if (!w.own.bodies.read.of(w.k(1)).asleep) return '벌써 깼다';
  w.run(12);
  return !w.own.bodies.read.of(w.k(1)).asleep;
};
test('자는 이는 깊이 잘수록 큰 소리에 깬다. 여럿이 함께 말하면 하나로는 안 깨던 것에 깨고, 빗소리는 깨우지 않고 말을 묻는다', () => {
  const L = [0.1, 0.2, 0.3, 0.45, 0.7, 1],
    [first, dawn] = [{ sleepy: 80, h: 1 }, { sleepy: 24, h: 5 }].map((o) => L.map((v) => roused([v], o))),
    n = (A) => A.filter((v) => v === true).length;
  ok.ok(!first.includes('벌써 깼다') && !dawn.includes('벌써 깼다') && n(dawn) > n(first) && n(first) > 0 && !dawn[0], JSON.stringify([first, dawn]));
  ok.deepEqual([roused([0.5]), roused([0.5, 0.5, 0.5, 0.5])], [false, true]);
  ok.deepEqual([roused([0.7]), roused([0.7], { rain: 25 }), roused([], { rain: 25 })], [true, false, false]);
});
