// 불 곁에 눕혀 놓은 사람. 몸의 느낌만 바꾼다. node fire.mjs <지침> <졸림> <시각> <불까지>
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { K, B, RAW } from '../45/kit.mjs';
const kinds = Object.fromEntries(['마', '구운 마', '개울물', '양동이', '침대', '나뭇가지', '돌', '재', '옷', '흙'].map((k) => [k, K.kinds[k]]));
export const by = ({ tired = 5, sleepy = 5, h = 10, d = 0.35, n = 3, H = 30, pose = 'lie', rest = 30, body = {}, mut } = {}) => {
  const lived = structuredClone(RAW); mut?.(lived);
  const F = Array.from({ length: n }, (_, i) => ({ kind: '나뭇가지', at: { p: [d + i * 0.05, i * 0.03, 0.1 * i] } }));
  const w = home([man(1, [0, 0, 0], { nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 10, thirst: 10, tired, sleepy, gut: 0, ...body } })], F, { ground: ground(), start: h * 3600, force: { 1: [[{ act: { do: 'pose', pose } }, { act: { do: 'rest' }, for: rest }]] }, more: { kinds, truth: B.kinds, known: { lived }, top: { first: F.map(() => ({ s: {} })) } } });
  for (const o of w.T.all().filter((q) => q.kind === '나뭇가지')) { w.own.fire.do.light({ k: o.k, t: w.own.time.read.now() }); w.own.things.do.turn(o.k, { heat: 480 }); }
  const at = [];
  for (let t = 1; t <= H; t++) { w.run(60); const p = w.at(1), m = w.mind(1); if ([1, 2, 5, 10, 20, 30, 60].includes(t)) at.push([t + '분', +Math.hypot(p[0], p[2]).toFixed(2), m.self.pose, '덴 만큼', Math.round(Object.values(m.self.wounds ?? {}).reduce((s, v) => s + v, 0)), '지침', Math.round(m.self.g.tired), '졸림', Math.round(m.self.g.sleepy), m.doing?.what ?? '-', w.own.bodies.read.of(w.k(1)).asleep ? '잠' : '깸'].join(' ')); }
  return { w, at };
};
if (process.argv[2]) { const [tired, sleepy, h, d, H] = process.argv.slice(2).map(Number); const t0 = Date.now(), r = by({ tired, sleepy, h, d, H: H || 30, rest: sleepy > 60 ? 3600 : 30 }); console.log('지침', tired, '졸림', sleepy, h + '시', d + 'm', '|', r.at.join(' | '), (Date.now() - t0) / 1000 + 's'); }
