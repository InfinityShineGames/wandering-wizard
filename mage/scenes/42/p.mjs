// 앎을 뒤집은 짝. node scenes/42/p.mjs
import fs from 'node:fs';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const RAW = fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url));
const { known: K, truth: B } = load('brook');
const pick = (L) => Object.fromEntries(L.map((k) => [k, K.kinds[k]]));
export const day = (mut = () => {}, o = {}) => {
  const lived = JSON.parse(RAW); mut(lived);
  const x0 = o.x ?? 5.5, IN = (x, z) => x > x0 && x < x0 + 2 && z > -2 && z < 3, g = ground((x, z) => (IN(x, z) ? -60 : 0), (x, z) => (IN(x, z) ? 55 : 0));
  g.wet = g.water.map((v) => (v > 0 ? '개울물' : null)); g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙')); g.rain = '개울물';
  const fx = o.fx ?? 2, F = [{ kind: '침대', at: { p: [-2, 0, 0] } }, ...[0, 1, 2].map((i) => ({ kind: '구운 마', at: { p: [fx + i * 0.3, 0, 1] } })), ...[0, 1, 2, 3, 4].map((i) => ({ kind: '마', at: { p: [fx + i * 0.3, 0, 1.4] } })), { kind: '양동이', at: { p: [-1, 0, 1.5] } }, ...(o.more ?? [])];
  const kinds = { ...pick(['마', '구운 마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', ...(o.kinds ?? [])]), ...(o.own ?? {}) };
  const w = home([man(1, [0, 0, 0], { at: { bed: 0 }, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 20, thirst: 15, tired: 5, sleepy: 5, gut: 0, ...o.body } })], F, { ground: g, start: (o.h ?? 6) * 3600, more: { kinds, truth: { ...B.kinds, ...(o.truth ?? {}) }, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } }, known: { lived } } });
  w.run((o.H ?? 16) * 3600);
  return w;
};
export const eve = (mut = () => {}, o = {}) => {
  const lived = JSON.parse(RAW); mut(lived);
  const F = [{ kind: '나뭇가지', at: { p: [1.5, 0, -1.5] } }, ...[0, 1, 2, 3, 4, 5].map((i) => ({ kind: '나뭇가지', at: { p: [3, 0, -2 + i * 0.25] } })), { kind: '침대', at: { p: [-2, 0, 0] } }, { kind: '구운 마', at: { p: [2, 0, 1] } }, { kind: o.lid ?? '재', ...(o.lid ? {} : { n: 2 }), at: { p: [2.2, 0, -1.2] } }, ...(o.more ?? [])];
  const w = home([man(1, [0, 0, 0], { at: { bed: 7 }, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: o.cold ?? 45 } })], F, { ground: ground(), start: 20 * 3600, more: { kinds: pick(['마', '구운 마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙']), truth: B.kinds, known: { lived }, top: {} } });
  const twig = w.T.all().find((q) => q.kind === '나뭇가지').k;
  w.own.things.do.state?.(twig, { burnt: 0.8 }); w.own.fire.do.light({ k: twig, t: w.own.time.read.now() });
  w.run((o.H ?? 5) * 3600);
  return w;
};
export const tale = (w) => {
  const D = w.did(1), L = D.map((d) => (d.do === 'join' ? d.how : d.do) + (d.act.what?.like ? ':' + d.act.what.like : d.act.pose ? ':' + d.act.pose : '') + (d.no ? '!' : '')),
    n = {}; for (const s of L) if (!/^go|^rest/.test(s)) n[s] = (n[s] ?? 0) + 1;
  const g = w.mind(1).self.g;
  return { n, first: L.filter((s) => !/^go/.test(s)).slice(0, 7).join(' '), m: Math.round(D.reduce((s, d) => s + (d.moved ?? 0), 0)), g: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, Math.round(v)])), wounds: Object.keys(w.mind(1).self.wounds ?? {}).length, id: JSON.stringify(D.map((d) => [d.act, d.sec])) };
};
export const show = (name, w, base) => { const t = tale(w); console.log(`${name} | ${base ? (t.id === base.id ? '똑같음' : '달라짐') : '원본'} | ${JSON.stringify(t.n)} | 걸은 ${t.m}m | ${JSON.stringify(t.g)}`); return t; };
export const gulp = (l, b) => l.body.find((r) => r.b === b && r.do === 'gulp').l;
