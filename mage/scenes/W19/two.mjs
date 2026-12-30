// 둘이 사는 마당 여섯 시간: 남 때문에 나선 수, 한 번 고르는 빠르기, 둘의 몸. node scenes/W19/two.mjs [시간] [빼 볼 갈래] [앓음] [몇 사람]
import { yard, K } from '../tmp/kit.mjs';
import { PARTS } from '../../engine/2-mind/parts.js';
const [H = '6', OUT, SICK = '0', N = '2'] = process.argv.slice(2);
if (OUT && OUT !== '-') delete PARTS[OUT];
const w = yard({ n: 30, H: 0, h: 7, who: [{ face: 0, home: 0, nature: { 인정: 0.8 }, likes: { 1: 75 }, body: { hunger: 30 } }, { face: 1, home: 0, likes: { 0: 75 }, body: { hunger: 30, sick: +SICK } }, ...(+N > 2 ? [{ face: 2, home: 0, p: [2, 0, 1], likes: { 0: 75, 1: 75 }, body: { hunger: 30 } }] : [])] });
let ms = 0, n = 0, max = 0;
const why = {}, moves = [0, 0, 0];
for (const [i, k] of [1, 2, 3].slice(0, +N).entries()) { const m = w.bench.minds.get(w.k(k)), J = m.judge; m.judge = (...a) => { const t = performance.now(), r = J(...a), d = performance.now() - t; ms += d; n++; max = Math.max(max, d); if (!r.keep) { why[r.why] = (why[r.why] ?? 0) + 1; if (r.acts?.some((o) => o.act.to?.back)) moves[i]++; } return r; }; }
const t0 = performance.now();
w.run(+H * 3600);
const b = (k) => ((q) => ({ 산: q.alive, 상처: Math.round(Object.values(q.wounds).reduce((a, v) => a + v, 0)), 앓음: Math.round(q.sick), ...Object.fromEntries(Object.entries(q.g).map(([g, v]) => [g, Math.round(v)])) }))(w.own.bodies.read.of(w.k(k)));
console.log(JSON.stringify({ 갈래뺌: OUT, 앓음: SICK, 고른수: n, 평균ms: +(ms / n).toFixed(1), 가장ms: Math.round(max), 초: Math.round((performance.now() - t0) / 1000), 업으러: moves, 까닭: why }));
console.log(JSON.stringify(b(1)), JSON.stringify(b(2)));
