// 던지기: 무게마다 세기마다 얼마나 멀리, 맞은 사람의 상처, 벽
import { world, man, rest, grip, force, go } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
const tot = (b) => JSON.stringify(Object.fromEntries(Object.entries(b.wounds).map(([k, v]) => [k, +v.toFixed(1)])));
const run = ({ kg, el, size = 1, d = 0, wall = 0, sec = 8, salt }) => {
  const r = Math.cbrt((3 * kg) / 4 / Math.PI / 2500) , K = { ...more.kinds, W: { mat: '돌', parts: [{ block: [0, r, 0], h: [r, r, r] }], fill: kg / (8 * r ** 3 * 2500) } };
  const P = [man(1, [0, 0, -6])]; if (d) P.push(man(2, [0, 0, -6 + d], { dir: [0, -1] }));
  const w = world(P, [{ kind: 'W', at: { p: [0, 0, -5.6] } }, ...(wall ? [{ kind: '벽', at: { p: [0, 0, -6 + wall] } }] : [])], { 1: [[grip([0, 0, -5.6], 'W'), force({ hand: 0 }, [0, el, 1], size, 1, { let: 1 }), rest(500)]], 2: [[rest(500)]] }, { more: { ...more, kinds: K }, salt });
  w.run(sec);
  return w;
};
for (const kg of [0.1, 0.3, 1, 2, 5, 10, 20]) for (const [el, size] of [[0.12, 1], [0.6, 1], [0.6, 0.3], [0, 0.05]]) {
  const w = run({ kg, el, size }), o = (w.show('W')[0]?.[1] ?? { lost: 1 });
  console.log(kg, 'el', el, 'size', size, 'dist', o.p ? (o.p[2] + 6).toFixed(2) : JSON.stringify(o), 'y', o.p?.[1]);
}
for (const kg of [0.1, 0.3, 1, 2, 5, 10]) console.log('맞음', kg, [1, 2, 3, 4, 6, 8, 10, 14].map((d) => { const w = run({ kg, el: 0.12, d }), b = w.own.bodies.read.of(w.k(2)), f = (w.log[2] ?? []).flatMap((v) => v.felt ?? []).find((f) => f.what === 'hit'); return d + ':' + (f ? f.n + f.where : '-') + (b.alive ? '' : 'X') + tot(b); }).join(' '));
for (const kg of [0.3, 2, 10, 20]) for (const wall of [0.7, 1, 2, 4]) { const w = run({ kg, el: 0.12, wall }), o = (w.show('W')[0]?.[1] ?? { lost: 1 }); console.log('벽', kg, wall, o.p ? (o.p[2] + 6).toFixed(2) : JSON.stringify(o), JSON.stringify(w.show('벽'))); }
