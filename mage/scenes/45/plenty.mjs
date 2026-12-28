// 같은 마당의 두 사람을 닷새 살려 앎이 어떻게 갈리는지. node scenes/45/two.mjs <날> <성미1> <성미2>
import fs from 'node:fs';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook');
const lived = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url)));
const pick = (L) => Object.fromEntries(L.map((k) => [k, K.kinds[k]]));
const [days, a, b, solo] = process.argv.slice(2).map(Number);
const IN = (x, z) => x > 5 && x < 7 && z > -2.5 && z < 2.5, g = ground((x, z) => (IN(x, z) ? -60 : 0), (x, z) => (IN(x, z) ? 55 : 0));
g.wet = g.water.map((v) => (v > 0 ? '개울물' : null)); g.soil = g.water.map((v) => (v > 0 ? '뻘' : '흙')); g.rain = '개울물';
const n = 14, F = [{ kind: '침대', at: { p: [-3, 0, 2] } }, { kind: '침대', at: { p: [-3, 0, -3] } }, { kind: '양동이', at: { p: [0, 0, 3.5] } }, { kind: '양동이', at: { p: [0, 0, -4.5] } },
  ...Array.from({ length: n }, (_, i) => ({ kind: '구운 마', n: 3, at: { p: [-1 + (i % 7) * 0.4, 0, i < 7 ? 5 : -6] } })), ...Array.from({ length: n }, (_, i) => ({ kind: '마', n: 3, at: { p: [-1 + (i % 7) * 0.4, 0, i < 7 ? 5.6 : -6.6] } })), { kind: '돌', at: { p: [-1, 0, 0] } }];
const P = (k, z, s, bed) => man(k, [0, 0, z], { at: { bed }, nature: { 부지런: 0.5, 성미: s, 겁: 0.5 }, body: { hunger: 20, thirst: 15, tired: 5, sleepy: 5, gut: 0 } });
const w = home(solo ? [P(1, 1, a, 0)] : [P(1, 1, a, 0), P(2, -1.5, b, 1)], F, { ground: g, start: 6 * 3600, more: { kinds: pick(['마', '구운 마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙']), truth: B.kinds, ground: { soils: { 흙: { in: 7, hold: 24, film: 0.6 }, 뻘: { in: 0, hold: 5, film: 0.6 } } }, known: { lived } } });
const L = lived.look, name = (k) => { const [t, x, y] = k.split(' '); const nm = L[+x] ? L[+x].like : x; return { p: `${x} ${y} 있기`, w: '움직이기', n: `${nm} 곁 ${y}m`, e: `${nm} 먹기`, u: `${nm} 깔고 눕기`, o: `${nm} 덮고 눕기`, s: '볼일' }[t]; };
const prior = {}; for (const r of lived.body) if (r.do === 'gulp') prior['e ' + r.b] = Object.fromEntries(r.l.map((x) => [x.what, +((x.rate * x.for) / 3600 / r.n).toFixed(1)]));
const S = solo ? [1] : [1, 2];
for (let d = 0; d < days * 4; d++) { const t0 = Date.now(); w.run(6 * 3600);
  for (const k of S) { const m = w.mind(k), D = w.did(k), c = {}; for (const x of D) { const s = (x.do === 'join' ? x.how : x.do) + (x.act.what?.like ? ':' + x.act.what.like : x.act.pose ? ':' + x.act.pose : ''); if (!/^go|^rest/.test(s)) c[s] = (c[s] ?? 0) + 1; }
    console.log(`\n[${((d + 1) * 6 + 6)}시] ${k} (${Date.now() - t0}ms) 몸 ${JSON.stringify(Object.fromEntries(Object.entries(m.self.g).map(([a, b]) => [a, Math.round(b)])))} 한 일 ${JSON.stringify(c)}`);
    if ((d + 1) % 2 === 0) for (const [q, e] of Object.entries(m.know)) console.log('   ', name(q), JSON.stringify(e), prior[q] ? '처음 ' + JSON.stringify(prior[q]) : ''); } }
