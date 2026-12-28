// 검토 74-2: 불 하나가 둘레에 준 열이 그 불이 낸 열보다 많은가. 돌의 수만 바꾼다. node scenes/74/heat.mjs
import { scene } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
const top = { start: 3600 * 24, sky: steady({ wind: 0.3, air: { day: 20, night: 20 } }) };
const go = (n, r, lit, kind = '돌', min = 20, touch) => {
  const ring = Array.from({ length: n }, (_, i) => ((a) => ({ kind, at: { p: [r * Math.cos(a), touch ? touch * Math.floor(i / 8) : 0, r * Math.sin(a)] } }))((2 * Math.PI * (i % 8 + 0.5 * Math.floor(i / 8))) / Math.min(8, n)));
  const w = scene([{ kind: '가지', at: { p: [0, 0, 0] } }, ...ring], { more: { top }, light: lit ? [['가지', 0]] : [] });
  const f = w.find('가지'), E = () => w.T.all().filter((o) => o.kind === kind).reduce((s, o) => s + w.T.warmth(o.k) * (o.s.core !== undefined ? (o.s.heat + 2 * o.s.core) / 3 : o.s.heat), 0), e0 = E(), b0 = w.bench.from.burn.fuel(w.T.of(f.k));
  let J = 0; for (let i = 0; i < min; i++) { w.run(60); J += 60 * (w.fires()[0]?.W ?? 0); }
  const o = w.T.of(f.k);
  return { E: E() - e0, J, burnt: o?.s.burnt ?? 1, fuel: b0.kg * b0.heat, T: w.T.all().filter((o) => o.kind === kind).slice(0, 3).map((o) => [Math.round(o.s.heat), Math.round(o.s.core ?? -1)]), touch: w.bench.from.bonds.of(f.k).length };
};
for (const [n, r, kind, up] of [[1, 0.35, '돌'], [4, 0.35, '돌'], [8, 0.35, '돌'], [8, 0.35, '돌', 0.2], [16, 0.35, '돌', 0.2], [8, 0.6, '돌'], [16, 0.6, '돌', 0.2]]) {
  const a = go(n, r, 1, kind, 20, up), b = go(n, r, 0, kind, 20, up);
  console.log(`${kind} ${n}개 ${r}m${up ? ' 포갬' : ''}: 불이 낸 열 ${(a.J / 1e6).toFixed(2)}MJ(탄 몫 ${a.burnt.toFixed(2)}, 땔감 ${(a.fuel / 1e6).toFixed(1)}MJ), 돌들이 더 받은 열 ${((a.E - b.E) / 1e6).toFixed(2)}MJ = ${((a.E - b.E) / a.J).toFixed(2)}배. 겉·속 ${JSON.stringify(a.T)} 닿은 것 ${a.touch}`);
}
