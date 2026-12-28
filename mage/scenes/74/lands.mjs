// 검토 74-1: 네 땅을 통째로 세워 저장해 잇는다. node scenes/74/lands.mjs <땅> <비 mm/h> <바람 m/s> <몇 분> <사람 몇> [저장하는 분 …]
import '../../engine/test/line.js';
import { build } from '../../engine/3-run/build.js';
import { load } from '../../engine/0-land/load.js';
import { steady } from '../../engine/test/skies.js';
import { copy, diff } from './same.mjs';
const [land, rain, wind, N, P, ...AT] = process.argv.slice(2), L0 = load(land), L = +rain < 0 ? L0 : { ...L0, truth: { ...L0.truth, sky: steady({ rain: +rain, wind: +wind, air: L0.truth.sky.air }) } };
const make = (saved) => build(L, { strict: true, people: (L.truth.people ?? []).slice(0, +P), ...(saved ? { saved } : {}) }), t0 = Date.now(), w = make(), T = w.bench.own.things.read, now = w.bench.own.time.read.now, at = new Map(T.all().map((o) => [o.k, T.at(o.k, now()).p]));
const tot = () => Object.values(w.bench.own).reduce((s, o) => s + (o.read?.total?.() ?? 0), 0), kg = tot();
console.log(`[${land}] 물건 ${T.all().length}, 세우는 데 ${Date.now() - t0}ms`);
let open = []; const S1 = Date.now();
for (let i = 0; i < +N; i++) {
  if (AT.map(Number).includes(i)) open.push({ i, w: make(copy(w.save())) });
  w.run(60); if (!open.length) continue;
  const S = JSON.stringify(w.save());
  open = open.filter((o) => { o.w.run(60); const B = JSON.stringify(o.w.save()); if (B === S) return true; const D = diff(JSON.parse(S), JSON.parse(B)); console.log(`  ${o.i}분에 저장 → ${i + 1 - o.i}분 뒤 갈라짐:`, D.slice(0, 5).join(' ; ')); return false; });
}
const out = Object.values(w.bench.sub.outside()).reduce((a, b) => a + b, 0), moved = T.all().filter((o) => at.has(o.k) && !w.bench.own.bodies.read.of(o.k) && ((p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.05)(at.get(o.k), T.at(o.k, now()).p));
console.log(`  ${N}분 ${((Date.now() - S1) / 1000).toFixed(0)}초. 끝까지 같은 것 ${open.map((o) => o.i + '분')}. 무게 어긋남 ${(tot() - kg - out).toExponential(1)}. 사람 말고 옮겨진 것 ${moved.length}: ${Object.entries(moved.reduce((s, o) => ((s[o.kind] = (s[o.kind] ?? 0) + 1), s), {})).map(([k, n]) => k + ' ' + n).join(', ')}`);
