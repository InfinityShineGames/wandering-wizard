// 검토 85 · 누른다의 새 짝. 저울 판(돌 다리 둘에 걸친 널이 아니라 넓은 판 하나)이 밑을 누르는 무게를 잰다. node scenes/85/weigh.mjs
import { live, all, box, man, body, wounds } from '../laws/경우/lib.mjs';
const BOWL = (mat, a, h) => ({ mat, parts: [{ block: [0, 0.005, 0], h: [a, 0.005, a] }, ...[1, -1].flatMap((s) => [{ block: [s * (a - 0.005), h, 0], h: [0.005, h, a] }, { block: [0, h, s * (a - 0.005)], h: [a - 0.01, h, 0.005] }])], holds: 4000 * a * a * h * 2 * 0.95, opens: 1 });
const K = { 판: box('나무', [0.8, 0.02, 0.8]), 작은판: box('나무', [0.1, 0.02, 0.1]), 받침: box('돌', [0.3, 0.1, 0.3]), 짐: box('돌', [0.1, 0.1, 0.1]), 통: BOWL('나무', 0.2, 0.2) };
const f = (x) => x?.toFixed(2);
const run = (n, first, sec = 30, kinds = K) => { const w = live(first, { kinds, plans: {} }); try { w.run(sec); } catch (e) { return console.log(n, '섬', e.message.slice(0, 200)); } const F = w.bench.from;
  console.log(n, '|', all(w, '받침').concat(all(w, '판'), all(w, '작은판'), all(w, '통')).map((o) => `${o.kind} 제 무게 ${f(F.mass(o.k))} 얹힌 것 ${f(F.burden(o.k))}`).join(' · '), '| 남은', w.T.all().filter((o) => ['흙', '물', '밀', '뒷거름'].includes(o.kind) && o.at.smear === undefined).map((o) => o.kind + f(o.n) + ' ' + JSON.stringify(o.at.p?.map((v) => +v.toFixed(2)) ?? o.at)).join(' '), w.even ? 'even ' + w.even().toExponential(1) : ''); };
const base = [{ kind: '받침', at: { p: [0, 0, 0] } }, { kind: '판', at: { p: [0, 0.2001, 0] } }], y = 0.2402;
for (const kg of [5, 50, 300]) run(`흙 ${kg}kg을 넓은 판에`, [...base, { kind: '흙', n: kg, at: { p: [0, y, 0] } }]);
run('흙 25 + 25 나란히(40cm 사이)', [...base, { kind: '흙', n: 25, at: { p: [-0.4, y, 0] } }, { kind: '흙', n: 25, at: { p: [0.4, y, 0] } }]);
run('흙 25 + 25 겹치게(20cm 사이)', [...base, { kind: '흙', n: 25, at: { p: [-0.1, y, 0] } }, { kind: '뒷거름', n: 25, at: { p: [0.1, y, 0] } }]);
for (const kind of ['밀', '재', '뒷거름']) run(`${kind} 50kg`, [...base, { kind, n: 50, at: { p: [0, y, 0] } }]);
run('흙 50kg을 좁은 판에', [{ kind: '작은판', at: { p: [0, 0, 0] } }, { kind: '흙', n: 50, at: { p: [0, 0.0401, 0] } }]);
run('흙 2kg을 좁은 판에', [{ kind: '작은판', at: { p: [0, 0, 0] } }, { kind: '흙', n: 2, at: { p: [0, 0.0401, 0] } }]);
run('빈 통', [...base, { kind: '통', at: { p: [0, y, 0] } }]);
for (const [kind, kg] of [['물', 20], ['흙', 20], ['물', 5]]) run(`통에 ${kind} ${kg}kg`, [...base, { kind: '통', at: { p: [0, y, 0] } }, { kind, n: kg, at: { in: 2 } }]);
run('통의 물 20kg에 돌', [...base, { kind: '통', at: { p: [0, y, 0] } }, { kind: '물', n: 20, at: { in: 2 } }, { kind: '짐', at: { in: 2 } }]);
run('판 위에 바로 쏟은 물 20kg', [...base, { kind: '물', n: 20, at: { p: [0, y, 0] } }], 5);
run('흙무더기 위에 돌(판 위)', [...base, { kind: '흙', n: 50, at: { p: [0, y, 0] } }, { kind: '짐', at: { p: [0, y + 0.6, 0] } }]);
const E = [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]].map(([x, z]) => ({ kind: '달걀', at: { p: [x, 0, z] } }));
for (const [n, L] of [['빈 통', []], ['물 20kg', [{ kind: '물', n: 20, at: { in: 5 } }]], ['흙 20kg', [{ kind: '흙', n: 20, at: { in: 5 } }]]]) for (const when of ['처음부터', '나중에 부음']) { const w = live([...E, { kind: '판', at: { p: [0, 0.0541, 0] } }, { kind: '통', at: { p: [0, 0.0942, 0] } }, ...(when === '처음부터' ? L : [])], { kinds: { ...K, 판: box('나무', [0.2, 0.02, 0.2]) }, plans: {} }); w.run(2); if (when !== '처음부터') for (const o of L) w.own.things.do.gain({ kind: o.kind, n: o.n, s: {} }, { in: all(w, '통')[0].k }, 999); else { const o = all(w, '통')[0]; w.bench.sub.submit([['things.move', o.k, o.n, o.at, { ...o.at, p: [0.004, o.at.p[1], 0] }]]); } w.run(60); console.log('달걀 넷 위 통에', n, when, '성한 알', all(w, '달걀').filter((o) => !Object.keys(o.marks ?? {}).some((m) => m !== 'worn')).length); }
