// 검토 84 · 땀의 기름은 흙이라는 종류가 있어야 남나. node scenes/84/oil.mjs
import { world, man, rest, kinds } from '../../engine/test/kit.js';
import { load } from '../../engine/0-land/load.js';
const { known: K, truth: B } = load('brook');
for (const [n, k] of [['흙 종류 없음', {}], ['흙 종류 있음', { 흙: K.kinds.흙 }]]) {
  const w = world([man(1, [0, 0, 0], { body: { heat: 60, hunger: 10, thirst: 10 } })], [], { 1: [[rest(99999)]] }, { more: { kinds: k, truth: k.흙 ? { 흙: B.kinds.흙 } : {}, sky: { air: { day: 38, night: 38 } } } });
  const f = () => w.bench.from.flesh.now(w.k(1)).A.store, a = f(); w.run(3600);
  console.log(n, '| 땅의 재질', w.land?.truth?.ground?.mat ?? '-', '| 묻은 것', w.T.all().filter((o) => o.at.smear === w.k(1)).map((o) => o.kind + (1000 * o.n).toFixed(1) + 'g ' + JSON.stringify(w.T.made(o.k ? o : o))).join() || '0', '| 땀 젖음', (w.T.of(w.k(1)).s.wet ?? 0).toFixed(2), '| 기름', (1000 * (f() - a)).toFixed(1) + 'g');
}
