// 흩뜨린 하루. 씨로 먹을 것 · 물 · 잠자리 · 그릇의 자리를 바꾼다
import fs from 'node:fs';
const BASE = process.env.ENG ?? new URL('../../engine', import.meta.url).pathname;
const { home } = await import(BASE + '/test/home.js');
const { man } = await import(BASE + '/test/kit.js');
const { ground } = await import(BASE + '/test/kit4.js');
const { load } = await import(BASE + '/0-land/load.js');
export const L = await import(BASE + '/test/lives.js');
const RAW = fs.readFileSync(BASE + '/test/lived.json');
const { known: K, truth: B } = load('brook');
const pick = (L) => Object.fromEntries(L.map((k) => [k, K.kinds[k]]));
export const rng = (s) => () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
export const spots = (seed, R = 6.5) => {
  const r = rng(seed * 7919 + 13); for (let i = 0; i < 5; i++) r();
  const side = r() < 0.5 ? 1 : -1, x0 = side * (3 + r() * 2.5), z0 = (r() - 0.5) * 9;
  const wet = (p, m = 1.2) => p[0] > Math.min(x0, x0 + 2 * side) - m && p[0] < Math.max(x0, x0 + 2 * side) + m && p[1] > z0 - 2.5 - m && p[1] < z0 + 2.5 + m;
  const at = () => { for (;;) { const p = [(r() * 2 - 1) * R, (r() * 2 - 1) * R]; if (!wet(p) && Math.hypot(...p) > 1) return p; } };
  return { x0, z0, side, bed: at(), pot: at(), cooked: at(), raw: at(), more: [at(), at(), at()] };
};
export const scat = (S, o = {}) => {
  const lived = JSON.parse(RAW); o.mut?.(lived);
  const IN = (x, z) => x > Math.min(S.x0, S.x0 + 2 * S.side) && x < Math.max(S.x0, S.x0 + 2 * S.side) && z > S.z0 - 2.5 && z < S.z0 + 2.5;
  const g = ground((x, z) => (IN(x, z) ? -60 : 0), (x, z) => (IN(x, z) ? 55 : 0));
  g.wet = g.water.map((v) => (v > 0 ? '개울물' : null)); g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙')); g.rain = '개울물';
  const F = [{ kind: '침대', at: { p: [S.bed[0], 0, S.bed[1]] } }, ...[0, 1, 2].map((i) => ({ kind: '구운 마', at: { p: [S.cooked[0] + i * 0.3, 0, S.cooked[1]] } })), ...[0, 1, 2, 3, 4].map((i) => ({ kind: '마', at: { p: [S.raw[0] + i * 0.3, 0, S.raw[1]] } })), { kind: '양동이', at: { p: [S.pot[0], 0, S.pot[1]] } }, ...(o.more ?? [])];
  const kinds = pick(['마', '구운 마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', ...(o.kinds ?? [])]);
  const w = home([man(1, [0, 0, 0], { at: { bed: 0 }, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 20, thirst: 15, tired: 5, sleepy: 5, gut: 0, ...o.body } })], F, { ground: g, start: (o.h ?? 6) * 3600, ...(o.saved ? { saved: o.saved } : {}), more: { kinds, truth: B.kinds, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } }, known: { lived } } });
  return w;
};
export const line = (w) => { const t = L.tale(w); return t; };
