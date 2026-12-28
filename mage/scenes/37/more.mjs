import { pair, K, B } from './pair.mjs';
import { rest } from '../../engine/test/kit.js';
const P = (x, y = 0, z = 0) => ({ at: { p: [x, y, z] } }), br = { kind: '나뭇가지' }, E = { s: { burnt: 0.8 } };
const f = (...k) => (v) => k.map((n) => n + ' ' + v.things.filter((o) => o.like === n).map((o) => JSON.stringify(o.look ?? {}) ).join('+')).join(' | ');
// 숯이 된 뒤에(빛 1) 마른 가지를 곁에 옮긴다
for (const [d, wet] of [[0.12, 0], [0.2, 0], [0.3, 0], [0.5, 0], [0.12, 1]]) {
  const w = pair(`숯(빛 1)이 된 뒤 ${d}m 에 ${wet ? '젖은' : '마른'} 가지`, [{ ...br, ...P(0) }, { ...br, ...P(5) }], [E, wet ? { s: { wet: 1 } } : {}], { lit: [['나뭇가지', 0]], sec: 300, step: 100, show: () => '' });
  const o = w.T.all().filter((q) => q.kind === '나뭇가지' && !w.own.fire.read.of(q.k))[0], id = o.k; console.log('    옮기는 것', JSON.stringify({ s: o.s, at: o.at }).slice(0, 120)); w.bench.sub.submit([['things.move', o.k, o.n, o.at, { p: [d, 0, 0], q: [0, 0, 0, 1] }]], 0);
  let t = 0, at = null; const heat = []; for (; t < 6900 && !at; t += 30) { w.run(30); if (w.own.fire.read.of(id)) at = t + 30; if (t % 1200 === 0) heat.push(Math.round(w.T.of(id)?.s.heat ?? 0)); }
  console.log('    붙은 때', at ?? '7200초 안에 안 붙음', '온도', heat.join(' '));
}
// 물에 젖어 꺼진 숯과 재에 덮인 숯의 겉모습
{ const w = pair('숯 위에 물 2kg 붓기', [{ ...br, ...P(0) }, { kind: '양동이', ...P(3) }, { kind: '개울물', n: 2, at: { in: 1 } }], [E, {}, {}], { lit: [['나뭇가지', 0]], sec: 300, step: 100, show: () => '' });
  const o = w.T.all().find((q) => q.kind === '개울물'); try { w.bench.sub.submit([['things.move', o.k, o.n, o.at, { p: [0, 0.1, 0], q: [0, 0, 0, 1] }]], 0); } catch (e) { console.log('옮기기', e.message.slice(0, 120)); }
  for (let i = 0; i < 6; i++) { w.log[1].length = 0; w.run(i ? 1200 : 200); const v = w.log[1].findLast((q) => q.things); console.log('    부은 뒤', JSON.stringify(v?.things.filter((o) => o.like === '나뭇가지').map((o) => o.look)), '참 타는 것', w.own.fire.read.all().length); } }
for (const sky of ['비', '맑음']) try { pair('옷, 하늘 ' + sky, [{ kind: '옷', ...P(0) }], [{}], { sky, sec: 7200, step: 600, show: f('옷') }); } catch (e) { console.log(sky, e.message.slice(0, 150)); }
