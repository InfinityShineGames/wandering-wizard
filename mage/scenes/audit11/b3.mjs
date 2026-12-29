import { live, go, all, pos, submit, box, rod, tub, man, body, now, r } from '../laws/경우/lib.mjs';
const kinds = { 턱: box('돌', [0.05, 0.1, 0.25]), 널: box('나무', [0.8, 0.0125, 0.1]), 생널: box('생나무', [0.8, 0.0125, 0.1]) };
const S0 = { 마름: {}, 젖음: { wet: 1 }, 반탐: { burnt: 0.5 }, 반벰: { work: { 'cut:0:0': 470 } } };
const bis = (f, lo, hi) => { if (!f(hi)) return '>' + hi; for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if (f(m)) hi = m; else lo = m; } return r(hi, 3); };
// 10kg 쇠 추를 널 가운데에 높이를 올려 가며 떨어뜨린다
const hit = (kind, s, H, kg = 10) => { const h = Math.cbrt(kg / 7800) / 2; const w = live([-0.775, 0.775].map((a) => ({ kind: '턱', at: { p: [a, 0, 0] } })).concat([{ kind, at: { p: [0, 0.2, 0] } }, { kind: '추', at: { p: [5, 0, 5] } }]), { S: [{}, {}, s], kinds: { ...kinds, 추: box('쇠', [h, h, h]) } }); w.run(2); const o = all(w, '추')[0]; submit(w, [['things.move', o.k, 1, o.at, { p: [0, 0.2251 + H, 0] }]]); w.run(4); return all(w, kind).length > 1; };
go({
  때림: () => ['널', '생널'].map((k) => [k, ...Object.entries(S0).map(([n, s]) => [n, '10kg 추 높이', bis((v) => hit(k, s, v), 0.005, 4)])]),
  널무게: () => Object.entries(S0).map(([n, s]) => { const w = live([{ kind: '널', at: { p: [0, 0, 0] } }], { S: [s], kinds }); return [n, w.T.kg(all(w, '널')[0].k)]; }),
  거듭때림: () => ['널', '생널'].map((k) => { const top = bis((v) => hit(k, {}, v), 0.005, 4); const h = Math.cbrt(10 / 7800) / 2; const w = live([-0.775, 0.775].map((a) => ({ kind: '턱', at: { p: [a, 0, 0] } })).concat([{ kind: k, at: { p: [0, 0.2, 0] } }, { kind: '추', at: { p: [5, 0, 5] } }]), { kinds: { ...kinds, 추: box('쇠', [h, h, h]) } }); w.run(2); let n = 0; for (; n < 100; n++) { const o = all(w, '추')[0]; submit(w, [['things.move', o.k, 1, o.at, { p: [0, 0.2251 + top * 0.86, 0] }]]); w.run(2); if (all(w, k).length > 1) break; const p = all(w, '추')[0]; submit(w, [['things.move', p.k, 1, p.at, { p: [5, 0, 5] }]]); w.run(1); } return { k, 한번m: top, '0.86배 거듭': n >= 100 ? '100번 멀쩡' : n + 1 + '번째 부러짐' }; }),
});
