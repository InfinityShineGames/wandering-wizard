import { live, go, all, pos, box, rod, submit, now, r } from '../laws/경우/lib.mjs';
const kinds = { 들보: box('돌', [0.6, 0.06, 0.06]), 다리: box('돌', [0.08, 0.6, 0.08]) };
const hang = (rope, turns, kg, wet = 0) => { const h = Math.cbrt(kg / 7800) / 2; const w = live([{ kind: '다리', at: { p: [-0.5, 0, 0] } }, { kind: '다리', at: { p: [0.5, 0, 0] } }, { kind: '들보', at: { p: [0, 1.2, 0] } }, { kind: '추', at: { p: [0, 0.6, 0] } }, { kind: rope, at: { p: [2, 0, 2] } }], { S: [{}, {}, {}, {}, wet ? { wet } : {}], kinds: { ...kinds, 추: box('쇠', [h, h, h]) } });
  const b = all(w, '들보')[0], o = all(w, '추')[0], c = all(w, rope)[0];
  submit(w, [['joins.tie', { a: b.k, pa: [0, 0, 0], b: o.k, pb: [0, 2 * h, 0], by: { k: c.k, turns, pull: 5 }, firm: 1 }]]);
  let cap; try { cap = r(w.bench.from.built?.cap?.(w.own.joins.read.of(o.k)[0]) ?? w.bench.from.hold?.cap?.(w.own.joins.read.of(o.k)[0])); } catch (e) { cap = String(e).slice(0, 40); }
  const L = []; for (const t of [0.2, 0.3, 0.5, 1, 5, 60]) { w.run(t); L.push(all(w, '추').length ? r(pos(w, o)[1], 3) : '없음'); }
  return { 높이: L, 이음: w.own.joins.read.of(o.k).length, cap, 끈: w.T.of(c.k)?.marks };
};
const top = (rope, n, wet) => { let lo = 0.2, hi = 600; if (hang(rope, n, hi, wet).이음) return '>600'; for (let i = 0; i < 12; i++) { const m = Math.sqrt(lo * hi); if (hang(rope, n, m, wet).이음) lo = m; else hi = m; } return r(lo, 3); };
go({
  키: () => Object.keys(live([], {}).bench.from),
  감음: () => ['끈'].map((c) => [c, ...[0.5, 1, 2, 3].map((n) => [n, '마름kg', top(c, n, 0), '젖음kg', top(c, n, 1)])]),
  미끄러짐: () => { const t = top('끈', 1, 0); return { 버팀kg: t, '1.02배': hang('끈', 1, t * 1.02), '0.98배': hang('끈', 1, t * 0.98) }; },
});
