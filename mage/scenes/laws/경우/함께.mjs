// 큰 법칙의 「경우」를 하나씩 작은 세계에 놓고 돌리는 장면들이 함께 쓰는 것. 엔진은 고치지 않는다
import { yard, K, B, RAW } from '../../45/kit.mjs';
import { compared } from '../../../engine/2-mind/think.js';
import { looked } from '../../../engine/2-mind/trust.js';
import { make as memory } from '../../../engine/2-mind/memory.js';
import { make as ways } from '../../../engine/2-mind/way.js';
import { make as tools } from '../../../engine/2-mind/tools.js';
import { make as nature } from '../../../engine/2-mind/nature.js';
import { make as recall } from '../../../engine/2-mind/recall.js';
import { make as trust } from '../../../engine/2-mind/trust.js';
import { make as ahead } from '../../../engine/2-mind/ahead.js';
import { make as price } from '../../../engine/2-mind/price.js';
import { forget } from '../../../engine/2-mind/once.js';
export { yard, K, B, RAW, compared, looked };
export const r = (v, n = 3) => (typeof v === 'number' ? (Number.isFinite(v) ? +v.toPrecision(n) : String(v)) : v);
export const show = (n, x) => console.log(n + ' ' + JSON.stringify(x, (k, v) => r(v)));
// 마음을 연다: 떠올림 R · 믿음 B · 앞날 F · 값 V 를 그 사람의 지금 기억 위에서 묻는다. 마음이 쓰는 그 함수들이다
export const open = (w, k = 1) => {
  const m = w.mind(k), S = compared.get(m);
  const C = S?.C ?? (w.C0 ??= common(w.known)), M = memory(C), W = ways(C, M), X = { ...tools(C, M, W), T: nature(C, M, W) }, R = recall(C, M, X), T = trust(C, M, X, R), F = ahead(C, X, R, T), V = price(C, X, R, T, F);
  forget(m);
  return { m, S, C, A: C.lore, X, R, B: T, F, V, know: m.know, seen: m.seen };
};
// 물건 하나를 삼키면 하나마다 무엇이 얼마나 달라질 줄 아나, 얼마나 닮았나
export const thinks = (o, like, look = {}, n = 1) => { const q = o.A.kin({ like, n, look }), k = 'e ' + o.A.same(q.i); return { sure: q.sure, base: o.A.looks[q.base].like + q.base, e: o.R.belief(o.m, k), late: o.R.belief(o.m, 'l ' + k), eats: o.R.eats(o.m, q.i), dim: o.B.dim(o.m, k, 'sick'), n: o.m.seen[k]?.n, key: k }; };
// 견준 것들을 한 줄로
export const list = (w, k = 1) => (compared.get(w.mind(k))?.L ?? []).map((c) => [c.what, c.key, r(c.win ?? 0)]);
export const doing = (w, k = 1) => ((d) => d && [d.what, d.key, d.acts?.map((a) => (a.act.how ?? a.act.do) + (a.act.what?.like ? ':' + a.act.what.like : a.act.pose ? ':' + a.act.pose : '')).join(' ')])(w.mind(k).doing);
export const go = async (S) => {
  for (const n of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(S)) {
    const t = Date.now();
    if (!S[n]) { console.log('그런 경우가 없다: ' + n + '. 있는 것: ' + Object.keys(S).join(' · ')); continue; }
    try { show(n, await S[n]()); } catch (e) { show(n, '못 돌림: ' + (e.stack ?? String(e)).slice(0, 700)); }
    console.error('   ', n, ((Date.now() - t) / 1000).toFixed(1) + '초');
  }
};
// 이름만 다른 같은 것: from 의 생김새와 속을 그대로 딴 이름에 옮긴다
export const twin = (from, to, x = {}, y = {}) => ({ kinds: (k) => { k[to] = { ...structuredClone(k[from] ?? K.kinds[from]), ...x }; }, truth: { [to]: { ...B.kinds[from], ...y } } });
import { man, land } from '../../../engine/test/kit.js';
import { ground, wild } from '../../../engine/test/kit4.js';
import { kinds as HOME } from '../../../engine/test/home.js';
import { build } from '../../../engine/3-run/build.js';
import { make as mindMake } from '../../../engine/2-mind/mind.js';
import { make as firstOf } from '../../../engine/3-run/first.js';
import { make as common } from '../../../engine/2-mind/common.js';
// engine/test/live.js 와 같은 일을 하되, 마음이 아는 땅(known)을 함께 돌려준다. force 의 차례를 먼저 하고 다 하면 제가 고른다
const home = (people, first, { force = {}, start, salt, saved, ground = {}, sky, more = {}, faces, places } = {}) => {
  const Q = wild(sky, more), L = land(first, ground, { ...Q, kinds: { ...Q.kinds, ...HOME, ...more.kinds }, known: { uses: K.uses, leaky: K.leaky, cinder: K.cinder, ...more.known } });
  if (faces) L.known.faces = faces; if (places) L.known.places = places; if (faces) L.truth.people = people;
  L.truth.start = start;
  const M = mindMake(L.known), F = firstOf({ ...L, mind: M }), key = new Map(people.map((q, i) => [q.face ?? i, q.key])), left = structuredClone(force), did = {}, log = {}, said = [];
  const minds = { born: F,
    receive: (m, v) => { const k = key.get(m.me); if (!v.floor) (did[k] ??= []).push(...v.did); (log[k] ??= []).push(v); if (log[k].length > 400) log[k].shift(); return M.receive(m, v); },
    judge: (m) => { const q = left[key.get(m.me)]; if (!q?.length) { const a = M.judge(m); if (a.say) said.push({ t: m.t, by: key.get(m.me), say: a.say }); return a; } if (m.doing && m.self.act && !m.why.done) return { keep: 1, why: '대본' }; m.why = {}; const s = q.shift(); m.doing = { what: '대본', key: {}, v: 0, acts: s.acts ?? s, t: m.t }; return { acts: m.doing.acts, ...(s.say ? { say: s.say } : {}), why: '대본' }; } };
  const w = build(L, { strict: true, people, minds, salt, ...(saved ? { saved } : {}) }), { own } = w.bench, T = own.things.read, k = (x) => own.bodies.read.all().find((b) => b.key === x).k;
  return { ...w, own, T, known: L.known, truth: L.truth, log, said, did: (x) => did[x] ?? [], k, at: (x) => T.at(k(x), own.time.read.now()).p, pose: (x) => T.pose(k(x)), mind: (x) => w.bench.minds.get(k(x)).save(), find: (kind, n = 0) => T.all().filter((o) => o.kind === kind)[n] };
};
import { laid } from '../../../engine/test/lives.js';
export { ground, man };
// 빈 땅에 사람 몇과 물건 몇. who [{ p, nature, body, clad, … }] · put [{ kind, at, n, s }] · pick 쓸 종류 · kinds(K) · truth · mats · mut(처음 기억) · force { 1: [[몸짓], …] } · sky · h 몇 시 · H 몇 시간 · pond 물웅덩이의 x · init(w)
export const place = (o = {}) => {
  const lived = structuredClone(RAW); o.mut?.(lived);
  const IN = (x, z) => o.pond !== undefined && x > o.pond && x < o.pond + 2 && z > -2.5 && z < 2.5, g = o.ground ?? ground((x, z) => (IN(x, z) ? -60 : 0), (x, z) => (IN(x, z) ? 55 : 0));
  g.wet = g.water.map((v) => (v > 0 ? '개울물' : null)); g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙')); g.rain = '개울물';
  const who = [].concat(o.who ?? {}), F = o.put ?? [],
    kinds = Object.fromEntries(['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', ...(o.pick ?? [])].map((k) => [k, structuredClone(K.kinds[k])])), mats = structuredClone(B.mats);
  o.kinds?.(kinds); o.mats?.(mats);
  const L = laid(F.map(({ s, ...q }) => q), { first: F.map((q) => (q.s ? { s: q.s } : {})) });
  const w = home(who.map((q, i) => man(q.key ?? i + 1, q.p ?? [0, 0, 1 - 2.5 * i], { at: {}, face: i, ...q, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, ...q.nature }, body: { hunger: 20, thirst: 15, tired: 5, sleepy: 5, gut: 0, ...q.body } })), L.F, { ground: g, sky: o.sky, force: o.force, salt: o.salt, start: (o.h ?? 10) * 3600, faces: o.faces, places: o.places, more: { kinds, mats, truth: { ...B.kinds, ...o.truth }, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } }, known: { lived, ...o.known }, top: { ...L.top, ...o.top } } });
  o.init?.(w);
  if (o.H !== 0) w.run(Math.round((o.H ?? (o.sky ? 0.02 : 0.005)) * 3600)); /* 정해 둔 하늘은 첫 60초 뒤에 온다 */
  return w;
};
export const G = (w, k = 1) => ((s) => ({ ...Object.fromEntries(Object.entries(s.g).map(([a, b]) => [a, Math.round(b)])), sick: Math.round(s.sick ?? 0) }))(w.mind(k).self);
