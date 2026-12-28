// 장면 도구: node scenes/41/s.mjs '<JSON>'  { H, start, beds, foods, raws, pail, brook:[x0,x1], body, n, salt, wall, foodAt, dig, more, vessel, order, nature }
import fs from 'node:fs';
import { home } from './home2.mjs';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
export const lived = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url)));
const { known: K, truth: B } = load('brook');
export const hh = (t) => `${Math.floor(t / 86400)}일 ${String(Math.floor((t % 86400) / 3600)).padStart(2, '0')}:${String(Math.floor((t % 3600) / 60)).padStart(2, '0')}`;
export const make = (o = {}) => {
  const V = o.vessel ?? '양동이',
    names = ['마', '구운 마', '개울물', '양동이', '침대', '나뭇가지', '돌', '억새', V, ...(o.kinds ?? [])],
    kinds = Object.fromEntries(names.map((k) => [k, { ...K.kinds[k], ...(o.patch?.[k] ?? {}) }]));
  const fa = o.foodAt ?? [2, 1],
    F = [{ kind: '침대', at: { p: [-2, 0, 0] } }];
  for (let i = 0; i < (o.foods ?? 3); i++) F.push({ kind: '구운 마', ...(o.own ? { own: o.own } : {}), at: { p: [fa[0] + 0.3 * i, 0, fa[1]] } });
  for (let i = 0; i < (o.raws ?? 5); i++) F.push({ kind: '마', at: { p: [fa[0] + 0.3 * i, 0, fa[1] + 0.4] } });
  if (o.pail !== null) F.push({ kind: V, at: { p: o.pail ?? [-1, 0, 1.5] } });
  for (const x of o.extra ?? []) F.push(x);
  if (o.order === 'rev') { const b = F.shift(); F.reverse(); F.unshift(b); }
  const [a, b] = o.brook ?? [5.5, 7.5],
    IN = (x, z) => o.brook !== null && x > a && x < b && z > (o.bz?.[0] ?? -2) && z < (o.bz?.[1] ?? 3),
    WALL = (x, z) => o.pit && Math.max(Math.abs(x), Math.abs(z)) > 3 && Math.max(Math.abs(x), Math.abs(z)) < 3.8;
  const g = ground((x, z) => (IN(x, z) ? -60 : WALL(x, z) ? 300 : 0), (x, z) => (IN(x, z) ? 55 : 0));
  g.wet = g.water.map((v) => (v > 0 ? '개울물' : null)); g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙')); g.rain = '개울물';
  const n = o.n ?? 1,
    P = Array.from({ length: n }, (_, i) => man(i + 1, i ? [-2 + i, 0, -2] : (o.at ?? [0, 0, 0]), { at: { bed: 0 }, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5, ...o.nature }, body: { hunger: 20, thirst: 15, tired: 5, sleepy: 5, gut: 0, ...o.body } }));
  return home(P, F, { ground: g, saved: o.saved, start: (o.start ?? 6) * 3600, salt: o.salt, sky: o.sky, more: { kinds, truth: B.kinds, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } }, known: { lived: o.lived ?? lived, ...o.known }, ...(o.top ? { top: o.top } : {}) } });
};
export const go = (o, quiet) => {
  const w = make(o), out = [], t0 = Date.now();
  let worst = { t: 0, h: 0 };
  const seen = {};
  try {
    for (let i = 0; i < (o.H ?? 24) * 60; i++) {
      w.run(60);
      for (let k = 1; k <= (o.n ?? 1); k++) {
        const m = w.mind(k), D = w.did(k), g = m.self.g;
        worst.t = Math.max(worst.t, g.thirst); worst.h = Math.max(worst.h, g.hunger);
        for (const d of D.slice(seen[k] ?? 0)) if (!(d.do === 'rest') || o.all) out.push(`${(o.n ?? 1) > 1 ? k + ' ' : ''}${hh(m.t)} ${d.do}${d.how ? ':' + d.how : ''} ${d.act.what?.like ?? (d.act.what?.hand !== undefined ? '손' : '')}${d.act.pose ?? ''}${d.n ? ' ' + d.n : ''} ${d.sec}초${d.no ? ' 안됨=' + JSON.stringify(d.no) : ''} | 목${Math.round(g.thirst)} 배${Math.round(g.hunger)} 지${Math.round(g.tired)} 졸${Math.round(g.sleepy)} @${m.self.p.map((v) => v.toFixed(1))} [${m.self.hands.map((h) => h.like + (h.in?.length ? '(' + h.in.map((c) => c.n) + ')' : ''))}] ${m.doing?.what ?? '-'}`);
        seen[k] = D.length;
      }
    }
  } catch (e) { out.push('!! 멈춤 ' + e.message.slice(0, 300) + '\n' + e.stack.split('\n').slice(1, 6).join('\n')); }
  const c = {};
  for (const l of out) { const q = l.replace(/^\d /, '').split(' '); const n = q[2] + ' ' + (q[3] ?? ''); c[n] = (c[n] ?? 0) + 1; }
  if (!quiet) { console.log(out.slice(0, o.show ?? 60).join('\n')); }
  console.log('=== ' + JSON.stringify(o).slice(0, 200)); console.log('가장 목마름', worst.t, '가장 배고픔', worst.h, '| 몸짓', out.length, JSON.stringify(c).slice(0, 700), (Date.now() - t0) / 1000 + '초', '안됨', out.filter((l) => l.includes('안됨')).length);
  for (let k = 1; k <= (o.n ?? 1); k++) console.log('fails', JSON.stringify(w.mind(k).fails).slice(0, 300), 'aims', w.mind(k).aims.length);
  return { w, out, worst };
};
if (process.argv[1]?.endsWith('/s.mjs')) for (const a of process.argv.slice(2)) go(JSON.parse(a));
