// A15: 봉한 돌 상자의 불. node scenes/A15/sealed.mjs
import { scene } from '../../engine/test/kit4.js';
for (const r of [0.45, 0.9, 1.8, 2.4]) {
  const h = 0.3, W = (p, q) => ({ block: p, h: q }), 상자 = { mat: '돌', parts: [W([0, 2 * h + 0.05, 0], [r + 0.05, 0.05, r + 0.05]), W([0, h, r], [r, h, 0.05]), W([0, h, -r], [r, h, 0.05]), W([r, h, 0], [0.05, h, r]), W([-r, h, 0], [0.05, h, r])] },
    w = scene([{ kind: '상자', at: { p: [0, 0, 0] } }, { kind: '가지', at: { p: [0, 0, 0] } }], { light: [['가지', 0]], more: { kinds: { 상자 } } }), out = [];
  for (let i = 0; i < 60; i++) { w.run(60); const f = w.fires()[0], F = w.bench.from, c = f && F.room.cell(f.p); if (i % 6 === 0) out.push(f ? `${i + 1}분 ${Math.round(f.W)}W${f.ember ? '숯' : ''} ${c ? c.V.toFixed(2) + '㎥ ' + c.gap.toFixed(2) : '한데'} o2 ${F.air(f.p).o2.toFixed(3)} T${Math.round(F.air(f.p).T)} 상자 ${JSON.stringify((({ V }) => V?.toFixed(2))(F.room.air(f) ?? {}))}` : '꺼짐'); }
  console.log(r, out.join(' | '));
}
