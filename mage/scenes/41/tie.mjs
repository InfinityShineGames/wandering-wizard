// 1) 물이 남았을 때 「앞당겨 긷기」가 언제나 '할 것 없음'에 지나  2) 양동이 쥐어 보기가 왜 0인가  3) 물 0.4kg 을 0.5로 나눈 값
import { make } from '../../tools/raise.mjs';
import { lived } from './s.mjs';
import { world, man, rest } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
const R = make('brook', ['마', '구운 마', '개울물', '양동이']);
console.log('겪어 재기의 쥐기 양동이', JSON.stringify(R.hand({ like: '양동이' })), '크기', JSON.stringify(R.size('양동이')));
for (const y of [0, 0.1, R.size('양동이').h * 0.5]) for (const x of [0.5, 0.9]) {
  const w = world([man(1, [0, 0, 0], { dir: [1, 0], body: { gut: 0 } })], [{ kind: '양동이', at: { p: [x, 0, 0] } }], { 1: [[{ act: { do: 'join', how: 'grip', what: { p: [x, y, 0], like: '양동이' }, n: 1 }, for: 30 }, rest(1e7)]] }, { ground: ground(), more: wild(null, { kinds: R.K.kinds, truth: R.B.kinds, top: { start: 39600, turns: R.B.turns, why: { ...R.B.why } } }) });
  w.run(60); console.log('  쥐기 점 y', y.toFixed(3), 'x', x, w.bench.sense.near(w.k(1)).self.hands.map((h) => h.like));
}
for (const i of [2, 3, 4]) { const b = lived.body.find((r) => r.do === 'gulp' && r.b === i), t = b.l.find((x) => x.what === 'thirst'); console.log('물', lived.look[i].n, 'kg 있을 때 kg당 목마름', (t.rate * t.for) / 3600 / b.n); }
