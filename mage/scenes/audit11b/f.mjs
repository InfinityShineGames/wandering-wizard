// 5 실려 간다: 날씨가 선 뒤(60초 뒤)의 코. 냄새 둘, 거리, 바람 위·아래, 코 높이, 벽, 닫힌 방
import { live, r, box, man, K1 } from '../laws/경우/lib.mjs';
const kinds = { 고기: box('날것', [0.1, 0.03, 0.08]), 벽: box('흙', [0.1, 1, 1]) }, MEAT = { of: { 물: 0.7, 단백질: 0.2, 기름: 0.09, 광물: 0.01 }, leak: 0.3 };
for (const [q, s] of [['썩은', { rot: 0.6 }], ['구운', { brown: 1, heat: 80, core: 80, set: 1 }]]) for (const [wind, wall] of [[0.2], [1], [5], [5, 1]]) {
  const w = live([{ kind: '고기', at: { p: [0, 0, 0] } }, ...(wall ? [{ kind: '벽', at: { p: [0.6, 0, 0] } }] : [])], { S: [s], h: 12, wind, kinds, truth: { 고기: MEAT }, people: [man(1, [9, 0, 9], {})], plans: { 1: [[K1.rest(999)]] } });
  w.run(65);
  const k = w.T.all().find((o) => o.kind === '고기').k;
  for (const y of [0.3, 1.5]) console.log(q, wind, wall ? '벽' : '', '코높이', y, JSON.stringify([1.2, -1.2, 3, -3, 6].map((x) => [x, w.bench.from.scents.at([x, y, 0], w.k(1))]), (a, v) => r(v, 3)));
}
