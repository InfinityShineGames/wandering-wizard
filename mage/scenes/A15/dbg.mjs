import { scene } from '../../engine/test/kit4.js';
for (const r of [1.8, 2.4, 1.3, 1]) {
  const h = 0.3, W = (p, q) => ({ block: p, h: q }), 상자 = { mat: '돌', parts: [W([0, 2 * h + 0.05, 0], [r + 0.05, 0.05, r + 0.05]), W([0, h, r], [r, h, 0.05]), W([0, h, -r], [r, h, 0.05]), W([r, h, 0], [0.05, h, r]), W([-r, h, 0], [0.05, h, r])] },
    w = scene([{ kind: '상자', at: { p: [0, 0, 0] } }], { more: { kinds: { 상자 } } });
  w.run(5);
  for (const v of w.bench.from.cells.all()) console.log(r, v.k, 'n', v.C.length, 'gap', v.gap, 'side', v.side, 'lid', v.lid, 'D', JSON.stringify(v.D), 'holds', v.holds, JSON.stringify(v.L), 'mouth', v.mouths.length, JSON.stringify(v.mouths.slice(0, 3)));
}
