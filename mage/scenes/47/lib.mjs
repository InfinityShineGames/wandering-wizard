// 네 장면이 함께 쓰는 것. 엔진은 읽기만 한다
import { man, rest } from '../../engine/test/kit.js';
import { scene, wild, ground } from '../../engine/test/kit4.js';
export { man, rest, scene, wild, ground };
export const box = (mat, h, x = {}) => ({ mat, parts: [{ block: [0, h[1], 0], h }], ...x });
export const wall = (p, h) => ({ block: p, h });
export const room = (r, x = {}, skip) => ({ mat: '흙', parts: [wall([0, 1.1, r], [r, 1.1, 0.1]), wall([0, 1.1, -r], [r, 1.1, 0.1]), wall([r, 1.1, 0], [0.1, 1.1, r]), wall([-r, 1.1, 0], [0.1, 1.1, r]), wall([0, 2.3, 0], [r + 0.1, 0.1, r + 0.1])].filter((_, i) => !(skip ?? []).includes(i)), ...x });
// 한 사람이 가만히 있는다. { cold, hurt, … }
export const still = ({ first = [], S = [], sky = '맑음', at = 23, sec = 3600, pose = 'lie', wears = 1, wet, two, y = 0, cold = 0, kinds = {}, mats, air, light = [], who = {}, g, on, wind } = {}) => {
  const lie = (x) => ({ p: [x, y, 0], dir: [0, 1], pose }),
    b = { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold },
    x = wears ? { clad: [{ kind: '옷' }] } : {},
    w = scene(first, { people: [man(1, [0, y, 0], { at: lie(0), body: b, ...x, ...who }), ...(two ? [man(2, [two, y, 0], { at: lie(two), body: b, ...x })] : [])], plans: { 1: [[rest(1e6)]], 2: [[rest(1e6)]] }, sky, light, ...(g ? { ground: g } : {}), more: { kinds, mats, top: { start: at * 3600, first: S.map((s) => ({ s })), sky: { ...wild(sky).top.sky, ...(air ? { air: { day: air[0], night: air[1], rain: -3 } } : {}), ...(wind ? { wind: { start: 1, stop: 0, strong: [{ of: 1, times: wind }] } } : {}) } } } }),
    T = w.own.things;
  if (wet) for (const o of T.read.all()) if (wet.includes(o.kind)) T.do.turn(o.k, { wet: 1 });
  if (on) T.do.gain({ kind: on, n: 1 }, { on: w.k(1), p: [0, T.read.form(w.k(1)).hi[1], 0] }, 999);
  w.run(sec);
  const m = w.own.bodies.read.all().find((q) => q.key === 1);
  return { cold: +m.g.cold.toFixed(2), hurt: +Object.values(m.wounds).reduce((a, b) => a + b, 0).toFixed(1), thirst: +m.g.thirst.toFixed(2), hunger: +m.g.hunger.toFixed(2), alive: m.alive, w };
};
export const cold = (x) => still(x).cold;
