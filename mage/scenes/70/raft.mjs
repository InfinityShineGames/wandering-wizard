// 검토 70: 뗏목을 탄 사람이 땅의 끝을 넘는다. 세계가 선다
import { scene, ground } from '../../engine/test/kit4.js';
import { man, rest } from '../../engine/test/kit.js';
const RIVER = { rain: '물', waters: [{ kind: '물', top: -20, flows: [0, 0, 1], runs: Array.from({ length: 32 }, (_, j) => [j * 32 + 18, 8]) }] },
  STREAM = { ground: { stream: { q: 3, slope: 0.0004, rough: 0.04, plain: 0.07, m2: 1e6, keep: 5, lag: 0.02, bears: { deep: 1.15, fast: 0.8, both: 0.8 } } } },
  river = ground((x) => (x > 1 && x < 5 ? -150 : 0), (x) => (x > 1 && x < 5 ? 130 : 0), RIVER),
  kinds = { 뗏목: { mat: '나무', parts: [{ block: [0, 0.15, 0], h: [1.0, 0.15, 1.2] }] } };
for (const alive of [1, 0]) {
  const w = scene([{ kind: '뗏목', at: { p: [3, -0.4, 0] } }], { ground: river, more: { ...STREAM, kinds }, people: [man(1, [-3, 0, 0])], plans: { 1: [[rest(1e6)]] } }),
    b = w.find('뗏목').k, k = w.k(1);
  w.bench.sub.submit([['things.move', k, 1, w.T.of(k).at, { on: b, p: [0, 0.3, 0] }]], 0);
  if (!alive) w.bench.sub.submit([['bodies.die', k, '재어 봄']], 0);
  let i = 0;
  try { for (; i < 40; i++) { const B = w.own.bodies.read.of(k); if (i % 3 === 0) console.log(`  ${i * 10}초 사람 ${w.T.of(k) ? w.at(1).map((v) => v.toFixed(1)) : '없다'} 몸의 장부 ${B ? '있다' : '없다'}`); w.run(10); } console.log(alive ? '산 이' : '숨진 이', '무사히 지나감', w.T.of(k) ? w.at(1) : '물건에서 없다', '몸의 장부', !!w.own.bodies.read.of(k)); }
  catch (e) { console.log(alive ? '산 이' : '숨진 이', `${i * 10}초 뒤 세계가 선다:`, e.stack.split('\n').slice(0, 7).join('\n    ')); }
}
