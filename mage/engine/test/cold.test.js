// 몸의 추위와 더위. 몸이 낸 열과 나간 열의 차이가 쌓인다. 덮은 것의 이름도, 자는지 깼는지도 따로 묻지 않는다. 까닭마다 뒤집은 짝을 둔다
import test from 'node:test';
import ok from 'node:assert/strict';
import { man, rest } from './kit.js';
import { scene, wild } from './kit4.js';
const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x }),
  wall = (p, h) => ({ block: p, h }),
  kinds = {
    이불: box('천', [0.7, 0.03, 0.95], { fill: 0.2 }),
    홑청: box('천', [0.7, 0.005, 0.95], { fill: 0.2 }),
    무명씨: box('천', [0.7, 0.03, 0.95], { fill: 0.2 }),
    짚더미: box('마른풀', [0.7, 0.1, 0.95], { fill: 0.15 }),
    나무널: box('나무', [0.7, 0.01, 0.95]),
    방: { mat: '흙', parts: [wall([0, 1.1, 2.6], [2.6, 1.1, 0.1]), wall([0, 1.1, -2.6], [2.6, 1.1, 0.1]), wall([2.6, 1.1, 0], [0.1, 1.1, 2.6]), wall([-2.6, 1.1, 0], [0.1, 1.1, 2.6]), wall([0, 2.3, 0], [2.7, 0.1, 2.7])] },
    /* 네 귀에 기둥을 박은 그늘막 */ 그늘막: { mat: '마른풀', parts: [wall([0, 2.2, 0], [2, 0.05, 2]), ...[[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]].map(([x, z]) => ({ mat: '나무', rod: [[x, -0.5, z], [x, 2.16, z]], r: 0.04 }))] },
  };
// 한 사람이 가만히 있는다. 덮은 것은 몸 위에, 깐 것은 몸 밑에 놓인다
const still = ({ first = [], S = [], sky = '맑음', at = 23, hours = 4, pose = 'lie', wears = 1, wet, two, cover, bed, cold = 0, sleepy = 5, air } = {}) => {
  const lie = (x, y) => ({ p: [x, y, 0], dir: [0, 1], pose }),
    b = { hunger: 5, thirst: 5, tired: 5, sleepy, gut: 0, cold },
    x = wears ? { clad: [{ kind: '옷' }] } : {},
    y = bed ? 2 * kinds[bed].parts[0].h[1] : 0,
    w = scene([...first, ...(bed ? [{ kind: bed, at: { p: [0, 0, 0] } }] : [])], {
      people: [man(1, [0, y, 0], { at: lie(0, y), body: b, ...x }), ...(two ? [man(2, [two, y, 0], { at: lie(two, y), body: b, ...x })] : [])],
      plans: { 1: [[rest(1e6)]], 2: [[rest(1e6)]] },
      sky,
      more: { kinds, top: { start: at * 3600, first: S, sky: { ...wild(sky).top.sky, ...(air ? { air: { day: air[0], night: air[1], rain: -3 } } : {}) } } },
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
  const [none, thin, thick, nameless, wet] = [{}, { cover: '홑청' }, { cover: '이불' }, { cover: '무명씨' }, { cover: '이불', wet: ['이불'] }].map(cold);
  ok.ok(none > thin + 2 && thin > thick + 5, [none, thin, thick].join());
  ok.equal(nameless, thick);
  ok.ok(wet > thick + 3, [wet, thick].join());
});
test('같은 밤이라도 입은 만큼, 마른 만큼 덜 춥다', () => {
  const [bare, dressed, soaked] = [{ wears: 0 }, {}, { wet: ['옷'] }].map(cold);
  ok.ok(bare > dressed + 10 && soaked > dressed + 3, [bare, dressed, soaked].join());
});
test('구름 없는 밤이 흐린 밤보다 춥고, 한데가 방 안보다 춥다', () => {
  const [clear, cloudy, indoors] = [{}, { sky: '안개' }, { first: room }].map(cold);
  ok.ok(clear > cloudy + 5 && clear > indoors + 10, [clear, cloudy, indoors].join());
});
test('곁에 바짝 누운 산 몸은 덜 춥게 한다. 떨어져 누우면 그렇지 않다', () => {
  const [alone, near, far] = [{}, { two: 0.36 }, { two: 1.5 }].map(cold);
  ok.ok(near < alone - 5 && Math.abs(far - alone) < 2, [alone, near, far].join());
});
test('짚을 깔면 맨땅보다 덜 춥다. 널은 짚만 못하다', () => {
  const [ground, plank, straw] = [{}, { bed: '나무널' }, { bed: '짚더미' }].map(cold);
  ok.ok(straw < ground - 3 && straw < plank - 3, [ground, plank, straw].join());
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
  ok.ok(sun.thirst > shade.thirst + 3 && shade.thirst >= spring.thirst - 0.1, [sun.thirst, shade.thirst, spring.thirst].join());
  ok.equal(sun.cold, 0);
});
test('실제와 견준다: 바람 없는 방에서 맨몸은 28도쯤, 옷 한 벌(1 clo에 조금 못 미친다)은 23도쯤이 편하다. 그보다 낮으면 추워진다', () => {
  const at = (deg, wears) => cold({ first: room, pose: 'sit', at: 11, hours: 2, wears, air: [deg, deg] });
  const bare = [28, 23].map((d) => at(d, 0)),
    dressed = [23, 16].map((d) => at(d, 1));
  ok.ok(bare[0] < 1 && bare[1] > 5 && dressed[0] < 1 && dressed[1] > 10, [...bare, ...dressed].join());
});
test('추우면 떨고, 떤 만큼 더 배고프다', () => {
  const a = still({ wears: 0, cold: 50 }),
    b = still({ first: room, cover: '이불' });
  ok.ok(a.hunger > b.hunger + 2, [a.hunger, b.hunger].join());
});
