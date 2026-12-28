// 검토 76. 언 물이 든 통에 돌이 떨어지면: 얼음도 물처럼 튀나. 짝은 언 웅덩이. node scenes/76/ice.mjs
import { scene } from '../../engine/test/kit4.js';
import { tub } from '../../engine/test/kit.js';
import { load } from '../../engine/0-land/load.js';
const B = load('brook').truth, kinds = { 큰통: { mat: '나무', holds: 600, opens: 1, parts: tub([0.6, 0.35, 0.6], 0.03) }, 큰돌: { mat: '돌', parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2] }] }, 짚: { mat: '마른풀', parts: [{ block: [0, 0.2, 0], h: [0.2, 0.2, 0.2], fill: 0.4 }] } };
for (const T of [20, 0.5, -5, -20]) {
  const w = scene([{ kind: '큰통', at: { p: [0, 0, 0] } }, { kind: '짚', at: { p: [1.1, 0, 0] } }, { kind: '큰돌', at: { p: [6, 0, 6] } }], { more: { kinds } }), k = w.find('큰통').k, R = w.own.things.read;
  w.bench.sub.submit([['things.gain', { kind: '물', n: 600, s: { heat: T } }, { in: k }, '하늘이 내림']], 0); const o = R.in(k)[0], s = w.find('큰돌'), t = w.own.time.read.now(), P = w.bench.from.pond(k, [0, 0.3, 0]);
  w.bench.sub.submit([['things.move', s.k, 1, s.at, { way: [[0, 4, 0]], from: t, v: 0, end: t + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } }]], 0);
  console.log(`${T}도 물 600kg: 언 열 ${(o.s.thaw ?? 0).toFixed(0)}J/kg, 묽기 ${R.visc(o.k)}, 받는 물로 본 단단함 ${P?.hard}`); w.run(4); console.log(`   남은 것 ${R.in(k).filter((x) => x.kind === '물').reduce((a, x) => a + x.n, 0).toFixed(2)}kg, 짚 젖음 ${(w.find('짚')?.s.wet ?? 0).toFixed(3)}, 돌이 멎은 높이 ${R.at(w.find('큰돌').k, w.own.time.read.now()).p[1].toFixed(2)}, 돌의 자리 ${JSON.stringify(w.find('큰돌').at).slice(0, 80)}`);
}
