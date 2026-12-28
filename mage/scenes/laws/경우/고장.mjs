// 경우를 돌리다 만난 고장. 본 엔진에서 세계가 멈춘다
import { live, go, box, rod, man, body, bod, wounds } from './lib.mjs';
go({
  // 땅에 안 박은 2.4m 나무벽이 8m/s 바람에 넘어지며 앉은 아이를 땅 끝 밖으로 민다
  땅끝사람: () => { const w = live([{ kind: '벽z', at: { p: [-0.6, 0, 0] } }, { kind: '장작', at: { p: [0.2, 0, 0.4] } }], { wind: 8, kinds: { 벽z: box('나무', [0.05, 1.2, 1.5]), 장작: rod('나무', 0.5, 0.04) }, light: [['장작', 0]], people: [man(1, [0.2, 0, 0], { body, kg: 18, tall: 1.05, age: 5, at: { pose: 'sit', p: [0.2, 0, 0], dir: [0, 1] } })] }), k = w.k(1), L = []; for (let t = 1; t <= 120; t++) { try { w.run(1); } catch (e) { return { L, 멈춘초: t, 까닭: String(e).slice(0, 80), 자리: String(e.stack).match(/2-law\/\w+\.js:\d+/)?.[0] }; } const p = w.at(1); if (!L.length || Math.abs(L.at(-1)[1] - p[0]) > 0.01) L.push([t, p[0], p[1]]); } return { L, 멈춤: '없음' }; },
});
