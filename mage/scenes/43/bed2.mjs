import { world, man, rest } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook'), W = wild(null, { kinds: { 침대: K.kinds.침대 }, truth: B.kinds, mats: B.mats });
for (const h of [0.41, 0.51]) { const w = world([man(1, [0, h, 0], { at: { pose: 'lie' }, body: { hunger: 10, thirst: 10, tired: 60, sleepy: 80, gut: 0, cold: 0 } })], [{ kind: '침대', at: { p: [0, 0, 0] } }], { 1: [[rest(8 * 3600)]] }, { ground: ground(), more: { ...W, top: { ...W.top, start: 22 * 3600 } } }); w.run(60); const u = w.bench.from.under.of(w.k(1)); console.log('놓은 높이', h, 'pose', w.T.pose(w.k(1)), 'at', w.at(1), 'share', u?.share, 'y', u?.y, 'soft', u?.soft); }
