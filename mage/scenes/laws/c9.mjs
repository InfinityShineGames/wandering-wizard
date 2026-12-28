// 카드 9: 거듭 안 되면 오래 안 해 본다. 못 드는 마 · 못 삼키는 돌
import { yard, acts, ate, body, show } from './lib.mjs';
const H = +(process.argv[2] ?? 40), t = (w, how, like) => acts(w).filter((a) => a[1] === how && a[2] === like).map((a) => a[0]);
{ const w = yard({ food: ['구운 마'], n: 1, mats: (m) => (m.날것.dens = 300000), H, who: { body: { hunger: 50 } } }), g = t(w, 'grip', '구운 마'); show('너무 무거운 마: 쥐어 본 수', g.length, g.slice(0, 14), body(w), '기억 [몇째, 몇 시간]', w.mind(1).fails.filter((f) => f.do === 'grip').map((f) => [f.k, f.sour / 3600])); }
{ const w = yard({ food: [], more: [{ kind: '돌', at: { p: [-1.5, 0, 0] } }], H, who: { body: { hunger: 60 } } }), g = t(w, 'gulp', '돌'), r = t(w, 'grip', '돌'); show('먹을 것 없이 돌 하나: 쥔 수', r.length, '삼켜 본 수', g.length, g.slice(0, 14), body(w), w.mind(1).fails.filter((f) => f.do === 'gulp').map((f) => [f.k, f.sour / 3600])); }
