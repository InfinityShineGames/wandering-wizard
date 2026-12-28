// 냄새가 코에 닿는 진하기. node scenes/sight/nose.mjs : 거리 · 양 · 바람 · 벽 · 빛 · 그릇
import { man, rest, tub } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
const box = (x, y, z, o = {}) => ({ mat: '나무', parts: [{ block: [0, y, 0], h: [x, y, z] }], ...o }),
  kinds = { 과일: { mat: '날것', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }] }, 벽: box(1.4, 1.1, 0.06), 독: { mat: '나무', holds: 40, opens: 1, parts: tub([0.25, 0.4, 0.25], 0.02) } };
export const at = (L, { wind = 0, start = 43200, sit = 0, s, people = [] } = {}) => {
  const w = scene(L, { sky: { wind }, people: [man(1, [0, 0, 0], sit ? { at: { pose: 'sit' } } : {}), ...people], plans: { 1: [[rest(1e6)]] }, more: { kinds, truth: { 과일: { smell: { 단내: 0.3 } } }, top: { start } } });
  if (s) for (const o of w.T.all().filter((o) => o.kind === '과일')) w.own.things.do.turn(o.k, s);
  w.run(wind ? 1300 : 1);
  const v = w.bench.sense.round(w.k(1));
  return { v, air: v.smells, raw: w.bench.from.scents.at([0, sit ? 0.78 : 1.58, 0], w.k(1)), blows: w.own.sky.read.blows() };
};
const F = (x, z, o = {}) => ({ kind: '과일', at: { p: [x, 0, z] }, ...o }),
  say = (n, L, o) => console.log(n, JSON.stringify(Object.fromEntries(Object.entries(at(L, o).raw).map(([k, v]) => [k, +v.toFixed(2)]))), '→', JSON.stringify(at(L, o).air));
if (import.meta.url.endsWith(process.argv[1]?.split('/').pop())) {
  for (const s of [{}, { rot: 0.6 }]) for (const z of [0.3, 0.8, 1.6, 3, 6]) say(`${s.rot ? '썩은 ' : ''}과일 하나 ${z}m (앉음)`, [F(0, z)], { sit: 1, s });
  for (const n of [1, 10, 100]) say(`썩은 과일 ${n}개 4m`, Array.from({ length: n }, (_, i) => F(-0.5 + (i % 10) * 0.11, 4 + Math.floor(i / 10) * 0.11)), { sit: 1, s: { rot: 0.6 } });
  for (const wind of [0, 0.5, 2, 6]) say(`썩은 과일 2m, 바람 ${wind}: 바람을 안은 코`, [F(-2, 0)], { sit: 1, wind, s: { rot: 0.6 } }), say('   바람을 등진 코', [F(2, 0)], { sit: 1, wind, s: { rot: 0.6 } }), say('   비낀 코', [F(-2, 0.7)], { sit: 1, wind, s: { rot: 0.6 } });
  say('썩은 과일 스물을 하나로 적음 4m', [F(0, 4, { n: 20 })], { sit: 1, s: { rot: 0.6 } }), say('  스무 개로 적음', Array.from({ length: 20 }, () => F(0, 4)), { sit: 1, s: { rot: 0.6 } });
  say('썩은 과일 1.5m', [F(0, 1.5)], { sit: 1, s: { rot: 0.6 } });
  say('  사이에 벽', [F(0, 1.5), { kind: '벽', at: { p: [0, 0, 0.8] } }], { sit: 1, s: { rot: 0.6 } });
  say('  한밤', [F(0, 1.5)], { sit: 1, start: 82800, s: { rot: 0.6 } });
  say('  깊은 독 속', [{ kind: '독', at: { p: [0, 0, 1.5] } }, { kind: '과일', at: { in: 0 } }], { sit: 1, s: { rot: 0.6 } });
}
