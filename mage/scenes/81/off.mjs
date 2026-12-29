// 뜨거운 것에 닿은 살은 어디든 물러나나. 손 · 발 · 등 × 40 · 50 · 100 · 500도 × 서서 · 누워서 · 짐을 지고 · 생각하며 · 버티며 · 버티다 그쳐서 · 갇혀서. node scenes/81/off.mjs
import { man, rest, grip } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }), kinds = { 주먹돌: box('돌', [0.05, 0.05, 0.05]), 판돌: box('돌', [0.5, 0.05, 0.5]), 짐돌: box('돌', [0.12, 0.12, 0.12]), 담: box('돌', [0.1, 1, 1.5]), 담2: box('돌', [1.5, 1, 0.1]) };
const act = (g, bear) => (bear === undefined ? g : { ...g, act: { ...g.act, bear } });
export const off = (part, T, { bear, till, load, box: shut = 0, sec = 10 } = {}) => {
  const hand = part === '손', F = [hand ? { kind: '주먹돌', at: { p: [-0.1, 0, 0.35] } } : { kind: '판돌', at: { p: [0, 0, 0] } }];
  if (load) F.push({ kind: '짐돌', at: { back: 1 } });
  for (const [kind, p] of [['담', [0.61, 0, 0]], ['담', [-0.61, 0, 0]], ['담2', [0, 0, 0.61]], ['담2', [0, 0, -0.61]]].slice(0, shut)) F.push({ kind, at: { p } });
  const w = scene(F, { sky: '맑음', people: [man(1, [0, hand ? 0 : 0.1, 0], { body: { hunger: 20, thirst: 20, tired: 20, sleepy: 8, gut: 0 }, at: { p: [0, hand ? 0 : 0.1, 0], dir: [0, 1], pose: part === '등' ? 'lie' : 'stand' } })], more: { kinds },
    plans: { 1: [[rest(2), ...(hand ? [act(grip([-0.1, 0, 0.35], '주먹돌'), bear)] : []), ...(till ? [act(rest(till), bear), rest(1e6)] : [act(rest(1e6), bear)])]] } });
  const k = w.find(hand ? '주먹돌' : '판돌').k, me = w.k(1), now = () => w.own.time.read.now(), at = () => w.own.things.read.at(me, now()).p, heat = () => { w.own.things.do.turn(k, { heat: T - (w.T.of(k).s.heat ?? 0) }); const o = w.T.of(k); if (!o.at.hand) w.bench.sub.submit([['things.move', o.k, o.n, o.at, { ...o.at }]], 0); };
  if (hand) heat(); w.run(3); if (!hand) heat(); const p0 = at(); w.run(sec);
  const on = hand ? w.T.held(me).length > 0 : w.bench.from.bonds.of(me).some((b) => b.k === k && b.C > 0);
  return `${on ? '닿은 채' : '뗌'} ${Math.hypot(at()[0] - p0[0], at()[2] - p0[2]).toFixed(2)}m 상처 ${Object.values(w.own.bodies.read.of(me).wounds).reduce((s, v) => s + v, 0).toFixed(1)}`;
};
const C = { 그냥: {}, 짐: { load: 1 }, 버팀: { bear: 100 }, '3초 버티다 그침': { bear: 100, till: 4 }, '세 쪽 막힘': { box: 3 }, '다 막힘': { box: 4 } };
if (process.argv[1].endsWith('off.mjs')) for (const c in C) for (const part of ['손', '발', '등']) if (part !== '손' || !C[c].box) { let L = []; for (const T of [40, 50, 100, 500]) { try { L.push(`${T}도 ${off(part, T, C[c])}`); } catch (e) { L.push(e.message.slice(0, 80)); } } console.log(c, part, L.join(' | ')); }
