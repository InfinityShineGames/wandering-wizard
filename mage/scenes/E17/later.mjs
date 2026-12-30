// 검토 85 · 얹힌 무게가 나중에 늘 때 · 누운 몸 위의 무게. node scenes/85/later.mjs   ENG=<딴 engine>
import { live, all, box, man, body, wounds } from '../laws/경우/lib.mjs';
const BOWL = (mat, a, h) => ({ mat, parts: [{ block: [0, 0.005, 0], h: [a, 0.005, a] }, ...[1, -1].flatMap((s) => [{ block: [s * (a - 0.005), h, 0], h: [0.005, h, a] }, { block: [0, h, s * (a - 0.005)], h: [a - 0.01, h, 0.005] }])], holds: 4000 * a * a * h * 2 * 0.95, opens: 1 });
const K = { 판: box('나무', [0.2, 0.02, 0.2]), 통: BOWL('나무', 0.2, 0.2) }, stone = (kg) => ((b) => ((b.parts[0].fill = kg / (0.027 * 2600)), b))(structuredClone(box('돌', [0.15, 0.15, 0.15])));
const E = [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]].map(([x, z]) => ({ kind: '달걀', at: { p: [x, 0, z] } })), good = (w) => all(w, '달걀').filter((o) => !Object.keys(o.marks ?? {}).some((m) => m !== 'worn')).length;
for (const kind of ['물', '흙']) for (const how of ['곁의 것을 옮겨 부음', '판 위에 더 쌓음']) {
  const add = how[0] === '곁';
  const w = live([...E, { kind: '판', at: { p: [0, 0.0541, 0] } }, ...(add ? [{ kind: '통', at: { p: [0, 0.0942, 0] } }, { kind: '통', at: { p: [1, 0, 0] } }, { kind, n: 20, at: { in: 6 } }] : [{ kind: '흙', n: 1, at: { p: [0, 0.0942, 0] } }, { kind: '흙', n: 20, at: { p: [1, 0, 0] } }])], { kinds: K, plans: {} });
  w.run(5); const L = all(w, kind === '물' && add ? '물' : '흙').filter((o) => o.at.smear === undefined), o = L.sort((a, b) => b.n - a.n)[0], a = good(w);
  const to = add ? { in: all(w, '통').find((q) => w.T.at(q.k, w.own.time.read.now()).p[0] < 0.5).k } : { p: [0, 0.2, 0] };
  w.bench.sub.submit([['things.move', o.k, o.n, o.at, to]]); w.run(5); const b = good(w); w.run(60); const c = good(w), t = all(w, add ? '통' : '판').find((q) => Math.abs(w.T.at(q.k, w.own.time.read.now()).p[0]) < 0.5);
  if (t) w.bench.sub.submit([['things.move', t.k, t.n, t.at, { ...t.at, p: [0.004, t.at.p[1], 0] }]]); w.run(5); console.log(kind, how, '| 성한 알 앞', a, '5초 뒤', b, '65초 뒤', c, '그것을 4mm 밀면', good(w));
}
const lay = (n, first, kinds, people = [], tall = {}) => { try { const w = live(first, { kinds, people: [man(1, [0, 0, 0], { body, ...tall, at: { pose: 'lie', p: [0, 0, 0], dir: [1, 0] } }), ...people], plans: { 1: [[{ act: { do: 'rest' }, for: 9999 }]], 2: [[{ act: { do: 'rest' }, for: 9999 }]] } }); w.run(1); const o = w.T.all().find((q) => q.kind === first[0]?.kind && q.at.p && q.at.smear === undefined); if (o) w.bench.sub.submit([['things.move', o.k, o.n, o.at, { ...o.at, p: [0.01, o.at.p[1], 0] }]]); w.run(60); console.log('누운 몸 위', n, JSON.stringify(wounds(w, 1)), o && w.T.of(o.k) ? '얹힌 높이 ' + w.T.at(o.k, w.own.time.read.now()).p[1].toFixed(2) : ''); } catch (e) { console.log('누운 몸 위', n, '섬', e.message.slice(0, 160)); } };
for (const kg of [5, 20, 60, 120, 200]) lay('돌 ' + kg, [{ kind: '짐', at: { p: [0, 0.32, 0] } }], { 짐: stone(kg) });
for (const kg of [20, 120]) lay('흙 ' + kg, [{ kind: '흙', n: kg, at: { p: [0, 0.32, 0] } }], {});
lay('돌 60, 아이', [{ kind: '짐', at: { p: [0, 0.2, 0] } }], { 짐: stone(60) }, [], { tall: 1.1, kg: 20 });
