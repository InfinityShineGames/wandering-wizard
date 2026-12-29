// 밟는다: 90kg 어른이 누운 18kg 아이를, 거꾸로 아이가 어른을, 길 위의 달걀 · 돌을. node scenes/K13/tread.mjs
import { live, all, man, body, bod, wounds, box } from '../laws/경우/lib.mjs';
const lie = (a, b) => { const w = live([], { people: [man(1, [0, 0, -2], { body, kg: a, tall: a < 30 ? 1.05 : 1.8 }), man(2, [0, 0, 0], { body, kg: b, tall: b < 30 ? 1.05 : 1.8, at: { pose: 'lie', p: [0, 0, 0], dir: [1, 0] } })], plans: { 1: [[{ act: { do: 'go', path: [[0, 0, 0], [0, 0, 2]], pace: 0.3 } }]] } }); w.run(12); console.log(`${a}kg 이 누운 ${b}kg 을 걸어 넘는다: 간 데 ${w.at(1)[2].toFixed(2)}`, JSON.stringify(wounds(w, 2)), '앓음', bod(w, 2).sick.toFixed(1)); };
for (const [a, b] of [[90, 18], [60, 18], [30, 18], [18, 90], [90, 63], [150, 63]]) lie(a, b);
const row = (kind, kg, x = {}) => { const w = live(Array.from({ length: 21 }, (_, i) => ({ kind, at: { p: [((i % 3) - 1) * 0.07, 0, -1.4 + Math.floor(i / 3) * 0.4] } })), { ...x, people: [man(1, [0, 0, -2], { body, kg, tall: kg < 30 ? 1.05 : 1.8 })], plans: { 1: [[{ act: { do: 'go', path: [[0, 0, 0], [0, 0, 2]], pace: 0.3 } }]] } }); w.run(12); const L = all(w, kind); console.log(`${kg}kg 이 ${kind} 스물하나가 깔린 길을 걷는다: 성한 것`, L.filter((o) => !Object.keys(o.marks ?? {}).some((m) => m !== 'worn')).length); };
row('달걀', 90); row('달걀', 18); row('조약돌', 90, { kinds: { 조약돌: box('돌', [0.025, 0.025, 0.025]) } });
row('딴알', 90, { kinds: { 딴알: box('나무', [0.025, 0.025, 0.025]) } });
