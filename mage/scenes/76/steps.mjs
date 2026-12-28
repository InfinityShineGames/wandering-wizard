// 검토 76. 세계 없이 발의 식(1-world/2-from/glide.js)과 걸음의 법칙(2-law/go.js)만 불러, 칸마다 기울기가 다른 오르막을 끝까지 걷게 한다. node scenes/76/steps.mjs
import { make as glideOf } from '../../engine/1-world/2-from/glide.js';
const C = 0.5, cell = (x) => Math.floor((x + 8) / C), Y = (f) => Array.from({ length: 64 }, (_, i) => Math.round(100 * f((i + 0.5) * C - 8)) / 100);
const go = (f, mu, want, from = -6, to = 6) => {
  const y = Y(f), g = (x) => y[Math.max(0, Math.min(63, cell(x)))], now = 0, S = { p: [from, g(from), 0.25] };
  const G = glideOf({ things: { at: () => ({ p: S.p, q: [0, 0, 0, 1] }), load: () => 63 }, bodies: {}, ground: { y: (x) => g(x), level: () => null, C, cellOf: (x, z) => cell(x), midOf: (c) => [(c + 0.5) * C - 8, 0.25] }, floors: (x) => [{ y: g(x), k: 0 }], clear: () => true, grips: () => mu, afloat: () => false, draft: () => null, time: { now: () => now } });
  /* go.js 의 begin 과 until 을 그대로 옮긴 것. 길은 trace 처럼 곧은 점 둘 */ const len = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
  let t = 0, ideal = 0, segs = 0, W = [S.p, [to, g(to), 0.25]];
  while (segs < 200 && W.length > 1) {
    const v = Math.min(want, G.walks(1, W[0], W[1])); if (v * 60 < C) return { stop: W[0][0], t };
    const n = Math.max(1, Math.ceil(len(W[0], W[1]) / C)); let P = W[1], then = [];
    for (let j = 1; j < n; j++) { const x = W[0][0] + ((W[1][0] - W[0][0]) * j) / n, q = [x, g(x), 0.25]; if (Math.min(want, G.walks(1, q, W[1])) !== v) { P = q; then = [W[1]]; break; } }
    const l = len(W[0], P); t += Math.max(1, Math.ceil(l / v)); ideal += l / v; segs++; W = then.length ? [P, ...then] : [];
  }
  return { t, ideal, segs };
};
const say = (name, f, mu, want) => { const r = go(f, mu, want); console.log(`${name}, 문질림 ${mu}, 내려는 ${want}m/s: ${r.stop !== undefined ? `${r.stop.toFixed(1)}에서 못 감` : `적힌 빠르기대로면 ${r.ideal.toFixed(1)}초, 정말 ${r.t}초(${(r.t / r.ideal).toFixed(2)}배), 길을 ${r.segs}번 새로 뗌`}`); };
for (const s of [0, 0.1, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5]) say(`고른 오르막 ${s}`, (x) => s * (x + 8), 0.6, 4.5);
for (const s of [0.3, 0.4, 0.42, 0.45]) say(`고른 오르막 ${s}`, (x) => s * (x + 8), 0.6, 1.35);
for (const s of [0, 0.05, 0.1, 0.15, 0.2]) say(`젖은 오르막 ${s}`, (x) => s * (x + 8), 0.3, 1.35);
for (const s of [0, 0.05, 0.1]) say(`젖은 오르막 ${s}`, (x) => s * (x + 8), 0.3, 4.5);
say('물결치는 땅', (x) => 0.35 * Math.sin(x), 0.6, 4.5);
