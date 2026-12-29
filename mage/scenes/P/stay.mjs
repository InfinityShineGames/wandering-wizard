// 큰 법칙 9 「바뀌는 온도에 머문다」를 볕을 가려 다시 잰다. node scenes/P/stay.mjs
// 감사 장면(scenes/laws/경우/9-바뀜.mjs 「머문다」)은 한낮에 시작해 볕이 독을 데운다. 여기서는 구름을 덮은 것과 밤, 그리고 볕 든 것을 나란히 둔다
// 짝: 영상 5도에서는 안 얼고(그대로), 이름만 다른 물도 같다
import { lab } from '../laws/경우/8-스밈.mjs';
import { tub } from '../../engine/test/kit.js';
import { K, B } from '../laws/경우/함께.mjs';
const kinds = { 솥안: { mat: '질그릇', holds: 30, opens: 1, parts: tub([0.2, 0.12, 0.2], 0.015) }, 새물: K.kinds.개울물 }, truth = { 새물: B.kinds.개울물 };
const r = (x) => Math.round(x * 100) / 100;
const run = (name, kind, air, x) => {
  const w = lab([{ kind: '솥안', at: { p: [0, 0, 0] }, s: { heat: 5 } }, { kind, n: 3, at: { in: 0 }, s: { heat: 5 } }], { kinds, truth, sky: { wind: 4, air: { day: air, night: air }, damp: air - 2, ...x.sky }, h: x.h }), Z = [];
  for (let i = 0; i < 16; i++) { w.run(1800); const q = w.T.all().find((o) => o.kind === kind); Z.push([r(q.s.heat), Math.round((q.s.thaw ?? 0) / 1000), r(q.n)]); }
  console.log(name, JSON.stringify(Z));
};
run('볕(한낮, 영하10)', '개울물', -10, {});
run('구름(한낮, 영하10)', '개울물', -10, { sky: { cover: 1 } });
run('밤(영하10)', '개울물', -10, { h: 20 });
run('밤(영하10) 새물', '새물', -10, { h: 20 });
run('그대로: 밤(영상5)', '개울물', 5, { h: 20 });
