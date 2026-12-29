// 입은 것과 벗은 것을 하늘마다 여러 번 겪어 본다. 한 시간에 얼마나 다르나. node scenes/N2/worn.mjs [하늘마다 몇 번] [모습]
import fs from 'node:fs';
import { make, gather, airs } from '../../tools/raise.mjs';
const N = +(process.argv[2] ?? 8), G = ['cold', 'heat', 'sick', 'hunger', 'thirst', 'tired', 'sore', 'sleepy'];
const R = make('brook', ['옷']), /* 하늘을 산 것은 오래 걸려 한 번만 하고 적어 둔다 */ L = [1, 2, 3, 4].flatMap((s) => { const f = `/tmp/h${s}.json`; if (!fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify(R.heavens(6, s))); return JSON.parse(fs.readFileSync(f)); }), S = gather(L, []);
console.log('살아 본 시간', L.length, '하늘', S.skies.map((q, i) => `${i}: 빛${q.sky.light} 비${q.sky.rain} 바람${q.sky.wind} (${q.runs})`).join(' | '));
const one = (air, i, on) => { const T = R.trial({ a: { like: 'me', body: { hunger: 50, thirst: 50, tired: 50, sleepy: 60, cold: 40, sore: 40 }, clad: on ? undefined : [] }, air, pose: 'sit', sec: 3600, step: 300 }), a = T[0][1], z = T.at(-1)[1]; return Object.fromEntries(G.map((g) => [g, (z[g] ?? 0) - (a[g] ?? 0)])); };
const all = [];
// 살아 본 날들의 시간마다 몇째 하늘인지는 gather 의 days 가 안다
const seeds = [...new Set(L.map((o) => o.seed))].sort((a, b) => a - b), at = L.map((o) => S.days[seeds.indexOf(o.seed)][o.t / 3600]);
for (let k = 0; k < S.skies.length; k++) {
  const H = L.filter((_, i) => at[i] === k), D = [];
  for (let j = 0; j < Math.min(N, H.length); j++) {
    const o = H[Math.floor(((j * 0.618034) % 1) * H.length)], air = { t: o.t, S: o.S, seed: o.seed + 100 * j };
    D.push({ on: one(air, j, 1), off: one(air, j, 0) });
  }
  const m = (w, g) => D.reduce((s, d) => s + d[w][g], 0) / (D.length || 1);
  console.log(`하늘 ${k} (${D.length}번) ` + G.map((g) => `${g} 입음 ${m('on', g).toFixed(1)} 벗음 ${m('off', g).toFixed(1)}`).join(' · '), '| 벗고 앓은 판', D.filter((d) => d.off.sick > 1).length, '입고', D.filter((d) => d.on.sick > 1).length);
}
