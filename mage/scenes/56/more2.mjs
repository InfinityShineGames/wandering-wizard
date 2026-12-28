// 땅을 판 뒤의 이음 · 벽 하나가 온 물소리를 막나. node scenes/56/more2.mjs
import { build } from '../../engine/3-run/build.js';
import { load } from '../../engine/0-land/load.js';
import { world, man, rest, pose } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
import { fade } from '../../engine/0-kernel/say.js';
import { farther, hums } from '../../engine/0-kernel/sound.js';
const r = (v, n = 1e4) => Math.round(v * n) / n;
{ const mk = (saved) => world([man(1, [0.25, 0, 0.25], { body: { hunger: 20, thirst: 20, tired: 10, sleepy: 5, gut: 0 } })], [], { 1: saved ? [[rest(1e6)]] : [[pose('lie')], [rest(1e6)]] }, { more: wild(null, { top: { sky: steady({ wind: 1, air: { day: 20, night: 14 } }), start: 86400 + 7200 } }), ground: ground(), saved }), w = mk(); w.run(120);
  const b = w.T.boxes(w.k(1), 0)[0]; w.own.ground.do.dig(w.own.ground.read.cellOf(b.c[0], b.c[2]), -0.3); w.run(60); const s = mk(w.save()); const L = []; for (let i = 0; i < 3; i++) { w.run(1200); s.run(1200); L.push([w, s].map((x) => r(x.own.bodies.read.of(x.k(1)).g.cold)).join(' / ')); } console.log('판 땅 위에 누운 몸의 추위, 20분마다 줄곧 산 세계 / 이은 세계:', L.join(' , ')); }
for (const n of ['river', 'brook']) { const l = load(n), w = build(l, { people: [], minds: { born: () => ({}), receive: () => ({}), judge: () => ({ keep: 1 }) } }); w.run(60);
  const { from, own } = w.bench, R = from.rushes(), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); let worst = null;
  for (let x = -28; x <= 28; x += 4) for (let z = -28; z <= 28; z += 4) { const y = own.ground.read.y(x, z); if (y === null || y === undefined) continue; const p = [x, y, z], e = [x, y + 1.5, z]; let all = 0, most = 0, at = null; for (const o of R) { const v = fade(hums(o.W), dist(o.p, p)); all += v; if (v > most) [most, at] = [v, o.p]; } if (all < 0.02) continue;
    const f = from.muffles(e, at), code = R.reduce((s, o) => s + fade(hums(o.W), farther(dist(o.p, p), f)), 0), each = R.reduce((s, o) => s + fade(hums(o.W), farther(dist(o.p, p), from.muffles(e, o.p))), 0); const q = Math.max(code / each, each / code); if (!worst || q > worst.q) worst = { q, x, z, code: r(code), each: r(each), open: r(all), f: r(f) }; }
  console.log(n, '물소리 나는 데', R.length, '가장 어긋난 자리', JSON.stringify(worst)); }
// 들리는 문턱(0.02)이 갈리는 자리의 수
for (const n of ['river', 'brook']) { const w = build(load(n), { people: [], minds: { born: () => ({}), receive: () => ({}), judge: () => ({ keep: 1 }) } }); w.run(60);
  const { from, own } = w.bench, R = from.rushes(), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); let N = 0, lost = 0, extra = 0, ex = null;
  for (let x = -30; x <= 30; x += 2) for (let z = -30; z <= 30; z += 2) { const y = own.ground.read.y(x, z); if (y === null || y === undefined) continue; const p = [x, y, z], e = [x, y + 1.5, z]; let all = 0, most = 0, at = null; for (const o of R) { const v = fade(hums(o.W), dist(o.p, p)); all += v; if (v > most) [most, at] = [v, o.p]; } if (all <= 0.02) continue; N++;
    const f = from.muffles(e, at); if (f > 0.99) { const each = R.reduce((s, o) => s + fade(hums(o.W), farther(dist(o.p, p), from.muffles(e, o.p))), 0); if (each <= 0.02) extra++; continue; }
    const code = R.reduce((s, o) => s + fade(hums(o.W), farther(dist(o.p, p), f)), 0), each = R.reduce((s, o) => s + fade(hums(o.W), farther(dist(o.p, p), from.muffles(e, o.p))), 0); if (code <= 0.02 && each > 0.02) { lost++; ex ??= [x, z, r(code), r(each)]; } }
  console.log(n, '막힘 없이 들릴 자리', N, '· 데마다 막으면 들리는데 지금은 안 들리는 자리', lost, JSON.stringify(ex), '· 거꾸로', extra); }
