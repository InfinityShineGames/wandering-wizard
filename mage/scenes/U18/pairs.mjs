// 판단 없는 몸이 뜨거운 것 위에 있게 되면. 온도 · 자세 · 쥔 양동이 · 사이의 재 두께를 바꾼다. node scenes/U18/pairs.mjs
import { man, rest, grip } from '../../engine/test/kit.js';
import { scene } from '../../engine/test/kit4.js';
const box = (mat, h) => ({ mat, parts: [{ block: [0, h[1], 0], h }] }),
  thick = [0.01, 0.03, 0.1],
  kinds = { 판돌: box('돌', [0.5, 0.05, 0.5]), 통: box('나무', [0.12, 0.12, 0.12]), ...Object.fromEntries(thick.map((h) => ['재' + h, box('재', [0.5, h / 2, 0.5])])) };
const run = (T, pose, { pail = 0, ash = 0, sec = 60 } = {}) => {
  const y = 0.1 + ash,
    w = scene([{ kind: '판돌', at: { p: [0, 0, 0] } }, ...(ash ? [{ kind: '재' + ash, at: { p: [0, 0.1, 0] } }] : []), ...(pail ? [{ kind: '통', at: { p: [0.1, y, 0.4] } }] : [])], { sky: '맑음', people: [man(1, [0, y, 0], { body: { hunger: 20, thirst: 20, tired: 20, sleepy: 8, gut: 0 }, at: { p: [0, y, 0], dir: [0, 1], pose } })], plans: { 1: [[rest(1), ...(pail ? [grip([0.1, y, 0.4], '통')] : []), rest(1e6)]] }, more: { kinds } }),
    k = w.find('판돌').k, me = w.k(1), now = () => w.own.time.read.now(), at = () => w.own.things.read.at(me, now()).p;
  w.run(4);
  w.own.things.do.turn(k, { heat: T - (w.T.of(k).s.heat ?? 0) });
  const o = w.T.of(k), p0 = at();
  w.bench.sub.submit([['things.move', o.k, o.n, o.at, { ...o.at }]], 0);
  let off = null;
  for (let s = 1; s <= sec; s++) { w.run(1); if (off === null && Math.hypot(at()[0] - p0[0], at()[2] - p0[2]) > 0.3) off = s; }
  const b = w.own.bodies.read.of(me);
  return `${off === null ? '안 물러남' : off + '초'} 상처 ${Object.values(b.wounds).reduce((s, v) => s + v, 0).toFixed(3)} 쥔 것 ${w.T.held(me).length}`;
};
const t = (f) => { try { return f(); } catch (e) { return '멈춤 ' + e.message.slice(0, 100); } };
for (const T of [60, 100, 300, 600]) for (const pose of ['stand', 'sit', 'lie']) console.log(T, pose, '| 맨손', t(() => run(T, pose)), '| 양동이', t(() => run(T, pose, { pail: 1 })));
for (const ash of thick) console.log('재', ash, '600 lie |', t(() => run(600, 'lie', { ash, sec: 600 })));
