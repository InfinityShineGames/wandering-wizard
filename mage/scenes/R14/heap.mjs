// R14 · 흙을 물건 곁과 위에 쏟는다. 곁의 것이 밀려나거나 떠는지. node scenes/R14/heap.mjs
import { live, all, box, rod } from '../laws/경우/lib.mjs';
const K = { 돌: box('돌', [0.05, 0.05, 0.05]), 말뚝: box('나무', [0.03, 0.5, 0.03]), 판: box('나무', [0.6, 0.015, 0.15]), 다리: box('돌', [0.05, 0.1, 0.15]), 비탈: box('나무', [0.5, 0.02, 0.3]) };
const show = (n, first, sec = 90) => { const w = live(first, { kinds: K }); let mv = 0; const go = () => w.T.all().filter((o) => o.at.way).length; for (let i = 0; i < sec; i++) { w.run(1); mv += go() ? 1 : 0; } console.log(n, '| 움직인 초', mv, '|', w.T.all().filter((o) => o.at.smear === undefined).map((o) => o.kind + (+o.n.toFixed(2)) + (o.marks ? JSON.stringify(o.marks) : '') + ' ' + w.T.at(o.k, w.own.time.read.now()).p.map((v) => v.toFixed(3))).join(' / ')); };
for (const n of [0.5, 5, 50]) for (const x of [0, 0.08]) show(`흙 ${n}kg 을 돌에서 ${x}m`, [{ kind: '돌', at: { p: [0, 0, 0] } }, { kind: '흙', n, at: { p: [x, 0.3, 0] } }]);
for (const n of [5, 100]) show(`흙 ${n}kg 을 선 말뚝 곁`, [{ kind: '말뚝', at: { p: [0, 0, 0] } }, { kind: '흙', n, at: { p: [0.1, 0, 0] } }]);
const bridge = (top) => [{ kind: '다리', at: { p: [-0.5, 0, 0] } }, { kind: '다리', at: { p: [0.5, 0, 0] } }, { kind: '판', at: { p: [0, 0.2, 0] } }, top];
for (const n of [5, 100, 400, 1500]) show(`두 돌에 걸친 널 위 흙 ${n}kg`, bridge({ kind: '흙', n, at: { p: [0, 0.23, 0] } }));
for (const a of [10, 30, 50]) { const r = (a * Math.PI) / 360; show(`${a}도 기운 널 위 흙 5kg`, [{ kind: '비탈', at: { p: [0, 0.5 * Math.sin(2 * r) , 0], q: [0, 0, Math.sin(r), Math.cos(r)] } }, { kind: '흙', n: 5, at: { p: [0, 0.5 * Math.sin(2 * r) + 0.06, 0] } }]); }
show('흙무더기 위 돌', [{ kind: '흙', n: 100, at: { p: [0, 0, 0] } }, { kind: '돌', at: { p: [0, 0.5, 0] } }]);
