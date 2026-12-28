// 묵은 「고침」을 확인하는 장면들이 함께 쓰는 것. 엔진은 읽기만 한다
import { K, B, RAW } from '../tmp/kit.mjs';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { laid } from '../../engine/test/lives.js';
import { compared } from '../../engine/2-mind/think.js';
import { make as memory } from '../../engine/2-mind/memory.js';
import { make as ways } from '../../engine/2-mind/way.js';
import { make as tools } from '../../engine/2-mind/tools.js';
import { make as nature } from '../../engine/2-mind/nature.js';
import { make as recall } from '../../engine/2-mind/recall.js';
import { make as trust } from '../../engine/2-mind/trust.js';
import { make as ahead } from '../../engine/2-mind/ahead.js';
import { make as price } from '../../engine/2-mind/price.js';
import { forget } from '../../engine/2-mind/once.js';
import { make as common } from '../../engine/2-mind/common.js';
export { K, B, RAW, compared, forget };
export const r = (v, n = 2) => (Array.isArray(v) ? v.map((x) => r(x, n)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, r(x, n)])) : typeof v === 'number' ? Math.round(v * 10 ** n) / 10 ** n : v);
export const say = (...a) => console.log(' ', ...a);
const NAMES = ['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '디딤나무'];
/* 평평한 땅에 처음 기억을 가진 사람 하나. first 놓을 것 · who 사람 · force 먼저 시킬 차례 · mut 앎을 바꿈 · water 물가의 x · sky · h 때 · kinds 새 물건 · lit 불붙여 놓을 것 [무엇, 몇째] */
export const place = ({ first = [], who = {}, force, mut, water, sky, h = 9, lit = [], pick = [], top = {}, saved, truth, kinds = {} } = {}) => {
  const lived = structuredClone(RAW);
  mut?.(lived);
  const IN = (x, z) => water !== undefined && x > water && x < water + 2 && z > -2.5 && z < 2.5,
    g = ground((x, z) => (IN(x, z) ? -60 : 0), (x, z) => (IN(x, z) ? 55 : 0));
  g.wet = g.water.map((v) => (v > 0 ? '개울물' : null));
  g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙'));
  g.rain = '개울물';
  const F = laid(first, top),
    w = home([man(1, who.p ?? [0, 0, 0], { ...who, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, ...who.nature }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, ...who.body } })], F.F, { ground: g, sky, start: h * 3600, ...(saved ? { saved } : {}), ...(force ? { force: { 1: force } } : {}), more: { kinds: Object.fromEntries([...NAMES, ...pick].map((n) => [n, K.kinds[n]]).concat(Object.entries(kinds))), mats: structuredClone(B.mats), truth: { ...B.kinds, ...truth }, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } }, known: { lived }, top: F.top } });
  const t = w.own.time.read.now();
  if (!saved) for (const [kind, n] of lit) {
    const o = w.T.all().filter((q) => q.kind === kind)[n];
    w.own.things.do.turn(o.k, { heat: Math.max(0, 500 - (o.s.heat ?? 0)) });
    w.own.fire.do.light({ k: o.k, t });
  }
  return w;
};
export const body = (w) => w.own.bodies.read.of(w.k(1));
export const hurt = (w) => r(Object.values(body(w).wounds).reduce((s, v) => s + v, 0), 1);
export const now = (w) => w.own.time.read.now();
/* 한 일을 이어 적는다 */ export const acts = (w, n = 12, from = 0) => {
  const L = [];
  for (const d of w.did(1).filter((d) => d.t === undefined || d.t >= from)) {
    const s = (d.do === 'join' || d.do === 'part' ? d.how ?? d.do : d.do) + (d.act.what?.like ? ':' + d.act.what.like : d.act.pose ? ':' + d.act.pose : d.act.to?.worn ? ':입기' : '') + (d.no ? '!' : '');
    if (/^(go|rest)/.test(s)) continue;
    L.at(-1)?.[0] === s ? L.at(-1)[1]++ : L.push([s, 1]);
  }
  return L.slice(0, n).map(([s, c]) => s + (c > 1 ? '×' + c : '')).join(' ') + (L.length > n ? ' …' + L.length : '');
};
/* 그 사람의 마음을 들여다볼 셈들 */ export const mind = (w) => {
  const m = w.bench.minds.get(w.k(1)).save(),
    /* 아직 한 번도 안 고른 사람이면 새로 세운다 */ C = compared.get(m)?.C ?? common(w.land.known),
    M = memory(C),
    W = ways(C, M),
    X = { ...tools(C, M, W), T: nature(C, M, W) },
    R = recall(C, M, X),
    T = trust(C, M, X, R),
    F = ahead(C, X, R, T),
    V = price(C, X, R, T, F);
  return { m, C, X, R, B: T, F, V, A: C.lore };
};
/* 이름을 대면 그것만, 안 대면 모두. 90초를 넘기면 남은 것은 못 돌린 것으로 적는다 */ export const play = async (P) => {
  const only = process.argv.slice(2),
    T0 = Date.now();
  for (const [n, [what, f]] of Object.entries(P)) {
    if (only.length && !only.includes(n)) continue;
    if (Date.now() - T0 > 90000) {
      console.log(`# ${n} 못 돌림(때가 다 됨)`);
      continue;
    }
    console.log(`# ${n}\n  ${what}`);
    try {
      await f();
    } catch (e) {
      console.log('  못 돌림:', e.stack.split('\n').slice(0, 4).join(' | '));
    }
  }
  console.log('돈 때', Math.round((Date.now() - T0) / 1000) + '초');
};
