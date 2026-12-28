// 반 넘게 탄 널과 성한 널에 같은 돌을 떨어뜨린다: 탄 것도 성한 것만큼 버티나
import { world, man, rest } from '../../engine/test/kit.js';
import { bring, all, loose } from '../49/lib.mjs';
const go = (h, burnt) => {
  const w = world([man(1, [-6, 0, -6])], [{ kind: '얇은널', at: { p: [0, 0.3, 0] } }, { kind: '굄', at: { p: [0.7, 0, 0] } }, { kind: '굄', at: { p: [-0.7, 0, 0] } }, { kind: '추', at: { p: [4, 0, 0] } }], { 1: [[rest(1e6)]] }, { more: bring(['빵'], { 얇은널: { mat: '나무', parts: [{ block: [0, 0.01, 0], h: [0.9, 0.01, 0.15] }] }, 굄: { mat: '돌', parts: [{ block: [0, 0.15, 0], h: [0.1, 0.15, 0.2] }] }, 추: { mat: '돌', parts: [{ block: [0, 0.05, 0], h: [0.05, 0.05, 0.05] }] } }) });
  const o = all(w, '얇은널')[0];
  if (burnt) w.own.things.do.turn(o.k, { burnt });
  loose(w, all(w, '추')[0], [0, 0.32 + h, 0]);
  w.run(4);
  const L = all(w, '얇은널');
  return L.length > 1 || L.some((x) => x.marks?.broken) ? '깨짐' : '멀쩡';
};
for (const b of [0, 0.6, 0.85]) console.log('탄 만큼 ' + b, [0.1, 0.2, 0.4, 0.8, 1.6, 3.2].map((h) => h + 'm ' + go(h, b)).join(' · '));
