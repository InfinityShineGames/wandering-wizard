// 몸의 추위와 더위. 몸이 낸 열과 나간 열의 차이가 쌓인다. 덮은 것의 이름도, 자는지 깼는지도 따로 묻지 않는다. 까닭마다 뒤집은 짝을 둔다
import test from 'node:test';
import ok from 'node:assert/strict';
import { man, rest } from './kit.js';
import { scene } from './kit4.js';
import { NAMES, steady } from './skies.js';
const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  wall = (p, h) => ({ block: p, h }),
  kinds = {
    이불: box('천', [0.7, 0.03, 0.95], { fill: 0.2 }),
    홑청: box('천', [0.7, 0.005, 0.95], { fill: 0.2 }),
    무명씨: box('천', [0.7, 0.03, 0.95], { fill: 0.2 }),
    짚더미: box('마른풀', [0.7, 0.1, 0.95], { fill: 0.15 }),
    나무널: box('나무', [0.7, 0.01, 0.95]),
    방: { mat: '흙', parts: [wall([0, 1.1, 2.6], [2.6, 1.1, 0.1]), wall([0, 1.1, -2.6], [2.6, 1.1, 0.1]), wall([2.6, 1.1, 0], [0.1, 1.1, 2.6]), wall([-2.6, 1.1, 0], [0.1, 1.1, 2.6]), wall([0, 2.3, 0], [2.7, 0.1, 2.7])] },
    큰돌: box('돌', [0.3, 0.15, 0.3]),
    덩이돌: box('돌', [0.12, 0.1, 0.12]),
    /* 네 귀에 기둥을 박은 그늘막 */ 그늘막: { mat: '마른풀', parts: [wall([0, 2.2, 0], [2, 0.05, 2]), ...[[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]].map(([x, z]) => ({ mat: '나무', rod: [[x, -0.5, z], [x, 2.16, z]], r: 0.04 }))] },
  };
// 한 사람이 가만히 있는다. 덮은 것은 몸 위에, 깐 것은 몸 밑에 놓인다
const still = ({ first = [], S = [], sky = '맑음', at = 23, hours = 4, pose = 'lie', wears = 1, wet, two, cover, bed, cold = 0, sleepy = 5, air, light = [], who, more = {}, wind } = {}) => {
  const lie = (x, y) => ({ p: [x, y, 0], dir: [0, 1], pose }),
    b = { hunger: 5, thirst: 5, tired: 5, sleepy, gut: 0, cold },
    x = { clad: Array.from({ length: +wears }, () => ({ kind: '옷' })), ...who },
    y = bed ? 2 * kinds[bed].parts[0].h[1] : 0,
    w = scene([...first, ...(bed ? [{ kind: bed, at: { p: [0, 0, 0] } }] : [])], {
      people: [man(1, [0, y, 0], { at: lie(0, y), body: b, ...x }), ...(two ? [man(2, [two, y, 0], { at: lie(two, y), body: b, ...x })] : [])],
      plans: { 1: [[rest(1e6)]], 2: [[rest(1e6)]] },
      sky,
      light,
      more: { kinds: { ...kinds, ...more }, top: { start: at * 3600, first: S.map((s) => ({ s })), sky: steady({ ...NAMES[sky], ...(air ? { air: { day: air[0], night: air[1] } } : {}), ...(wind === undefined ? {} : { wind }) }) } },
    }),
    T = w.own.things;
  if (wet) for (const o of T.read.all()) if (wet.includes(o.kind)) T.do.turn(o.k, { wet: 1 });
  if (cover) T.do.gain({ kind: cover, n: 1, s: wet?.includes(cover) ? { wet: 1 } : {} }, { on: w.k(1), p: [0, w.own.things.read.form(w.k(1)).hi[1], 0] }, 999);
  const was = w.own.bodies.read.all().find((q) => q.key === 1).g.thirst;
  w.run(hours * 3600);
  const m = w.own.bodies.read.all().find((q) => q.key === 1);
  return { cold: m.g.cold, thirst: m.g.thirst - was, hunger: m.g.hunger, asleep: m.asleep, w };
};
const cold = (x) => still(x).cold,
  room = [{ kind: '방', at: { p: [0, 0, 0] } }];
test('추운 밤의 한데: 덮은 만큼 덜 춥다. 이름이 아니라 두께와 물기가 가른다', () => {
  const [none, thin, thick, nameless, wet] = [{}, { cover: '홑청' }, { cover: '이불' }, { cover: '무명씨' }, { cover: '이불', wet: ['이불'] }].map((x) => cold({ ...x, air: [8, 0] }));
  ok.ok(none > thin + 2 && thin > thick + 5, [none, thin, thick].join());
  ok.equal(nameless, thick);
  ok.ok(wet > thick + 3, [wet, thick].join());
});
test('같은 밤이라도 입은 만큼, 마른 만큼 덜 춥다', () => {
  const [bare, dressed, soaked] = [{ wears: 0 }, {}, { wet: ['옷'] }].map(cold);
  ok.ok(bare > dressed + 10 && soaked > dressed + 3, [bare, dressed, soaked].join());
});
test('같은 옷이라도 겹쳐 입을수록 덜 춥다. 먼저 입은 것이 살에 가깝고 더 따뜻하다', () => {
  const L = [1, 2, 3].map((n) => still({ wears: n, hours: 1 }));
  ok.ok(L[1].cold < L[0].cold - 5 && L[2].cold < L[1].cold - 5, L.map((x) => x.cold).join());
  const T = L[2].w.own.things.read.worn(L[2].w.k(1)).sort((a, b) => a.at.i - b.at.i).map((o) => o.s.heat);
  ok.ok(T[0] > T[1] + 1 && T[1] > T[2] + 1, T.join());
});
test('구름 없는 밤이 흐린 밤보다 춥고, 한데가 방 안보다 춥다', () => {
  const [clear, cloudy, indoors] = [{}, { sky: '안개' }, { first: room }].map(cold);
  ok.ok(clear > cloudy + 5 && clear > indoors + 10, [clear, cloudy, indoors].join());
});
test('곁에 바짝 누운 산 몸은 덜 춥게 한다. 떨어져 누우면 그렇지 않다', () => {
  const [alone, near, far] = [{}, { two: 0.29 }, { two: 1.5 }].map(cold);
  ok.ok(near < alone - 5 && Math.abs(far - alone) < 2, [alone, near, far].join());
});
// 뜨거운 것은 무엇을 입었든 몸을 더 춥게 하지 않는다. 몸에서 옷을 지나 나가는 열을 두 군데서 세면 거꾸로 간다(검토 47)
const falls = (L, by, name) => {
  L.forEach((v, i) => i && ok.ok(v <= L[i - 1] + 0.01, name + ' ' + L.map((x) => x.toFixed(2))));
  ok.ok(L.at(-1) < L[0] - by, name + ' ' + L.map((x) => x.toFixed(2)));
};
test('곁의 돌이 뜨거울수록, 가까울수록 덜 춥다. 몇 벌을 입어도, 젖었어도 그렇다', () => {
  const by = { air: [5, 0], hours: 0.5 },
    stone = (T, x = 1.5) => ({ first: [{ kind: '큰돌', at: { p: [x, 0, 0] } }], S: [T ? { heat: T } : {}] });
  for (const wears of [0, 1, 2, 3])
    falls(
      [0, 100, 200, 400, 700].map((T) => cold({ ...by, ...stone(T), wears })),
      0.2,
      wears + '벌, 뜨거운 만큼',
    );
  for (const wet of [undefined, ['옷']])
    falls(
      [3, 1.8, 1.5, 1.2, 0.9].map((x) => cold({ ...by, ...stone(400, x), wet })),
      1,
      '가까운 만큼 ' + wet,
    );
});
test('젖은 옷을 입은 사람도 불에 다가앉을수록 덜 춥다', () => {
  const fire = (x) => cold({ hours: 1 / 3, air: [5, 0], wet: ['옷'], first: [{ kind: '가지', at: { p: [x ?? 2, 0, 0] } }], light: x ? [['가지', 0]] : [] });
  falls([fire(), fire(2.5), fire(2), fire(1.5), fire(1)], 1.5, '불');
});
test('이불 밑에 안은 돌도, 살에 닿은 돌도 뜨거울수록 덜 춥다', () => {
  const hug = (x, cover, L) => L.map((T) => cold({ cover, hours: 1.5, air: [5, -5], first: [{ kind: '덩이돌', at: { p: [x, 0, 0] } }], S: [T ? { heat: T } : {}] }));
  falls(hug(0.34, '이불', [0, 60, 120, 250]), 2, '이불 밑');
  falls(hug(0.29, undefined, [0, 30, 60, 120]), 2, '닿은 돌');
});
test('짚을 깔면 맨땅보다 덜 춥다. 널은 짚만 못하다', () => {
  const [ground, plank, straw] = [{}, { bed: '나무널' }, { bed: '짚더미' }].map(cold);
  /* 땅은 밤공기보다 따뜻해서 짚의 덕이 크지 않다. 높이 누운 만큼 바람도 더 맞는다. 널과의 차이가 5를 넘던 것은 널에서 몸에 데워진 데를 0.3도로 자르던 탓이다(지금 10.9도) */ ok.ok(straw < ground - 1.5 && straw < plank - 0.5 && plank < ground - 1, [ground, plank, straw].join());
});
test('자는 몸도 같은 법칙으로 식는다. 잔다고 따뜻해지지 않는다', () => {
  const a = still({ sleepy: 95, hours: 2 }),
    b = still({ hours: 2 }),
    c = still({ sleepy: 95, hours: 2, first: room, cover: '이불' });
  ok.ok(a.asleep && !b.asleep);
  ok.ok(a.cold >= b.cold && c.cold < 1, [a.cold, b.cold, c.cold].join());
});
test('더운 날 볕 아래에서는 땀이 나 목이 마르다. 그늘에서는 덜하고, 봄날에는 안 그렇다', () => {
  const day = { at: 11, pose: 'sit', hours: 3, air: [34, 24] },
    sun = still(day),
    shade = still({ ...day, first: [{ kind: '그늘막', at: { p: [0, 0, 0] } }] }),
    spring = still({ ...day, air: [22, 12] });
  ok.ok(sun.thirst > shade.thirst + 1 && shade.thirst >= spring.thirst - 0.1, [sun.thirst, shade.thirst, spring.thirst].join());
  ok.equal(sun.cold, 0);
});
test('실제와 견준다: 바람 없는 방에서 맨몸은 28도쯤, 옷 한 벌(1 clo에 조금 못 미친다)은 23도쯤이 편하다. 그보다 낮으면 추워진다', () => {
  const at = (deg, wears) => cold({ first: room, pose: 'sit', at: 11, hours: 2, wears, air: [deg, deg] });
  const bare = [28, 23, 18].map((d) => at(d, 0)),
    dressed = [23, 16, 9].map((d) => at(d, 1));
  for (const L of [bare, dressed]) ok.ok(L[0] < 1 && L[1] > 3 && L[2] > L[1] + 5, [...bare, ...dressed].join());
});
test('추우면 떨고, 떤 만큼 더 배고프다', () => {
  const a = still({ wears: 0, cold: 50 }),
    b = still({ first: room, cover: '이불' });
  ok.ok(a.hunger > b.hunger + 2, [a.hunger, b.hunger].join());
});
// 둘러막힌 데. 방이라는 이름은 없다: 둘러싼 것의 두께와 재질과 트인 데와, 그 안에서 난 열이 기온을 정한다
const house = (mat, th, r = 2.6, open = 0) => ({ mat, parts: [wall([0, 2.2 + th, 0], [r + 0.1, th, r + 0.1]), wall([0, 1.1, r], [r, 1.1, th]), wall([0, 1.1, -r], [r, 1.1, th]), wall([r, 1.1, 0], [th, 1.1, r]), wall([-r, 1.1, 0], [th, 1.1, r])].filter((_, i) => i === 0 || i > open).concat(/* 벽을 빼도 지붕은 네 기둥이 받친다 */ open ? [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => ({ mat: '나무', rod: [[x * r, -0.5, z * r], [x * r, 2.2 + th, z * r]], r: 0.04 })) : []) }),
  within = (방, x = {}) => cold({ first: [{ kind: '방', at: { p: [0, 0, 0] } }, ...(x.first ?? [])], more: { 방 }, S: x.S ? [{}, ...x.S] : [], hours: 2, ...(({ first, S, ...y }) => y)(x) });
test('벽이 두꺼울수록 밤이 덜 춥다. 두께가 같으면 열이 느리게 지나는 재질이 덜 춥다', () => {
  falls(
    [0.001, 0.01, 0.05, 0.2].map((th) => within(house('흙', th))),
    1,
    '흙벽의 두께',
  );
  const [wood, stone] = ['나무', '돌'].map((m) => within(house(m, 0.03), { air: [5, 0] }));
  ok.ok(wood < stone - 0.2, [wood, stone].join());
});
test('벽을 하나씩 뺄수록 더 춥다. 다 빼면 한데나 지붕 밑이다', () => {
  /* 다섯 걸음을 기둥 넷으로만 받치는 데는 나무 지붕이라야 한다. 흙 지붕은 제 무게로 부러진다 */ falls([4, 3, 2, 1, 0].map((n) => within(house('나무', 0.1, 2.6, n), { wind: 3 })), 5, '뺀 벽');
});
test('방을 데우는 것은 그 안에서 난 열이다. 불이든 달군 돌이든 곁의 사람이든, 어디에 있든 같다. 밖에 있는 것은 못 데운다', () => {
  const H = house('흙', 0.1, 4),
    air = [5, 0],
    stones = (T, x = 3) => within(H, { air, first: [-0.7, 0, 0.7].map((z) => ({ kind: '큰돌', at: { p: [x, 0, z] } })), S: [T, T, T].map((v) => (v ? { heat: v } : {})) }),
    fire = (x) => within(H, { air, first: [{ kind: '가지', at: { p: [x, 0, 0] } }], light: [['가지', 0]] });
  falls([stones(0), stones(200), stones(400), stones(700)], 1.5, '돌의 온도');
  const [a, b, c, out, none] = [fire(2.2), fire(2.9), fire(3.6), fire(6), within(H, { air })];
  ok.ok(Math.max(a, b, c) - Math.min(a, b, c) < 6 && Math.max(a, b, c) < none - 3 && Math.abs(out - none) < 1.5, [a, b, c, out, none].join());
  const small = house('나무', 0.05, 1.8);
  ok.ok(within(small, { air, two: 1.4 }) < within(small, { air }) - 0.1);
});
test('가벼운 몸이 먼저 식는다. 어른이든 아이든 무게와 겉넓이가 정한다', () => {
  falls(
    [40, 50, 63, 80, 110].map((kg) => cold({ wears: 0, hours: 1, who: { kg } })),
    5,
    '몸무게',
  );
  ok.ok(cold({ wears: 0, hours: 1, who: { tall: 0.9, kg: 13 } }) > cold({ wears: 0, hours: 1 }) + 3);
});
test('덮은 것이 성길수록 바람에 더 춥다', () => {
  const lid = (fill) => cold({ cover: '덮개', more: { 덮개: box('나무', [0.7, 0.02, 0.95], { fill }) }, wind: 9, hours: 2 });
  /* 널은 위쪽 반만 덮는다. 살갗이 식어 가며 덜 뺏기므로 차이가 작다 */ falls([0.1, 0.2, 0.3, 0.5].map(lid), 2, '찬 몫');
});
test('곁에 누운 사람이 벌어질수록 이어서 더 춥다. 어디서도 뛰지 않는다', () => {
  const L = [0.285, 0.29, 0.295, 0.3, 0.305, 0.31, 0.33, 0.36, 0.45, 0.6, 0.9, 1.6].map((two) => cold({ two, hours: 2 }));
  /* 겉을 칸으로 갈라 재므로 아주 가까운 데서는 1쯤 흔들린다 */ for (const [i, v] of L.entries()) if (i) ok.ok(v - L[i - 1] < 8 && v - L[i - 1] > -1.5, L.join());
  ok.ok(L.at(-1) > L[0] + 15);
});
