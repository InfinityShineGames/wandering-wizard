// 검토 46: 하늘 · 열 · 소리 · 젖음 · 숨이 서로 만나는 데의 짝. 엔진은 읽기만 한다. node scenes/56/pairs.mjs [이름의 한 토막]
import { world, man, rest, pose } from '../../engine/test/kit.js';
import { wild, ground, scene } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
const r = (v, n = 1e3) => Math.round(v * n) / n,
  only = process.argv[2] ?? '',
  B0 = { hunger: 20, thirst: 20, tired: 10, sleepy: 5, gut: 0 };
let bad = 0;
const pair = (name, f) => {
  if (!name.includes(only)) return;
  let ok = false, say;
  try { [ok, say] = f(); } catch (e) { say = '멈춤: ' + e.message.slice(0, 140); }
  if (!ok) bad++;
  console.log((ok ? '됨   ' : '떨어짐 ') + name + '\n       ' + say);
};
// 낮 열 시, 머무는 하늘. damp 물기의 바탕(도)
const mk = (first, { sky = {}, people = [man(9, [-7, 0, -7])], plans = {}, g, damp, kinds = {}, saved } = {}) => {
  const s = steady(sky);
  if (damp !== undefined) s.damp.mean = damp;
  return world(people, first, plans, { more: wild(null, { kinds, top: { sky: s, start: 86400 + 36000 } }), ground: g ?? ground(), saved });
};
const f = (w, k, n = 0) => w.T.all().filter((o) => o.kind === k)[n],
  heat = (w, k, v, n = 0) => w.own.things.do.turn(f(w, k, n).k, { heat: v - (f(w, k, n).s.heat ?? 0) }),
  put = (w, k, at) => ((o) => w.own.things.do.move(o.k, o.n, o.at, at))(f(w, k)),
  body = (w) => w.own.bodies.read.of(w.k(1)),
  me = (plan = [[rest(1e6)]], p = [0, 0, 0]) => ({ people: [man(1, p, { body: B0 })], plans: { 1: plan } });
const boil = (what) => {
  const w = scene([{ kind: '가지', n: 4, at: { p: [0, 0, 0] } }, { kind: '솥', at: { p: [0, 0.17, 0] } }, { kind: what, n: 0.3, at: { in: 1 } }], { sky: '맑음', light: [['가지', 0]] });
  let m = 0;
  for (; m < 90 && w.find(what); m++) try { w.run(60); } catch (e) { return `${m}분째에 세계가 섬(${e.message})`; }
  return w.find(what) ? '남음' : `${m}분째에 다 마름`;
};
pair('솥의 물이 다 마르면 솥만 남는다. 세계가 서지 않는다', () => ((a) => [!a.includes('섬'), '물 0.3kg: ' + a])(boil('물')));
const cools = (o) => { const w = mk([{ kind: '돌', at: { p: [0, o.g ? -0.5 : 0, 0] } }], o); w.run(5); heat(w, '돌', 90); w.run(1800); return r(f(w, '돌').s.heat ?? -99); };
pair('90도 돌은 센 바람에서 더 빨리 식는다', () => ((L) => [L[2] < L[0] - 1, `30분 뒤: 바람 0.1에 ${L[0]}도, 4.5에 ${L[1]}도, 15에 ${L[2]}도`])([0.1, 4.5, 15].map((wind) => cools({ sky: { wind } }))));
pair('90도 돌은 물속에서 더 빨리 식는다', () => ((a, b) => [b < a - 5, `30분 뒤: 땅 위 ${a}도, 깊이 40cm 물속 ${b}도`])(cools({}), cools({ g: ground(() => -50, () => 40) })));
const Q = Math.SQRT1_2,
  hut = { 담: { mat: '돌', parts: [{ block: [0, 1.2, 0], h: [1.5, 1.2, 0.15] }] }, 천장: { mat: '돌', parts: [{ block: [0, 0.1, 0], h: [1.8, 0.1, 1.8] }] } };
pair('불 땐 방의 돌은 방의 공기로 간다', () => {
  const w = mk([{ kind: '담', at: { p: [0, 0, 1.6] } }, { kind: '담', at: { p: [0, 0, -1.6] } }, { kind: '담', at: { p: [1.6, 0, 0], q: [0, Q, 0, Q] } }, { kind: '담', at: { p: [-1.6, 0, 0], q: [0, Q, 0, Q] } }, { kind: '천장', at: { p: [0, 2.4, 0] } }, { kind: '가지', n: 3, at: { p: [0.8, 0, 0.8] } }, { kind: '돌', at: { p: [-0.9, 0, -0.9] } }, { kind: '돌', at: { p: [5, 0, 5] } }], { kinds: hut, sky: { air: { day: 2, night: -6 } } });
  heat(w, '가지', 500);
  w.own.fire.do.light({ k: f(w, '가지').k, t: w.own.time.read.now() });
  heat(w, '돌', 40, 0), heat(w, '돌', 40, 1);
  w.run(2400);
  const t = w.own.time.read.now(), room = w.bench.from.room.at([-0.9, 0.2, -0.9], t), [a, b] = [0, 1].map((n) => f(w, '돌', n).s.heat ?? w.own.sky.read.air(t));
  return [a >= Math.min(40, room) - 1e-6, `40분 뒤: 방 공기 ${r(room)}도, 밖 ${r(w.own.sky.read.air(t))}도인데 방 안의 40도 돌 ${r(a)}도, 밖의 돌 ${r(b)}도`];
});
const cloth = (o) => { const w = mk([{ kind: '저고리', at: { p: [0, 0, 0] } }], o); w.run(5); w.own.things.do.turn(f(w, '저고리').k, { wet: 0.9 }); w.run(3600); const t = w.own.time.read.now(); return [r(f(w, '저고리').s.wet ?? 0, 1e5), r(w.own.sky.read.air(t)), r(w.own.sky.read.dew(t))]; };
pair('젖은 천은 축축한 공기에서 덜 마른다', () => ((a, b) => [b[0] > a[0] + 0.01, `한 시간 뒤 젖음 0.9에서: 이슬점 ${a[2]}도 ${a[0]}, 이슬점 ${b[2]}도(기온 ${b[1]}) ${b[0]}`])(cloth({ damp: -10 }), cloth({ damp: 25 })));
pair('젖은 천은 추운 날 덜 마른다', () => ((a, b) => [a[0] > b[0] + 0.01, `한 시간 뒤: 기온 ${a[1]}도 ${a[0]}, 기온 ${b[1]}도 ${b[0]}`])(cloth({ sky: { air: { day: 0, night: -10 } }, damp: -15 }), cloth({ sky: { air: { day: 38, night: 28 } }, damp: -15 })));
const sweats = (damp) => { const w = mk([], { sky: { air: { day: 36, night: 30 }, wind: 2 }, damp, ...me() }); w.run(10800); return [r(w.own.sky.read.dew(w.own.time.read.now())), r(body(w).g.thirst), r(body(w).g.tired)]; };
pair('땀은 축축한 공기에서 덜 식힌다', () => ((a, b) => [a[1] !== b[1] || a[2] !== b[2], `36도에 세 시간: 이슬점 ${a[0]}도면 목마름 ${a[1]} 고단 ${a[2]}, 이슬점 ${b[0]}도면 ${b[1]} · ${b[2]}`])(sweats(0), sweats(34)));
const holds = (dress, T) => { const w = mk([{ kind: '옷', at: { p: [5, 0, 5] } }, { kind: '돌', at: { p: [3, 0, 3] } }], { sky: { air: { day: 5, night: -5 } }, ...me() }), k = w.k(1); if (dress) put(w, '옷', { worn: k }); put(w, '돌', { hand: [k] }); heat(w, '돌', T); w.run(1200); return [r(body(w).g.cold), r(f(w, '돌').s.heat)]; };
pair('맨손에 쥔 더운 돌은 옷을 입었어도 몸을 데운다', () => { const [a, b, c, d] = [holds(0, 5), holds(0, 60), holds(1, 5), holds(1, 60)]; return [c[0] - d[0] > (a[0] - b[0]) / 3, `20분 뒤 추위: 맨몸은 5도 돌 ${a[0]}, 60도 돌 ${b[0]} · 옷 입은 이는 ${c[0]}, ${d[0]}. 60도 돌은 둘 다 ${b[1]} · ${d[1]}도로 식었다`]; });
const dips = (at) => { const w = mk([], { g: ground(() => -40, () => 36), ...me([[rest(at)], [pose('lie')], [rest(43)], [pose('stand')], [rest(1e6)]], [0, -0.4, 0]) }); let gasp = 0, sick = 0; for (let i = 0; i < 130; i++) { w.run(1); gasp = Math.max(gasp, body(w).gasp); sick = Math.max(sick, body(w).sick); } return [gasp, sick]; };
pair('45초 잠긴 것은 언제 잠겼든 같다', () => ((a, b) => [a[1] === b[1], `분의 2초에 잠기면 막힌 분 ${a[0]} 앓음 ${a[1]}, 25초에 잠기면 ${b[0]} · ${b[1]}`])(dips(2), dips(25)));
pair('밑의 땅이 꺼지면 닿은 넓이가 줄고, 저장해 이은 세계와 같다', () => {
  const w = mk([], me([[pose('lie')], [rest(1e6)]], [0.25, 0, 0.25])); w.run(120);
  const k = w.k(1), soil = (x) => r(x.bench.from.bonds.view(k).soil.S), a = soil(w), g = w.own.ground, p = w.T.at(k, w.own.time.read.now()).p, y0 = p[1];
  const box = w.T.boxes(k, w.own.time.read.now())[0], c = g.read.cellOf(box.c[0], box.c[2]);
  g.do.dig(c, -0.3); w.run(2);
  const b = soil(w), y1 = w.T.at(k, w.own.time.read.now()).p[1], s = mk([], { ...me([[rest(1e6)]], [0.25, 0, 0.25]), saved: w.save() });
  return [b < a && b === soil(s), `파기 앞 ${a}㎡, 한 칸을 30cm 판 뒤 ${b}㎡(몸의 높이 ${r(y0)} → ${r(y1)}), 저장해 이은 세계 ${soil(s)}㎡`];
});
console.log(bad ? `떨어진 짝 ${bad}` : '모두 됨');
