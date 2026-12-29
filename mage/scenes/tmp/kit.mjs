// 검토 35의 장면 도구. 물성과 사람의 특성을 바꿀 수 있는 마당 하나
import { laid } from '../../engine/test/lives.js';
import fs from 'node:fs';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
import { tale } from '../../engine/test/lives.js';
export { tale };
export const { known: K, truth: B } = load('brook');
export const RAW = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url)));
const pick = (L) => Object.fromEntries(L.map((k) => [k, structuredClone(K.kinds[k])]));
export const L = RAW.look;
export const name = (k) => { const [t, x, y] = k.split(' '), nm = L[+x] ? L[+x].like + (L[+x].lit ? '(불)' : '') : x; return { p: `${x} ${y} 있기`, w: '움직이기', n: `${nm} 곁 ${y}m`, e: `${nm} 먹기`, u: `${nm} 깔고 눕기`, o: `${nm} 덮고 눕기`, s: '볼일' }[t]; };
// o: mut 앎을 바꿈 · who 사람의 특성 · kinds(K) 물성을 바꿈 · truth · mats · x 물까지 · food 먹을 것 목록 · more 더 놓을 것 · sky · h 때 · H 몇 시간
export const yard = (o = {}) => {
  const lived = structuredClone(RAW); o.mut?.(lived);
  const x0 = o.x ?? 5, IN = (x, z) => x > x0 && x < x0 + 2 && z > -2.5 && z < 2.5, g = ground((x, z) => (IN(x, z) ? -60 : 0), (x, z) => (IN(x, z) ? 55 : 0));
  g.wet = g.water.map((v) => (v > 0 ? '개울물' : null)); g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙')); g.rain = '개울물';
  const n = o.n ?? 30, foods = o.food ?? ['익은 마', '마'], who = [].concat(o.who ?? {});
  const F = [...who.map((_, i) => ({ kind: '침대', at: { p: [-3, 0, 2 - 5 * i] } })), { kind: '양동이', at: { p: [0, 0, 3.5] } }, ...(who.length > 1 ? [{ kind: '양동이', at: { p: [0, 0, -4.5] } }] : []),
    ...foods.flatMap((f, j) => Array.from({ length: n }, (_, i) => ({ kind: f, at: { p: [-2 + (i % 10) * 0.35, 0, (Math.floor(i / 10) % 2 ? -5 : 5) + j * 0.5 + Math.floor(i / 20) * 0.25 ] } }))), ...(o.more ?? [])];
  const kinds = pick(['마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', '뒷거름', '오줌', ...(o.pick ?? [])]); o.kinds?.(kinds);
  const mats = structuredClone(B.mats); o.mats?.(mats);
  const w = home(who.map((q, i) => man(i + 1, q.p ?? [0, 0, 1 - 2.5 * i], { at: { bed: i }, ...q, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, ...q.nature }, body: { hunger: 20, thirst: 15, tired: 5, sleepy: 5, gut: 0, ...q.body } })), laid(F, o.top).F, { ground: g, sky: o.sky, ...(o.force ? { force: o.force } : {}), ...(o.saved ? { saved: o.saved } : {}), start: (o.h ?? 6) * 3600, more: { kinds, mats, truth: { ...B.kinds, ...o.truth }, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } }, known: { lived }, top: laid(F, o.top).top } });
  o.init?.(w);
  w.run((o.H ?? 16) * 3600);
  return w;
};
export const line = (w, k = 1) => { const D = w.did(k), c = {}; for (const x of D) { const s = (x.do === 'join' ? x.how : x.do) + (x.act.what?.like ? ':' + x.act.what.like : x.act.pose ? ':' + x.act.pose : ''); if (!/^go|^rest/.test(s)) c[s] = (c[s] ?? 0) + 1; } return c; };
export const g = (w, k = 1) => Object.fromEntries(Object.entries(w.mind(k).self.g).map(([a, b]) => [a, Math.round(b)]));
export const know = (w, k = 1) => Object.fromEntries(Object.entries(w.mind(k).know).map(([q, e]) => [name(q), e]));
