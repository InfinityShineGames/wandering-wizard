// 틈을 두고 선 사람과 찬 돌벽. 살의 온도가 분마다 이어져 내려가야 한다. node scenes/C/gap.mjs [틈 m]
// 12-29: 틈을 사이에 둔 것을 열 분에 한 번만 풀게 했더니 아홉 분은 0.15도씩, 열째 분에 1.4도가 한꺼번에 내려갔다(32.15 → 30.74). 그래서 그 고침을 버렸다
const M = process.env.MAGE ?? new URL('../..', import.meta.url).pathname, { scene, quiet } = await import(M + '/engine/test/kit4.js');
const g = +(process.argv[2] ?? 0.01);
const w = scene([{ kind: '돌벽', at: { p: [0.17 + g + 0.05, 0, 0] } }], { sky: { wind: 0.5, air: { day: 0, night: 0 }, cover: 1 }, people: [quiet('가', [0, 0, 0])], more: { kinds: { 돌벽: { mat: '돌', parts: [{ block: [0, 0.85, 0], h: [0.05, 0.85, 0.3] }] } }, top: { first: [{ s: { heat: -15 } }] } } });
const b = w.k('가'), s = w.find('돌벽').k, L = [];
let was = w.T.of(b).s.heat, most = 0, least = 9;
for (let i = 1; i <= 25; i++) { w.run(60); const T = w.T.of(b).s.heat; most = Math.max(most, was - T); least = Math.min(least, was - T); L.push(`${i}분 살 ${T.toFixed(2)} (${(T - was).toFixed(2)}) 벽 ${w.T.of(s).s.heat.toFixed(2)}`); was = T; }
console.log(L.join('\n'));
console.log(`한 분에 내려간 것: 가장 많이 ${most.toFixed(2)}도, 가장 적게 ${least.toFixed(2)}도`);
