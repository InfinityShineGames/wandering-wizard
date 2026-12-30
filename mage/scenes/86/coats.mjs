// 검토 86 · 젖음이 1을 넘는 것의 새 짝(85-3). node scenes/86/coats.mjs
import { live, all, box, tub } from '../laws/경우/lib.mjs';
const K = { 나무통: { mat: '나무', parts: tub([0.15, 0.1, 0.15], 0.01) }, 천자루: { mat: '천', parts: tub([0.15, 0.1, 0.15], 0.003) }, 덩이: box('돌', [0.05, 0.05, 0.05]) };
for (const [kind, n, wet, pot] of [['흙', 3, 1.5, '나무통'], ['흙', 3, 1.5, '천자루'], ['흙', 0.2, 3, '나무통'], ['흙', 6, 2.5, '나무통'], ['뒷거름', 2, 1.5, '나무통'], ['밀', 3, 1.3, '나무통'], ['재', 1, 2, '나무통'], ['흙', 3, 1.0001, '나무통']]) {
  const w = live([{ kind: pot, at: { p: [0, 0, 0] } }, { kind, n, at: { in: 0 } }, { kind: '덩이', at: { in: 0 } }], { kinds: K, plans: {}, S: [{}, { wet }] });
  let r = '산다'; try { w.run(600); } catch (e) { r = '섬 ' + e.message.slice(0, 160); }
  console.log(kind, n + 'kg 젖음', wet, pot, r, '| 남은 어긋남', w.even().toExponential(1), '| 지금 젖음', all(w, kind).filter((o) => o.at.smear === undefined).map((o) => (o.s.wet ?? 0).toFixed(2)).join(), '| 물', all(w, '물').reduce((s, o) => s + o.n, 0).toFixed(2));
}
