// 큰 법칙의 「경우」를 하나씩 놓아 보는 작은 세계. node scenes/laws/경우/<번호>.mjs [경우 …]
const E = process.env.ENG ?? new URL('../../../engine', import.meta.url).pathname;
export const { scene, ground, cell } = await import(E + '/test/kit4.js');
export const K1 = await import(E + '/test/kit.js');
export const { tub, man } = K1;
const { load } = await import(E + '/0-land/load.js');
const M = ['sky', 'river', 'hill', 'brook'].map(load), join = (f) => Object.assign({}, ...M.map(f));
// 네 땅의 물건과 재질을 다 가진 자료
export const K = { ...M[3].known, kinds: join((l) => l.known.kinds) }, B = { ...M[3].truth, kinds: join((l) => l.truth.kinds), mats: join((l) => l.truth.mats) };
export const r = (v, n = 4) => (typeof v === 'number' ? +v.toPrecision(n) : v);
export const say = (n, x) => console.log(n + ' ' + JSON.stringify(x, (k, v) => r(v)));
// 상자 하나 · 둥근 막대 하나
export const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x });
export const rod = (mat, len, rad, x = {}) => ({ mat, parts: [{ rod: [[0, rad, -len / 2], [0, rad, len / 2]], r: rad }], ...x });
export const body = { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 };
export const STILL = { air: { day: 20, night: 20 }, cover: 1, wind: 0.2 };
// first 를 놓는다. S 처음 상태(차례대로), T 기온, wind 바람(m/s), kinds { 이름: 겉 }, truth { 이름: 속 }, h 몇 시에 시작
export const live = (first, { S = [], T = 20, wind = 0.2, rain, cover = 1, damp, g, people = [], plans = {}, kinds = {}, truth = {}, mats = {}, h = 0, top = {}, joins, light, think, salt, more = {}, tight } = {}) =>
  scene(first, {
    ground: g, people, plans, light, think, salt,
    sky: { air: { day: T, night: T }, wind, cover, ...(rain ? { rain } : {}), ...(damp !== undefined ? { damp } : {}) },
    more: { ...more, kinds: { ...K.kinds, ...kinds }, truth: { ...B.kinds, ...truth }, mats: { ...B.mats, ...mats }, joins, ground: { ...(tight ? { soils: { 흙: { in: 0, hold: 0, film: 0 } }, damp: 0 } : {}), ...more.ground }, top: { start: h * 3600, first: first.map((o, i) => ({ s: S[i] ?? {}, ...(o.of ? { of: o.of } : {}) })), ...top } },
  });
export const now = (w) => w.own.time.read.now();
export const pos = (w, o) => w.T.at(o.k ?? o, now(w)).p.map((v) => r(v, 4));
export const all = (w, kind) => w.T.all().filter((o) => o.kind === kind);
export const heat = (w, o, air = 20) => (o && w.T.of(o.k) ? (w.T.of(o.k).s.heat ?? air) : '없어짐');
export const submit = (w, ops, by = 0) => w.bench.sub.submit(ops, by, '감사');
export const bod = (w, key) => w.own.bodies.read.of(w.k(key));
export const wounds = (w, key) => Object.fromEntries(Object.entries(bod(w, key).wounds ?? {}).map(([a, v]) => [a, typeof v === 'number' ? Math.round(v) : v]));
// 성분마다 kg. 품은 물과 겉의 물을 함께 센다
export const inside = (w, o) => ((q) => ({ kg: q.kg, ...Object.fromEntries(Object.entries(q.of).map(([n, v]) => [n, v * q.kg])) }))(w.T.mixed([w.T.of(o.k)], 1));
export const lost = (w, k) => w.own.ledger.read.lines().filter((l) => (l.ops ?? []).some((o) => (o[0] === 'things.lose' || o[0] === 'bodies.die') && o[1] === k)).map((l) => JSON.stringify(l).slice(0, 400));
export const go = async (S) => {
  for (const n of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(S)) {
    const t = Date.now();
    try { say(n, await S[n]()); } catch (e) { say(n, '못 돌림: ' + (e.stack ?? String(e)).slice(0, 500)); }
    console.error('  ', n, Date.now() - t, 'ms');
  }
};
