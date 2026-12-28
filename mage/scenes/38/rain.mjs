import { world, man, rest } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook');
const w = world([man(1, [1.6, 0, 1.6], { body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0, cold: 0 } })], [], { 1: Array.from({ length: 80 }, () => [rest(360)]) }, { look: 1, ground: ground(), more: wild('비', { kinds: K.kinds, truth: B.kinds, top: { first: [] } }) });
for (let i = 0; i < 3; i++) { w.run(3600); const b = w.T.all().find((o) => o.kind === '사람'); console.log(i + 1, JSON.stringify(b?.s), w.own.sky?.read.rain?.(), JSON.stringify(w.own.bodies?.read.all?.()[0]?.g)); }
