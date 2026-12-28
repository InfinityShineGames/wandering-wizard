// 검토 49(59번): 손의 힘 · 물이 미는 힘 · 빻기와 이기기 · 땅심 · 드러난 물 · 숨이 서로 만나는 데의 짝. 엔진은 읽기만 한다. node scenes/59/pairs.mjs [이름의 한 토막 …]
import { world, man, rest, pose, go, grip, lay, carry, touch, tub } from '../../engine/test/kit.js';
import { scene, ground, wild } from '../../engine/test/kit4.js';
import { yard, one, live } from '../../engine/test/yard.js';
import { steady } from '../../engine/test/skies.js';
const r = (v, n = 1e3) => (typeof v === 'number' ? Math.round(v * n) / n : v),
  only = process.argv.slice(2),
  B0 = { hunger: 10, thirst: 10, tired: 10, sleepy: 10, gut: 0 };
let bad = 0;
const pair = (name, f) => {
  if (only.length && !only.some((o) => name.includes(o))) return;
  const t0 = Date.now();
  let ok = false, say;
  try { [ok, say] = f(); } catch (e) { say = '멈춤: ' + (e.stack ?? e.message).slice(0, 420); }
  if (!ok) bad++;
  console.log((ok ? '됨     ' : '떨어짐 ') + name + ` (${r((Date.now() - t0) / 1000, 10)}초)\n       ` + say);
};
const safe = (f) => { try { return f(); } catch (e) { return '멈춤(' + e.message.slice(0, 170) + ')'; } };
const FINE = { fine: 126700 };
const Y = (first, o = {}, x = {}) => live(yard('hill', { first, ...o }), { plans: o.plans ?? {}, ...x });
const give = (w, kind, work, i = 0) => w.bench.sub.submit([['things.turn', w.all(kind)[i].k, { work }]], 0);
const pool = (cm, acts, { tall = 1.7, body = {}, start = 36000, sick } = {}) => {
  const w = world([man(1, [0, -cm / 100, 0], { tall, kg: 63, body: { ...B0, ...body, ...(sick ? { sick } : {}) } })], [], { 1: [acts] }, { ground: ground(() => -cm, () => cm), more: { top: { start } } });
  return { w, b: () => w.own.bodies.read.of(w.k(1)), br: () => w.bench.sense.near(w.k(1)).self.g.breath };
};
// ── 숨 ──
pair('숨 앓음: 앓던 몸도 숨이 막히면 막힌 만큼 더 앓는다', () => {
  const run = (sick) => { const o = pool(60, [pose('lie'), rest(180), pose('stand'), rest(1e6)], { body: { tired: 99 }, sick }); const a = o.b().sick; o.w.run(200); return [r(a, 10), r(o.b().sick, 10), o.b().alive]; };
  const L = [0, 20, 40, 60].map(run);
  return [L.every((x) => x[1] - x[0] > 10), '3분 막힘. [앞의 앓음, 뒤의 앓음, 살았나] ' + JSON.stringify(L)];
});
pair('숨 두 번: 두 번 막히면 한 번보다 더 앓는다', () => {
  const run = (n) => { const o = pool(60, [...Array.from({ length: n }, () => [pose('lie'), rest(120), pose('stand'), rest(120)]).flat(), rest(1e6)], { body: { tired: 99 } }); o.w.run(n * 246); return r(o.b().sick, 10); };
  const L = [1, 2, 4].map(run);
  return [L[2] > 2 * L[0], '2분씩 한 번, 두 번, 네 번 막힌 뒤의 앓음 ' + L];
});
// 완만히 깊어지는 물. 안은 이가 들어가 눕는다. 아이의 키 0.6m. 누운 이의 손에 선 아이의 입은 바닥에서 0.82m라 물은 그보다 깊다. 80cm이던 때는 입이 물낯 위 2cm였다
const slope = (d) => ground((x) => (x > 0 ? -Math.min(d, 40 * x) : 0), (x) => (x > 0 ? Math.min(d, 40 * x) : 0));
const since = (w, key, more, most = 200) => { let t0 = -1; const wet = () => w.bench.from.float.under(w.k(key), w.own.time.read.now()); for (let i = 1; i < most; i++) { w.run(1); if (t0 < 0 && wet()) t0 = i; if (t0 >= 0 && i === t0 + more) break; } return [t0, r(w.bench.sense.near(w.k(key)).self.g.breath, 10)]; };
pair('안긴 아이의 숨: 물에 잠긴 때부터 막힌다. 분의 어디인지와 상관없다', () => {
  const run = (s) => since(world([man(1, [0, 0, 0], { body: { ...B0, tired: 99 }, strong: 20 }), man(2, [0, 0, 0.5], { tall: 0.6, kg: 6, age: 1, body: { ...B0, tired: 99 } })], [], { 1: [[{ act: { do: 'join', how: 'grip', what: { p: [0, 0, 0.5], face: 2 } } }, go([3, -0.84, 0]), pose('lie'), rest(1e6)]], 2: [[rest(1e6)]] }, { ground: slope(84), more: { top: { start: 36000 + s } } }), 2, 25);
  const L = [0, 15, 30, 45].map(run);
  /* 가벼운 몸은 1kg마다 더 태운다: 몸무게의 -1/4제곱 */ const must = (25 / 2.4) * Math.sqrt(Math.sqrt(63 / 6)); return [L.every((x) => Math.abs(x[1] - must) < 1.5), `[잠긴 초, 25초 뒤 모자란 만큼(${r(must, 10)}이라야)] ` + JSON.stringify(L)];
});
pair('기는 몸의 숨: 기어서 잠긴 때부터 막힌다', () => {
  const run = (s) => since(world([man(1, [-1, 0, 0], { body: { ...B0, tired: 99 } })], [], { 1: [[pose('crawl'), go([6.5, -0.6, 0]), rest(1e6)]] }, { ground: slope(60), more: { top: { start: 36000 + s } } }), 1, 14);
  const L = [0, 15, 30, 45].map(run);
  return [L.every((x) => Math.abs(x[1] - 14 / 2.4) < 1.5), '[잠긴 초, 14초 뒤 모자란 만큼(5.8이라야)] ' + JSON.stringify(L)];
});
// ── 빻기와 이기기 ──
const bowl = (n, w, s = FINE, x = {}) => [{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '메밀', n, at: { in: 0 }, s }, ...(w ? [{ kind: '샘물', n: w, at: { in: 0 }, ...x }] : [])];
pair('섞기 무게: 젖은 가루에 마른 낟알을 부으면 물은 그대로다', () => {
  const run = (a, b) => safe(() => { const w = Y([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '메밀', n: 1, at: { in: 0 }, s: a }, { kind: '메밀', n: 1, at: { p: [2, 0, 0] }, s: b }]), k0 = w.kg(), [x, y] = w.all('메밀'), out = x.at.p ? x : y, inn = x.at.p ? y : x; w.bench.sub.submit([['things.move', out.k, 1, out.at, inn.at]], 0); return [w.all('메밀').length, r(w.kg() - k0, 1e6)]; });
  const L = { '가루 젖음 + 통낟알': run({ fine: 126700, wet: 1 }, {}), '통낟알 젖음 + 통낟알': run({ wet: 1 }, {}), '가루 젖음 + 가루': run({ fine: 126700, wet: 1 }, FINE) };
  return [Object.values(L).every((v) => Array.isArray(v) && Math.abs(v[1]) < 1e-6), JSON.stringify(L)];
});
pair('섞기 무게 2: 물 먹은 반죽 부스러기에 덜 마른 가루를 부으면 물은 그대로다', () => {
  const run = (sa, sb, of) => safe(() => { const w = Y([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '메밀', n: 1, at: { in: 0 }, s: sa, ...(of ? { of } : {}) }, { kind: '메밀', n: 1, at: { p: [2, 0, 0] }, s: sb }]), k0 = w.kg(), [x, y] = w.all('메밀'), out = x.at.p ? x : y, inn = x.at.p ? y : x; w.bench.sub.submit([['things.move', out.k, 1, out.at, inn.at]], 0); return [w.all('메밀').length, r(w.kg() - k0, 1e6)]; });
  const OF = { 물: 0.45, 전분: 0.4, 단백질: 0.1, 섬유: 0.05 };
  const L = { '묽은 것 + 바싹 마른 것': run({ fine: 126700 }, { fine: 126700, sere: 0.8 }, OF), '묽은 것 + 썩은 것': run({ fine: 126700 }, { fine: 126700, rot: 0.6 }, OF), '같은 속끼리': run({ fine: 126700 }, { fine: 126700, sere: 0.8 }) };
  return [Object.values(L).every((v) => Array.isArray(v) && Math.abs(v[1]) < 1e-6), JSON.stringify(L)];
});
pair('뜨거운 물로 이기면 덩이가 더 뜨겁다', () => {
  const run = (h) => { const w = Y(bowl(1.2, 0.5, FINE, { s: { heat: h } })); w.run(1); const m = w.all('메밀')[0], T0 = m.s.heat ?? '둘레'; give(w, '메밀', { knead: 20000 }); w.run(1); const o = w.all('메밀')[0]; return [T0, !!o.shape, r(o.s.heat ?? -99, 10)]; };
  const [a, b] = [run(20), run(95)];
  return [b[2] > a[2] + 10, `[앞의 온도, 덩이인가, 뒤의 온도] 20도 물 ${JSON.stringify(a)} · 95도 물 ${JSON.stringify(b)}`];
});
pair('양: 열 배를 이겨도, 떼어 내면 덩이다', () => {
  const run = (n) => { const w = Y([{ kind: '메밀', n, at: { p: [0, 0, 0] }, s: { ...FINE, wet: 0 } }, { kind: '대야', at: { p: [2, 0, 0] } }]), o = w.all('메밀')[0]; const kg0 = w.kg();
    /* 물은 벌써 배었다 */ w.own.things.do.turn(o.k, { wet: 0.9 }); give(w, '메밀', { knead: 14000 * n }); w.run(1); const q = w.all('메밀')[0], sh = !!q.shape, part = Math.min(q.n, 1); if (!sh) { w.bench.sub.submit([['things.move', q.k, part, q.at, { p: [3, 0, 3] }]], 0); w.run(120); } return [n, sh, w.all('메밀').map((x) => [r(x.n), !!x.shape, r(x.s.knit ?? 0)])]; };
  const L = [0.05, 1, 5, 20, 60].map((n) => safe(() => run(n)));
  return [L.every((x) => x[1]), '[kg, 덩이인가, 뗀 뒤] ' + JSON.stringify(L)];
});
pair('썩고 탄 가루를 이겨도 무게가 맞다', () => {
  const run = (s) => safe(() => { const w = Y(bowl(1.2, 0.5, { ...FINE, ...s })), k = w.kg(); give(w, '메밀', { knead: 20000 }); w.run(1); return [!!w.all('메밀')[0].shape, r(w.kg() - k, 1e7)]; });
  const L = [run({}), run({ rot: 0.5 }), run({ burnt: 0.3 }), run({ sere: 0.9 }), run({ rot: 1, burnt: 0.2, sere: 0.4 })];
  return [L.every((x) => Array.isArray(x) && Math.abs(x[1]) < 1e-6), JSON.stringify(L)];
});
// ── 드러난 물 ──
pair('굶주리고 지친 몸은 덜 든다', () => {
  const run = (body, sick) => { const w = world([man(1, [0, 0, 0], { body: { ...B0, ...body, sick } })], [], { 1: [[rest(1e6)]] }); w.run(1); return r(w.bench.from.lift(w.k(1)), 10); };
  const L = { 성함: run({}), '허기 95': run({ hunger: 95 }), '고단함 95': run({ tired: 95 }), '앓음 60': run({}, 60) };
  return [L['허기 95'] < L.성함 && L['고단함 95'] < L.성함, '두 손으로 드는 무게(kg) ' + JSON.stringify(L)];
});
pair('뜨거운 물과 천: 물이 다 마르는 때에 천이 먹어도 세계는 이어진다', () => {
  const run = (n, h, cloth) => safe(() => { const w = Y([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '샘물', n, at: { in: 0 }, s: { heat: h } }, ...(cloth ? [{ kind: '옷', at: { in: 0 } }] : [])], { start: 36000 }), k = w.kg(); w.run(1); for (let i = 0; i < 20; i++) { const q = w.all('샘물')[0]; if (q) w.own.things.do.turn(q.k, { heat: h - (q.s.heat ?? 0) }); w.run(60); } return [r(w.many('샘물')), r(w.kg() - k, 1e6)]; });
  const L = { '0.06kg 95도 옷': run(0.06, 95, 1), '0.06kg 95도 홀로': run(0.06, 95, 0), '0.3kg 95도 옷': run(0.3, 95, 1), '0.06kg 20도 옷': run(0.06, 20, 1) };
  return [Object.values(L).every(Array.isArray), '20분 뒤 [남은 물, 무게 어긋남] ' + JSON.stringify(L)];
});
pair('넓은 그릇의 뜨거운 물과 천: 열 분에 다 마를 물을 천이 함께 먹어도 세계는 이어진다', () => {
  const run = (n, h, cloth, sky = {}) => safe(() => { const w = scene([{ kind: '넓은판', at: { p: [0, 0, 0] } }, { kind: '물', n, at: { in: 0 } }, ...(cloth ? [{ kind: '옷', at: { in: 0 } }] : [])], { sky, more: { kinds: { 넓은판: { mat: '나무', holds: 20, opens: 1, parts: tub([0.6, 0.08, 0.6], 0.01) } } } }); w.run(540); const hot = () => { const q = w.find('물'); if (q && h) w.own.things.do.turn(q.k, { heat: h - (q.s.heat ?? 0) }); }; hot(); w.run(60); return [r(w.find('물')?.n ?? 0), r(w.find('옷')?.s.wet ?? 0), r(w.even(), 1e6)]; });
  const L = { '0.3kg 95도 천': run(0.3, 95, 1), '0.3kg 95도 홀로': run(0.3, 95, 0), '0.3kg 20도 천': run(0.3, 20, 1), '1kg 95도 천': run(1, 95, 1), '0.3kg 안 데운 물 천, 더운 날 34도': run(0.3, 0, 1, { air: { day: 34, night: 24 }, damp: 10 }) };
  return [Object.values(L).every(Array.isArray), '열 분 뒤 [남은 물, 천의 젖음, 무게 어긋남] ' + JSON.stringify(L)];
});
pair('진짜 그릇: 뜨거운 물을 낟알이나 천이 먹는 동안에도 세계는 이어진다', () => {
  const run = (pot, what, n, h, kg = 1) => safe(() => { const w = live(yard('hill', { start: 36000 + 60, first: [{ kind: pot, at: { p: [0, 0, 0] } }, { kind: '샘물', n, at: { in: 0 }, s: { heat: h } }, { kind: what, n: kg, at: { in: 0 } }] }), { plans: {} }); w.own.things.do.turn(w.all(pot)[0].k, { heat: h }); w.run(2400); return [r(w.many('샘물')), r(w.all(what)[0].s.wet ?? 0)]; }).toString().replace(/ \[.*/, ')');
  const L = {}; for (const [pot, what, n, h, kg] of [['솥', '메밀', 0.3, 95, 1], ['솥', '메밀', 0.3, 20, 1], ['대야', '옷', 0.3, 95, 1], ['대야', '옷', 0.3, 70, 1], ['대야', '옷', 0.3, 50, 1], ['대야', '옷', 0.3, 20, 1], ['대야', '메밀', 0.3, 80, 1]]) L[`${pot} ${what} ${n}kg ${h}도`] = run(pot, what, n, h, kg);
  return [!Object.values(L).some((v) => v.includes('멈춤')), '40분 뒤 [남은 물, 젖음] ' + JSON.stringify(L)];
});
pair('빨래통: 뜨거운 물에 담근 옷이 물을 다 먹어도 세계는 이어진다', () => {
  const run = (h) => safe(() => { const w = live(yard('sky', { start: 43260, air: { day: 22, night: 12 }, damp: 8, first: [{ kind: '빨래통', at: { p: [0, 0, 0] } }, { kind: '물', n: 0.6, at: { in: 0 }, ...(h ? { s: { heat: h } } : {}) }, { kind: '옷', n: 2, at: { in: 0 } }] }), { plans: {} }); if (h) w.own.things.do.turn(w.all('빨래통')[0].k, { heat: h }); w.run(3600); return [r(w.many('물')), r(w.all('옷')[0].s.wet)]; });
  const L = { '안 데운 물': run(0), '60도': run(60), '90도': run(90) };
  return [Object.values(L).every(Array.isArray), '한 시간 뒤 [남은 물, 옷의 젖음] ' + JSON.stringify(L)];
});
pair('대야의 물은 바람이 세고 볕이 들수록 빨리 준다', () => {
  const run = (sky, start = 36000) => { const w = scene([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '물', n: 2, at: { in: 0 } }], { sky, more: { kinds: { 대야: { mat: '나무', holds: 20, opens: 1, parts: tub([0.4, 0.08, 0.4], 0.01) } } } }); w.run(4 * 3600); return r(2 - (w.find('물')?.n ?? 0), 1e4); };
  const L = { '바람 0.5': run({ wind: 0.5 }), '바람 12': run({ wind: 12 }), '흐림 바람 4.5': run({ cover: 1, wind: 4.5 }), '맑음 바람 4.5': run({ wind: 4.5 }) };
  return [L['바람 12'] > 1.3 * L['바람 0.5'] && L['맑음 바람 4.5'] > 1.1 * L['흐림 바람 4.5'], '네 시간에 준 물(kg) ' + JSON.stringify(L)];
});
pair('지붕 밑의 웅덩이는 한데보다 더디 마른다', () => {
  const run = (roof) => { const w = scene(roof ? [{ kind: '판', at: { p: [0, 1.5, 0] } }, ...[-1.4, 1.4].flatMap((x) => [-1.4, 1.4].map((z) => ({ kind: '말뚝', at: { p: [x, 0, z] } })))] : [], { sky: { wind: 3 }, ground: ground((x, z) => (Math.abs(x) < 0.5 && Math.abs(z) < 0.5 ? -10 : 0), (x, z) => (Math.abs(x) < 0.5 && Math.abs(z) < 0.5 ? 5 : 0)), more: { kinds: { 말뚝: { mat: '나무', parts: [{ block: [0, 0.75, 0], h: [0.05, 0.75, 0.05] }] } }, ground: { soils: { 흙: { in: 0, hold: 24, film: 0.6 } }, damp: 0.9 } } }); const a = w.own.ground.read.water(0.1, 0.1); w.run(4 * 3600); return r((a - w.own.ground.read.water(0.1, 0.1)) * 1000, 1e4); };
  const [a, b] = [run(0), run(1)];
  return [b < 0.8 * a, `네 시간에 준 깊이(mm) 한데 ${a} · 지붕 밑 ${b}`];
});
// ── 손 ──
const held = (kind, { wind = 0, strong = 12, n = 1, kinds = {}, sec = 200, tired = 10 } = {}) => {
  const w = scene([{ kind, n, at: { p: [0.4, 0, 0] } }], { people: [man(1, [0, 0, 0], { strong, body: { ...B0, tired } })], plans: { 1: [[grip([0.4, 0, 0], kind, n), rest(1e6)]] }, sky: { wind }, more: { kinds } });
  w.run(20); const had = !!w.find(kind).at.hand; w.run(sec); return [had, !!w.find(kind)?.at.hand];
};
const box = (kg, s = 0.15) => ({ 짐: { mat: '돌', parts: [{ block: [0, s, 0], h: [s, s, s] }], fill: kg / (8 * s * s * s * 2600) } });
pair('들 수 있는 끝의 짐: 실바람이 짐을 채 가지 않는다', () => {
  const L = {}; for (const kg of [20, 34, 37, 39]) for (const v of [0, 0.3]) L[`${kg}kg 바람 ${v}`] = held('짐', { wind: v, kinds: box(kg), sec: 70 }).map(Number).join('→');
  return [[34, 37, 39].every((kg) => L[`${kg}kg 바람 0`] === L[`${kg}kg 바람 0.3`]), '쥐었나→한 분 뒤 ' + JSON.stringify(L)];
});
// ── 사람이 붓는다 ──
pair('사람이 젖은 가루를 덜 빻은 낟알 위에 부어도 세계는 이어진다', () => {
  const run = (A, B) => safe(() => { const w = Y([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '메밀', n: 1, at: { in: 0 }, s: A }, { kind: '메밀', n: 0.5, at: { p: [0.5, 0, 0.6] }, s: B }], { people: [one(1, [0, 0, 0.6], { dir: [0, -1] })], plans: { 1: [[grip([0.5, 0, 0.6], '메밀', 0.5), { act: { do: 'join', how: 'lay', what: { hand: 0 }, to: { in: { p: [0, 0, 0], like: '대야' } } } }, rest(1e6)]] } }), k0 = w.kg(); w.run(30); return [w.all('메밀').map((o) => [r(o.n), Object.keys(o.at)[0], r(o.s.wet ?? 0)]), r(w.kg() - k0, 1e6)]; });
  const L = { '마른 것끼리': run({}, FINE), '똑같이 빻은 것': run({ ...FINE, wet: 0.3 }, { ...FINE, wet: 0.3 }), '빻은 만큼이 다르고 똑같이 젖음 0.3': run({ fine: 60000, wet: 0.3 }, { fine: 126700, wet: 0.3 }), '통낟알에 젖은 가루': run({}, { ...FINE, wet: 0.5 }) };
  return [Object.values(L).every(Array.isArray), JSON.stringify(L)];
});
// ── 열 ──
pair('뜨거운 물은 김으로 나간 만큼 식는다', () => {
  const run = (o) => { const w = Y([{ kind: '대야', at: { p: [0, 0, 0] } }, { kind: '샘물', n: 2, at: { in: 0 }, s: { heat: 90 } }], { start: 36000 + 60, air: { day: 22, night: 22 }, ...o }); w.own.things.do.turn(w.all('대야')[0].k, { heat: 90 }); w.run(1800); const q = w.all('샘물')[0], b = w.all('대야')[0]; return [r(2 - q.n), r(b.s.heat ?? 22, 10), r(q.s.heat ?? 22, 10)]; };
  const L = { '이슬점 5': run({ damp: 5 }), '이슬점 21.9': run({ damp: 21.9 }) }, d = L['이슬점 5'][0];
  return [L['이슬점 5'][1] < L['이슬점 21.9'][1] - 1, `[30분에 준 물 kg, 대야의 온도, 물의 온도] ${JSON.stringify(L)} · 준 물이 가져가야 할 열이면 ${r((d * 2.4e6) / (2 * 4190), 10)}도`];
});
// ── 양 ──
pair('흐르는 물이 끄는 것은 한 자리에 쌓인 수와 상관없다', () => {
  const G = () => ground((x) => (x > 1 && x < 5 ? -150 : 0), (x) => (x > 1 && x < 5 ? 130 : 0), { rain: '물', waters: [{ kind: '물', top: -20, flows: [0, 0, 1], runs: Array.from({ length: 32 }, (_, j) => [j * 32 + 18, 8]) }] });
  const run = (n, slope) => { const w = scene([{ kind: '젖은토막', n, at: { p: [3, -1.5, -4] } }], { ground: G(), sky: { wind: 0 }, more: { kinds: { 젖은토막: { mat: '나무', parts: [{ block: [0, 0.1, 0], h: [0.1, 0.1, 0.1] }], fill: 1.9 } }, ground: { stream: { q: 3, slope, rough: 0.04, plain: 0.07, m2: 1e6, keep: 5, lag: 0.02, bears: { deep: 1.15, fast: 0.8, both: 0.8 } } } } }); const v = w.own.ground.read.run(3, 0); w.run(120); const o = w.find('젖은토막'); return [r(v[1]), o ? r(w.T.at(o.k, w.own.time.read.now()).p[2] + 4) : '땅 끝까지 떠남']; };
  const L = {}, S = [0.0004, 0.001, 0.003]; for (const s of S) for (const n of [1, 3, 10]) L[`물매 ${s} · ${n}개`] = run(n, s);
  return [S.every((s) => (L[`물매 ${s} · 1개`][1] === 0) === (L[`물매 ${s} · 10개`][1] === 0)), '[물의 빠르기, 2분에 간 거리] ' + JSON.stringify(L)];
});
// ── 깔린 포기 ──
const weigh = (kind, land, kg, h, from, sec) => { const v = live(yard(land, { start: from, first: [{ kind: '짐', at: { p: [0, 0, 0] } }], kinds: { 짐: [{ mat: '돌', parts: [{ block: [0, 0.1, 0], h: [h, 0.1, h] }], fill: kg / (0.8 * h * h * 2600) }, {}] }, plants: [{ kind, p: [0, 0, 0], t: {} }] }), { plans: {} }); v.run(sec); const o = v.all('짐')[0]; v.own.things.do.move(o.k, 1, o.at, { p: [5, 0, 5] }); v.run(39690 - from - sec); return r(v.own.growth.read.all()[0].live, 1e4); };
pair('깔린 포기: 무거울수록 더 꺾인다', () => {
  const L = {}; for (const [kind, land] of [['밀 포기', 'sky'], ['나물 포기', 'river']]) L[kind] = [1, 60, 600, 6000].map((kg) => weigh(kind, land, kg, 0.2, 39540, 100));
  return [Object.values(L).every((x) => x[2] < x[0] - 0.05), '40cm 네모 돌 1 · 60 · 600 · 6000kg 밑에서 살아 있는 몫 ' + JSON.stringify(L)];
});
pair('덮인 포기: 언제 덮였는지와 상관없이 덮인 만큼 상한다', () => {
  const a = weigh('밀 포기', 'sky', 20, 1, 36060, 3400), b = weigh('밀 포기', 'sky', 20, 1, 39590, 15);
  return [a < b + 1e-4, `살아 있는 몫: 10시 1분부터 57분 덮임 ${a} · 11시를 낀 15초 덮임 ${b}`];
});
// ── 저장과 번호: 이번에 바뀐 것이 한데 있는 마당 ──
const many = (salt, saved) => {
  const water = []; for (let x = 4.25; x < 7; x += 0.5) for (let z = -2.25; z < 2; z += 0.5) water.push([x, z, 80]);
  const L = yard('sky', { water, start: 86400 + 30000, first: [
    { kind: '대야', at: { p: [0, 0, 0] } }, { kind: '밀', n: 2, at: { in: 0 }, s: FINE }, { kind: '물', n: 0.9, at: { in: 0 } },
    { kind: '맷돌', at: { p: [-3, 0, 0] } }, { kind: '통나무', at: { p: [5, -0.1, 0] } }, { kind: '채소', n: 3, at: { p: [0, 0, 3] }, s: { rot: 0.7 } }, { kind: '거름', n: 0.5, at: { p: [1.5, 0, 3] } },
    { kind: '옷', at: { p: [2, 0, 3] }, s: { wet: 1 } }, { kind: '양동이', at: { p: [-1, 0, 3] } }, { kind: '물', n: 1, at: { in: 8 } }, { kind: '장대', at: { p: [-5, 0, 3] } }, { kind: '방패', at: { p: [-2, 0, -3] } }, { kind: '밀', n: 1, at: { p: [-3, 1.2, 0] } },
  ], plants: [{ kind: '밀 포기', p: [3, 0, 5], t: {} }], people: [
    one(1, [0, 0, 0.6], { dir: [0, -1] }), one(2, [-3, 0, 0.8], { dir: [0, -1] }), one(3, [5.5, -0.8, 1.25], { body: { tired: 99 } }),
    one(4, [-2, 0, -2.4], { dir: [0, -1], clad: [{ kind: '옷', s: { wet: 0.5 } }, { kind: '옷' }, { kind: '제의' }] }),
  ] });
  L.truth.sky = { ...SKY, press: -14 };
  return live(L, { salt, saved, plans: {
    1: [[{ act: { do: 'force', with: null, on: { p: [0, 0, 0], like: '밀' }, dir: [0, -1, 0], size: 1 }, for: 3000 }, rest(1e6)]],
    2: [[{ act: { do: 'force', with: null, on: { p: [-3, 0, 0], like: '맷돌', at: [0, 0.9, 0.5] }, dir: [1, 0, 0], size: 1 }, for: 5000 }, rest(1e6)]],
    3: [[pose('lie'), rest(100), pose('stand'), rest(40), pose('lie'), rest(70), pose('stand'), rest(1e6)]],
    4: [[grip([-2, 0, -3], '방패'), rest(1e6)]],
  } });
};
const SKY = await import('../../engine/0-land/load.js').then((m) => m.load('river').truth.sky);
const END = 5400;
pair('저장했다 이어도 같다', () => {
  const a = many(0), S = [], cuts = [7, 73, 155, 615, 1803, 3777]; const k0 = a.kg(); let was = 0;
  for (const c of cuts) { a.run(c - was); was = c; S.push([c, a.save()]); }
  a.run(END - was);
  const raw = (w) => Object.fromEntries(Object.entries(w.save().own).map(([k, v]) => [k, JSON.stringify(v)])), Z = raw(a), O = [];
  for (const [c, s] of S) { const b = many(0, s); b.run(END - c); const Q = raw(b), D = Object.keys(Z).filter((k) => Z[k] !== Q[k]); O.push(`${c}초 ${D.length ? '다름 ' + D : '같음'}`); if (D.length) { const x = Z[D[0]], y = Q[D[0]]; let i = 0; while (x[i] === y[i]) i++; O.push(x.slice(Math.max(0, i - 120), i + 60) + ' <> ' + y.slice(Math.max(0, i - 20), i + 60)); } }
  const f = a.all('밀').map((o) => [r(o.n), !!o.shape, r(a.T.grain(o.k) * 1000), r(o.s.knit ?? 0)]);
  return [!O.some((x) => x.includes('다름')) && Math.abs(a.kg() - k0) < 1e-6, O.join(' · ') + ` · 무게 ${r(a.kg() - k0, 1e9)} · 밀 ${JSON.stringify(f)} · 통나무 ${a.T.at(a.all('통나무')[0].k, a.own.time.read.now()).p.map((v) => r(v))} · 방패 ${JSON.stringify(a.all('방패')[0].at).slice(0, 60)} · 땅심 ${r(a.own.ground.read.fed(1, 3, 2), 1e6)}`];
});
pair('사람과 물건의 번호를 바꿔도 같다', () => {
  const bare = (w) => { const t = w.own.time.read.now(); return w.T.all().map((o) => JSON.stringify([o.kind, r(o.n, 1e5), w.T.at(o.k, t).p.map((v) => r(v, 1e5)), Object.keys(o.s).sort().map((k) => [k, typeof o.s[k] === 'number' ? r(o.s[k], 1e5) : o.s[k]])])).concat(w.own.bodies.read.all().map((b) => JSON.stringify([b.key, Object.entries(b.g).map(([k, v]) => [k, r(v, 1e4)]), r(b.sick), b.gasp.v]))).sort(); };
  const Z = ((w) => (w.run(END), bare(w)))(many(0)), O = [7, 8].map((salt) => { const w = many(salt); w.run(END); const Q = bare(w), D = Z.filter((x) => !Q.includes(x)); return [salt, D.length, D.slice(0, 2), Q.filter((x) => !Z.includes(x)).slice(0, 2)]; });
  return [O.every((x) => !x[1]), JSON.stringify(O).slice(0, 900)];
});
console.log(bad ? `떨어진 것 ${bad}` : '다 됨');
