// 장면을 만드는 데 함께 쓰는 것. ENG 로 엔진을 바꿔 끼운다
import fs from 'node:fs';
const B0 = process.env.ENG ?? new URL('../../engine', import.meta.url).pathname;
const { home } = await import(B0 + '/test/home.js'), { man } = await import(B0 + '/test/kit.js'), { ground } = await import(B0 + '/test/kit4.js'), { load } = await import(B0 + '/0-land/load.js');
export const L = await import(B0 + '/test/lives.js');
const RAW = fs.readFileSync(B0 + '/test/lived.json'), { known: K, truth: B } = load('brook');
const pick = (l) => Object.fromEntries(l.map((k) => [k, K.kinds[k]]));
// R 땅의 반 너비(m). 16m 가 아니면 칸을 늘린다
export const place = (S, o = {}) => {
  const lived = JSON.parse(RAW); o.mut?.(lived);
  const half = o.half ?? 8, N = half * 4, IN = (x, z) => S.x0 !== undefined && x > Math.min(S.x0, S.x0 + 2 * S.side) && x < Math.max(S.x0, S.x0 + 2 * S.side) && z > S.z0 - 2.5 && z < S.z0 + 2.5;
  const mid = (c) => [((c % N) + 0.5) * 0.5 - half, (Math.floor(c / N) + 0.5) * 0.5 - half], A = Array.from({ length: N * N }, (_, c) => IN(...mid(c)));
  const g = { N, C: 0.5, y: A.map((q) => (q ? -60 : 0)), water: A.map((q) => (q ? 55 : 0)), wet: A.map((q) => (q ? '개울물' : null)), soil: A.map((q) => (q ? '뻘' : '흙')), rain: '개울물', path: { N: half * 10, C: 0.2, way: Array(half * half * 100).fill(10), wall: Array(half * half * 100).fill(0) } };
  const at = ([x, z], i = 0) => ({ p: [x + i * 0.3, 0, z] });
  const F = [...(S.bed ? [{ kind: '침대', at: at(S.bed) }] : []), ...(S.bed2 ? [{ kind: '침대', at: at(S.bed2) }] : []), ...Array.from({ length: o.cooked ?? 3 }, (_, i) => ({ kind: '구운 마', at: at(S.cooked, i) })), ...Array.from({ length: o.raw ?? 5 }, (_, i) => ({ kind: '마', at: { p: [S.raw[0] + (i % 6) * 0.3, 0, S.raw[1] + Math.floor(i / 6) * 0.3] } })), ...(S.pot ? [{ kind: '양동이', at: at(S.pot) }] : []), ...(o.more ?? [])];
  const kinds = { ...pick(['마', '구운 마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙', ...(o.kinds ?? [])]), ...(o.own ?? {}) };
  const one = (k, p, bed) => man(k, p, { at: { bed }, nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 20, thirst: 15, tired: 5, sleepy: 5, gut: 0, ...o.body }, ...(o.man ?? {}) });
  return home([one(1, [0, 0, 0], S.bed ? 0 : undefined), ...(o.two ? [one(2, [1, 0, 0], S.bed2 ? 1 : undefined)] : [])], F, { sky: o.sky, ground: g, start: (o.h ?? 6) * 3600, more: { kinds, truth: { ...B.kinds, ...o.truth }, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } }, known: { lived, ...o.known }, top: o.top } });
};
export const live = (w, H, who = [1], say = 1) => {
  const top = {}, t0 = Date.now(), over = {};
  for (let h = 0; h < H; h++) {
    w.run(3600);
    for (const k of who) { const g = w.mind(k).self?.g ?? {}; for (const n in g) { (top[k] ??= {})[n] = Math.round(Math.max(top[k][n] ?? 0, g[n])); if ((n === 'hunger' || n === 'thirst') && g[n] > 60 && !(over[k + n])) over[k + n] = h; } }
  }
  if (say) for (const k of who) { const D = w.did(k), n = {}; for (const d of D) { const s = (d.do === 'join' ? d.how : d.do) + (d.act.what?.like ? ':' + d.act.what.like : d.act.pose ? ':' + d.act.pose : '') + (d.no ? '!' : ''); if (!/^rest/.test(s)) n[s] = (n[s] ?? 0) + 1; } console.log(k, '끝', JSON.stringify(Object.fromEntries(Object.entries(w.mind(k).self.g).map(([a, v]) => [a, Math.round(v)]))), '최고', JSON.stringify(top[k]), '넘은 때', JSON.stringify(over), JSON.stringify(n), (Date.now() - t0) / 1000 + 's'); }
};
// 하는 일이 바뀔 때마다 한 줄
export const watch = (w, sec, step = 5, k = 1, max = 80) => {
  let last = '', c = 0;
  for (let i = 0; i < sec / step; i++) { w.run(step); const m = w.mind(k), d = m.doing, s = d ? d.what + ' ' + JSON.stringify(d.key) + ' ' + d.acts.map((a) => (a.act.how ?? a.act.do) + (a.act.what?.like ? ':' + a.act.what.like : '') + (a.act.pose ?? '')).join('+') : '-'; if (s !== last && c++ < max) console.log(((m.t / 3600) % 24).toFixed(3), s, Object.entries(m.self.g).map(([a, v]) => a.slice(0, 2) + Math.round(v)).join(' '), m.self.pose, '손', m.self.hands.map((h) => h.like).join()); last = s; }
};
