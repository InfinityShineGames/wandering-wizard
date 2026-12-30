// 검토 85 · 묻는다의 새 짝. node scenes/85/coats.mjs
import { live, all, box, man, body } from '../laws/경우/lib.mjs';
const BOWL = (mat, a, h) => ({ mat, parts: [{ block: [0, 0.005, 0], h: [a, 0.005, a] }, ...[1, -1].flatMap((s) => [{ block: [s * (a - 0.005), h, 0], h: [0.005, h, a] }, { block: [0, h, s * (a - 0.005)], h: [a - 0.01, h, 0.005] }])], holds: 4000 * a * a * h * 2 * 0.95, opens: 1 });
const K = { 통: BOWL('돌', 0.15, 0.1), 돌판: box('돌', [0.5, 0.02, 0.5]), 덩이: box('돌', [0.05, 0.05, 0.05]) };
const on = (w, k) => w.T.all().filter((o) => o.at.smear === k).map((o) => o.kind + (1000 * w.T.kg(o.k)).toFixed(2) + 'g').join(' ') || '0';
const up = [{ kind: '돌판', at: { p: [0, 0, 0] } }], run = (n, L, S, sec = 200) => { const w = live(L, { kinds: K, plans: {}, S }); try { w.run(sec); } catch (e) { return console.log(n, "섬", e.message.slice(0, 160)); } console.log(n, '| 덩이', all(w, '덩이').map((o) => on(w, o.k)).join(' , '), '| 통', all(w, '통').map((o) => on(w, o.k)).join()); };
for (const wet of [1.5]) { run(`젖은 흙 3kg(젖음 ${wet}) 통에 담고 덩이도 담음`, [{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '흙', n: 3, at: { in: 0 } }, { kind: '덩이', at: { in: 0 } }], [{}, { wet }]); run(`같은 것을 돌판에 쌓고 덩이를 얹음`, [...up, { kind: '흙', n: 3, at: { p: [0, 0.0401, 0] } }, { kind: '덩이', at: { p: [0, 0.3, 0] } }], [{}, { wet }]); }
for (const wet of [0.6, 1]) run(`밀가루 3kg(젖음 ${wet}) 통`, [{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '밀', n: 3, at: { in: 0 } }, { kind: '덩이', at: { in: 0 } }], [{}, { wet, fine: 126700 }]);
run('맹물만 든 통의 덩이', [{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '물', n: 3, at: { in: 0 } }, { kind: '덩이', at: { in: 0 } }], []);
run('마른 흙 통의 덩이', [{ kind: '통', at: { p: [0, 0, 0] } }, { kind: '흙', n: 3, at: { in: 0 } }, { kind: '덩이', at: { in: 0 } }], []);
