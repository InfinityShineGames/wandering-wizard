// 같은 사람이 여덟 시간 누워 있을 때 바닥마다 배기고 풀리는 만큼
import { world, man, rest, pose } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
for (const land of ['brook', 'hill']) { const { known: K, truth: B } = load(land);
  for (const bed of [null, '침대', '침상', '멍석', '요', '이불', '짚단', '억새', '옷']) { if (bed && !K.kinds[bed]) continue;
    try { const W = wild(null, { kinds: bed ? { [bed]: K.kinds[bed] } : {}, truth: B.kinds, mats: B.mats });
      const w = world([man(1, [0, 0, -1.2], { body: { hunger: 10, thirst: 10, tired: 60, sleepy: 80, gut: 0, cold: 0 } })], bed ? [{ kind: bed, at: { p: [0, 0, 0] } }] : [], { 1: [[pose('lie', [0, bed ? 0.6 : 0, 0], [0, 1]), rest(8 * 3600)]] }, { ground: ground(), more: { ...W, top: { ...W.top, start: 22 * 3600 } } });
      w.run(60); const u = w.bench.from.under.of(w.k(1)); w.run(5 * 3600); const g = w.own.bodies.read.of(w.k(1)).g; console.log(land, bed ?? '맨흙', 'no' , w.did(1).filter((d) => d.no).length, 'share', u?.share?.toFixed(2), 'soft', u?.soft?.toFixed(3), 'y', u?.y?.toFixed(2), 'by', u?.by, '| 6시간 뒤 배김', Math.round(g.sore), '고단함', Math.round(g.tired), '졸림', Math.round(g.sleepy)); } catch (e) { console.log(land, bed, String(e.stack).slice(0, 200)); } } }
const P = load('brook').known.kinds.침대; console.log(JSON.stringify(P.parts.map((p) => [p.name, p.mat, p.block ?? p.rod ?? p.plate, p.h ?? p.r])).slice(0, 700));
