// R14 · 누운 몸과 같은 크기의 살덩이에 같은 무게를 얹는다. 돌 · 흙 · 물. node scenes/R14/body.mjs
import { live, all, man, body, box } from '../laws/경우/lib.mjs';
const stone = (kg) => ((b) => ((b.parts[0].fill = kg / (0.027 * 2600)), b))(structuredClone(box('돌', [0.15, 0.15, 0.15]))), rest = { plans: { 1: [[{ act: { do: 'rest' }, for: 9999 }]] } };
for (const what of ['짐', '흙', '판흙']) for (const kg of [2, 20, 63, 200, 600]) {
  const w = live(what === '판흙' ? [{ kind: '판', at: { p: [0, 0.3, 0] } }, { kind: '흙', n: kg, at: { p: [0, 0.33, 0] } }] : [{ kind: what, ...(what === '흙' ? { n: kg } : {}), at: { p: [0, 0.3, 0] } }], { kinds: { 짐: stone(kg), 판: box('나무', [0.2, 0.01, 0.2]) }, people: [man(1, [0, 0, 0], { body, at: { pose: 'lie' } })], ...rest });
  w.run(1); const L = [w.T.all().filter((o) => ['짐', '흙', '판'].includes(o.kind)).map((o) => [o.kind, +o.n.toFixed(2), JSON.stringify(o.at)].join())]; w.run(30);
  const k = w.k(1), b = w.bench.own.bodies.read.of(k);
  console.log(what, kg, 'kg 다침', JSON.stringify(b.wounds), '앓음', b.sick, '누름', w.bench.from.burden(k).toFixed(1), w.T.all().filter((o) => ['짐', '흙', '판'].includes(o.kind)).map((o) => [o.kind, +o.n.toFixed(2), JSON.stringify(o.at)].join()).join(' '), '몸', JSON.stringify(w.T.boxes(k, 31).map((x) => [x.c, x.e])[0]), 'hard', w.bench.from.hard(k));
}
