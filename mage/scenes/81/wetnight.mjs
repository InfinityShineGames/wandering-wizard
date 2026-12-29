// 젖은 침대와 마른 침대의 밤. 물에 젖은 것과 오줌에 젖은 것. 어디서 자나, 얼마나 춥나, 침대를 어떻게 여기게 되나. node scenes/81/wetnight.mjs [이름] [도]
import { yard } from '../tmp/kit.mjs';
const T0 = +(process.argv[3] ?? 12);
const go = (name, { wet = 0, two, dirt } = {}) => {
  const w = yard({ n: 6, food: ['익은 마'], h: 21, H: 0, sky: { air: { day: T0, night: T0 }, wind: 1 }, who: { at: {}, p: [0, 0, 1], clad: [{ kind: '옷' }], body: { hunger: 5, thirst: 5, tired: 50, sleepy: 75, gut: 0 } }, more: two ? [{ kind: '침대', at: { p: [-3, 0, -2] } }] : [] });
  const T = w.own.things, R = T.read, beds = () => R.all().filter((o) => o.kind === '침대'), k = w.k(1), b0 = beds().sort((a, b) => R.at(b.k, 0).p[2] - R.at(a.k, 0).p[2])[0];
  if (wet) T.do.turn(b0.k, { wet });
  if (dirt) for (const [kind, n] of [['뒷거름', 0.2], ['오줌', 0.3]]) w.bench.sub.submit([['things.gain', { kind, n }, { on: b0.k, p: [0, R.at(b0.k, 0).p[1] + 0.45, 0] }, '놓는다']], 0);
  const where = {}; let cold = 0, sl = 0;
  for (let m = 0; m < 480; m += 5) { w.run(300); const b = w.own.bodies.read.of(k), p = R.at(k, w.own.time.read.now()).p, on = beds().find((o) => ((q) => Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.9)(R.at(o.k, 0).p) ); const q = R.pose(k) + (on && p[1] > 0.2 ? (on.k === b0.k ? '·그침대' : '·딴침대') : ''); where[q] = (where[q] ?? 0) + 5; cold = Math.max(cold, b.g.cold); if (b.asleep) sl += 5; }
  const b = w.own.bodies.read.of(k), i = Object.entries(w.mind(1).know).filter(([q]) => /^(l )?u /.test(q));
  console.log(name.padEnd(12), '잔 분', sl, '있던 데', JSON.stringify(where), '가장 추울 때', cold.toFixed(0), '더러움', b.g.dirt.toFixed(1), '침대 젖음', (R.of(b0.k).s.wet ?? 0).toFixed(3), '| 깔고 눕기의 앎', JSON.stringify(i).slice(0, 330));
};
const S = { 마른밤: {}, 젖은밤: { wet: 0.8 }, 마른밤둘: { two: 1 }, 젖은밤둘: { wet: 0.8, two: 1 }, 똥오줌둘: { dirt: 1, two: 1 } };
for (const n in S) if (!process.argv[2] || process.argv[2] === '-' || process.argv[2].split(',').includes(n)) try { go(n, S[n]); } catch (e) { console.log(n, '!!', e.stack.split('\n').slice(0, 5).join(' / ').slice(0, 600)); }
