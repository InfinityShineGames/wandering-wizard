import { live, go, all, pos, box, rod, man, body, now, r, bod, ground } from '../laws/경우/lib.mjs';
const N = 32;
const RIVER = { rain: '물', waters: [{ kind: '물', top: -20, flows: [0, 0, 1], runs: Array.from({ length: N }, (_, j) => [j * N + 12, 8]) }] };
const STREAM = (q) => ({ ground: { stream: { q, slope: 0.002, rough: 0.04, plain: 0.07, m2: 1e6, keep: 5, lag: 0.02, bears: { deep: 1.15, fast: 0.8, both: 0.8 } } } });
go({
  개울의사람: () => [[-120, 6], [-70, 6], [-60, 12]].map(([deep, q]) => { const R = { ...RIVER }; const G = ground((x) => (Math.abs(x) < 2 ? deep : 0), (x) => (Math.abs(x) < 2 ? -deep - 20 : 0), R); const y = deep / 100; const w = live([{ kind: '통나무꼴', at: { p: [-0.5, -0.35, -5] } }], { g: G, kinds: { 통나무꼴: rod('나무', 1, 0.12) }, more: STREAM(q), people: [man(1, [0.25, y, -5], { body, kg: 18, tall: 1.05, age: 5 }), man(2, [1, y, -5], { body })] }); const o = all(w, '통나무꼴')[0]; const out = []; for (const t of [2, 4, 6, 60]) { try { w.run(t); } catch (e) { out.push(String(e).slice(0, 80)); break; } out.push([w.T.of(o.k) ? r(pos(w, o)[2], 3) : '떠남', r(w.at(1)[2], 3), r(w.at(2)[2], 3), r(w.at(1)[1], 3), r(w.at(2)[1], 3)]); } return { 바닥m: y, q, 물: w.own.ground.read.run(0.25, 0.25), 물깊이: w.own.ground.read.depth?.(0.25, 0.25), '[토막z, 아이z, 어른z, 아이y, 어른y]': out }; }),
});
