// 검토 78 · 반사의 앞 값. 지금 엔진이 살에 닿은 뜨거운 것, 언 것, 날에 어떻게 하는지 잰다. 엔진은 안 고친다
// node scenes/78/reflex.mjs [모르고|빠르기|의지|언|날|아이|잠|발]
import { man, rest, grip } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }),
  kinds = { 판돌: box('돌', [0.5, 0.05, 1]), 쇠공: box('쇠', [0.04, 0.04, 0.04]), 쇠알: box('쇠', [0.015, 0.015, 0.015]), 불씨: box('나무', [0.02, 0.02, 0.02]) },
  who = (p, ps, x = {}) => man(1, p, { ...x, body: { hunger: 20, thirst: 20, tired: 20, sleepy: 8, gut: 0, ...x.body }, at: { p, dir: [0, 1], pose: ps } }),
  B = (w) => w.own.bodies.read.of(w.k(1)),
  heat = (w, kind, T) => w.own.things.do.turn(w.find(kind).k, { heat: T - (w.find(kind).s.heat ?? 0) }),
  ache = (w) => Math.max(0, ...Object.values(B(w).sear ?? {}).map((x) => x.p)),
  r = (v, n = 2) => (v === undefined ? '없음' : Math.round(v * 10 ** n) / 10 ** n),
  hurts = (w) => Object.fromEntries(Object.entries(B(w).wounds).filter(([, v]) => v > 0.01).map(([k, v]) => [k, r(v)])),
  P0 = [-0.1, 0, 0.35];
// 쥐고 sec 초. 1초마다 온도 T(s)를 준다
const hold = (kind, T, x = {}) => {
  const w = scene([{ kind, at: { p: P0 } }], { sky: '맑음', people: [who([0, 0, 0], 'stand', x.who)], plans: { 1: [[rest(2), grip(P0, kind, 1, x.grip), rest(1e6)]] }, more: { kinds } });
  let got, off, p = 0, top = 0;
  heat(w, kind, T(0));
  for (let s = 1; s <= (x.sec ?? 60); s++) {
    w.run(1);
    const has = w.T.held(w.k(1)).length;
    if (has) got ??= s;
    top = Math.max(top, ache(w));
    if (off === undefined && !has && (got || top > 0)) { off = s; p = top; got ??= s; }
    if (has) heat(w, kind, T(s - got));
  }
  return { 놓친초: off === undefined ? (got ? '안 놓침' : '못 쥠') : off - got, 아픔: r(off === undefined ? top : p), 온도: r(T((off ?? x.sec ?? 60) - (got ?? 0)), 1), 다침: hurts(w) };
};
const say = (n, v) => console.log(n.padEnd(28), JSON.stringify(v));
const J = {
  모르고() { for (const T of [30, 50, 55, 59.5, 65, 90, 300]) say(`쇠공(4kg) ${T}도`, hold('쇠공', () => T)); for (const T of [55, 59.5, 65, 90]) say(`쇠알(0.2kg) ${T}도`, hold('쇠알', () => T)); },
  빠르기() { for (const v of [0.1, 0.5, 2, 10, 100]) say(`쇠공 30도에서 ${v}도/초`, hold('쇠공', (s) => Math.min(300, 30 + v * s), { sec: Math.max(200, Math.min(420, Math.ceil(40 / v) + 60)) })); },
  의지() { for (const [n, x] of [['의지 0', { nature: { 의지: 0 } }], ['의지 1', { nature: { 의지: 1 } }], ['고단함 0', { body: { tired: 0 } }], ['고단함 95', { body: { tired: 95 } }]]) for (const T of [56, 58, 62]) say(`${n} ${T}도`, hold('쇠공', () => T, { who: x })); },
  언() { for (const T of [-5, -20, -45]) say(`쇠공 ${T}도`, hold('쇠공', () => T)); },
  아이() { for (const [n, x] of [['어른', {}], ['열두 살', { age: 12, tall: 1.45, kg: 38, strong: 6 }], ['일곱 살', { age: 7, tall: 1.2, kg: 22, strong: 3 }]]) for (const T of [55, 58, 62]) say(`${n} ${T}도`, hold('쇠공', () => T, { who: x })); },
  날() { for (const n of [2, 10, 30, 60, 90]) { const w = scene([{ kind: '쇠공', at: { p: P0 } }], { sky: '맑음', people: [who([0, 0, 0], 'stand')], plans: { 1: [[rest(2), grip(P0, '쇠공'), rest(1e6)]] }, more: { kinds } }); w.run(10); const had = w.T.held(w.k(1)).length; w.bench.sub.submit([['bodies.hurt', w.k(1), 'arm', n]], 0); let off; for (let i = 1; i <= 20; i++) { w.run(1); if (off === undefined && !w.T.held(w.k(1)).length) off = i; } say(`쥔 팔이 ${n}만큼 베임`, { 앞에쥠: had, 놓친초: off ?? '안 놓침', 다침: hurts(w) }); } },
  잠() { for (const T of [60, 90, 300]) for (const s of [0, 1]) { const w = scene([{ kind: '불씨', at: { p: [0.6, 0, 0] } }], { sky: '맑음', people: [who([0, 0, 0], 'lie')], plans: { 1: [[rest(1e6)]] }, more: { kinds } }); w.run(1); if (s) w.own.bodies.do.sleep(w.k(1), 36001); const a = [...w.at(1)], o = w.find('불씨'); heat(w, '불씨', T); w.bench.sub.submit([['things.move', o.k, 1, o.at, { ...o.at, p: [0.12, 0, 0] }]], 0); let up, top = 0; for (let i = 1; i <= 120; i++) { w.run(1); heat(w, '불씨', T); top = Math.max(top, ache(w)); if (up === undefined && !B(w).asleep) up = i; } const b = w.at(1); say(`${s ? '자는' : '깬'} 몸 곁 불씨 ${T}도 2분`, { 깬초: s ? up ?? '안 깸' : '깨 있음', 옮긴m: r(Math.hypot(b[0] - a[0], b[2] - a[2]), 3), 아픔: r(top), 다침: hurts(w) }); } },
  발() { for (const T of [30, 60, 90, 200]) { const w = scene([{ kind: '판돌', at: { p: [0, 0, 0] } }], { sky: '맑음', people: [who([0, 0.1, 0], 'stand')], plans: { 1: [[rest(1e6)]] }, more: { kinds } }), a = [...w.at(1)]; heat(w, '판돌', T); let top = 0; for (let i = 0; i < 60; i++) { w.run(1); top = Math.max(top, ache(w)); } const b = w.at(1); say(`판돌 ${T}도에 60초 섬`, { 옮긴m: r(Math.hypot(b[0] - a[0], b[2] - a[2]), 3), 아픔: r(top), 다침: hurts(w) }); } },
};
const L = process.argv.slice(2);
for (const n of L.length ? L : Object.keys(J)) { console.log(`\n== ${n}`); try { J[n](); } catch (e) { console.log('멎음', e.message.slice(0, 200)); } }
