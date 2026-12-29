// 검토 84 · 84-1을 다시 깬다: 흙무더기가 정말 알 위에 얹혀 있나 · 대야에 담으면 누르나 · 누운 사람 위에서는. node scenes/84/press2.mjs
import { live, all, man, body, box, bod, wounds } from '../laws/경우/lib.mjs';
const E = [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]].map(([x, z]) => ({ kind: '달걀', at: { p: [x, 0, z] } })), H = 0.054;
const ok = (w) => all(w, '달걀').filter((o) => !Object.keys(o.marks ?? {}).some((m) => m !== 'worn')).length;
const stone = (kg) => ((b) => ((b.parts[0].fill = kg / (0.027 * 2600)), b))(structuredClone(box('돌', [0.15, 0.15, 0.15])));
const run = (top, kg) => {
  const y = H + 0.0101, n = E.length + 1, w = live([...E, { kind: '판', at: { p: [0, H + 1e-4, 0] } }, ...(top === '흙' || top === '흙+돌1kg' ? [{ kind: '흙', n: kg, at: { p: [0, y, 0] } }] : top === '담긴 흙' ? [{ kind: '함', at: { p: [0, y, 0] } }, { kind: '흙', n: kg, at: { in: n } }] : [])], { kinds: { 판: box('나무', [0.2, 0.005, 0.2]), 짐: stone(1), 함: { mat: '나무', parts: [{ block: [0, 0.005, 0], h: [0.15, 0.005, 0.15] }, ...[1, -1].flatMap((s) => [{ block: [s * 0.145, 0.2, 0], h: [0.005, 0.2, 0.15] }, { block: [0, 0.2, s * 0.145], h: [0.14, 0.2, 0.005] }])], holds: 40, opens: 1 } }, plans: {} });
  w.run(1); const o = w.T.all().find((q) => q.kind === (top === '담긴 흙' ? '함' : '흙') && q.at.p); w.bench.sub.submit([['things.move', o.k, o.n, o.at, { ...o.at, p: [0.004, o.at.p[1], 0] }]]); w.run(60);
  const h = all(w, '흙').filter((q) => q.at.smear === undefined).map((q) => q.n.toFixed(0) + 'kg 높이 ' + w.T.at(q.k, w.bench.own.time.read.now()).p[1].toFixed(3)).join();
  return `성한 알 ${ok(w)}/4, 흙 ${h}, 판이 밑을 누르는 무게 ${w.bench.from.weighs?.(all(w, '판')[0].k)?.toFixed(1)}kg`;
};
for (const [t, kg] of [['흙', 20], ['흙', 300], ['담긴 흙', 20], ['담긴 흙', 40]]) { try { console.log(t, kg + 'kg', run(t, kg)); } catch (e) { console.log(t, '멎음', e.stack.slice(0, 200)); } }
for (const [n, first] of [['돌 200kg', { kind: '짐', at: { p: [0, 0.4, 0] } }], ['흙 200kg', { kind: '흙', n: 200, at: { p: [0, 0.4, 0] } }]]) { try { const w = live([first], { kinds: { 짐: stone(200) }, people: [man(1, [0, 0, 0], { body, at: { pose: 'lie', p: [0, 0, 0], dir: [1, 0] } })], plans: { 1: [[{ act: { do: 'rest' }, for: 9999 }]] } }); w.run(1); const o = w.T.all().find((q) => q.kind === first.kind && q.at.p); if (o) w.bench.sub.submit([['things.move', o.k, o.n, o.at, { ...o.at, p: [0.01, o.at.p[1], 0] }]]); w.run(60); console.log('누운 사람 위', n, '다침', JSON.stringify(wounds(w, 1)), '얹힌 자리', o && w.T.at(o.k, w.bench.own.time.read.now()).p.map((x) => x.toFixed(2)).join()); } catch (e) { console.log(n, '멎음', e.stack.slice(0, 200)); } }
