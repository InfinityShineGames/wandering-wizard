// 젖은 것이 상하면
import { load } from '../../engine/0-land/load.js';
import { world } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
const { known: K, truth: B } = load('brook');
for (const wet of [0, 1]) for (const kind of ['억새', '마']) {
  const w = world([], [{ kind, n: 4, at: { p: [0, 0, 0] } }], {}, { ground: ground(), more: wild(null, { kinds: K.kinds, truth: B.kinds, top: { mats: B.mats, first: [{ s: { rot: 0.9999, ...(wet ? { wet } : {}) } }], turns: B.turns, why: { ...B.why }, start: 36000 - 60 } }) }), T = w.bench.own.things.read;
  const a = T.kg(T.all()[0].k); w.run(3700); console.log(kind, '젖음', wet, a.toFixed(3) + 'kg →', T.all().map((x) => x.kind + ' ' + x.n.toFixed(3) + ' 젖음 ' + (x.s.wet ?? 0).toFixed(2) + ' ' + T.kg(x.k).toFixed(3) + 'kg').join());
}
