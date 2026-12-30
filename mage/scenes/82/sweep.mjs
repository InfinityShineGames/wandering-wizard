// 남 곁의 불을 옮기는 장면을 불의 자리를 조금씩 흔들어 여럿 돌린다. 한 번의 값은 우연이 크다. node scenes/82/sweep.mjs [몇 번] [불의 거리 m]
import { yard } from '../tmp/kit.mjs';
const [K = '8', X = '0.3'] = process.argv.slice(2), R = { act: { do: 'rest', bear: 100 }, for: 1e5 }, r = (s) => ((v) => v - Math.floor(v))(Math.sin(s * 127.1) * 43758.5);
export const care = ({ n = 1, x = +X, s = 0, dead, stay, sec = 120, wait = 0, like = 75, 인정 = 0.8 }) => {
  const jig = (i) => (r(s * 31 + i + 1) - 0.5) * 0.16, at = n === 3 ? [[x, -1.5], [x + 0.1, -1.3], [-x, -1.5]] : Array.from({ length: n }, (_, i) => [x + (i % 2) * 0.1, n === 1 ? -1.5 : -1.9 + i * 0.09]);
  const w = yard({ n: 6, food: ['익은 마'], H: 0, h: 10, x: 60, force: { 2: [[R]], ...(stay ? { 1: [[R]] } : {}) }, who: [{ face: 0, at: {}, p: [0, 0, 0], home: 0, nature: { 인정 }, likes: { 1: like }, body: { hunger: 20, thirst: 5, tired: 0, sleepy: 0 } }, { face: 1, at: { pose: 'sit' }, p: [0, 0, -1.5], home: 0, age: 30, body: { hunger: 5, thirst: 5, tired: 40, sleepy: 40 } }], more: at.map(([a, z], i) => ({ kind: '나뭇가지', at: { p: [a + jig(2 * i), 0, z + jig(2 * i + 1)] } })) });
  const now = () => w.own.time.read.now(), th = w.own.things.read;
  if (dead) w.bench.sub.submit([['bodies.die', w.k(2), now(), 'breath']], w.k(2));
  if (wait) w.run(wait);
  for (const b of th.all().filter((o) => o.kind === '나뭇가지')) { w.own.things.do.turn(b.k, { heat: 500 }); w.own.fire.do.light({ k: b.k, t: now() }); }
  w.run(1 + sec);
  const top = (k) => Math.round(Math.max(0, ...Object.values(w.own.bodies.read.of(k).wounds)));
  return { me: top(w.k(1)), him: top(w.k(2)), /* 불붙인 가지에 손댄 것만. 제가 덮을 양동이를 집는 것은 남의 불과 상관없다 */ grips: w.did(1).filter((d) => d.how === 'grip' && d.act.what.like === '나뭇가지').length, lays: w.did(1).filter((d) => d.how === 'lay' && !d.no).length };
};
if (process.argv[1].endsWith('sweep.mjs')) for (const o of [{ n: 1 }, { n: 3 }, { n: 10 }, { n: 1, dead: 1 }, { n: 10, dead: 1 }, { n: 1, dead: 1, wait: 40 }, { n: 10, dead: 1, wait: 40 }, { n: 1, x: 1.2 }, { n: 1, like: 0, 인정: 0 }, { n: 1, like: 0, 인정: 0, x: 0.6 }, { n: 1, x: 0.6 }, { n: 1, stay: 1 }, { n: 3, stay: 1 }, { n: 10, stay: 1 }]) {
  const L = Array.from({ length: +K }, (_, s) => care({ ...o, s })), avg = (k) => (L.reduce((a, q) => a + q[k], 0) / L.length).toFixed(1);
  console.log(JSON.stringify(o), '나', avg('me'), L.map((q) => q.me).join(), '| 그이', avg('him'), L.map((q) => q.him).join(), '| 쥠', avg('grips'), '놓음', avg('lays'));
}
