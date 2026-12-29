// 큰 법칙 9의 지울 것 `2-law/rot.js FROST`: 언 것이 죽는 만큼은 속의 물이 언 몫이다. node scenes/P/frost.mjs
// 앞: 영하 2도보다 차면 한 시간에 0.5씩(코드 속의 수 둘). 뒤: 녹고 어는 줄이 적은 언 몫을 그대로 읽는다
// 짝: 영상 3도에서는 안 죽고(그대로), 이름만 다른 것도 같고, 무게가 열 배면 더디게 얼어 더디게 죽는다
import { lab } from '../laws/경우/8-스밈.mjs';
import { K, B } from '../laws/경우/함께.mjs';
const big = { ...K.kinds.마, parts: K.kinds.마.parts.map((p) => JSON.parse(JSON.stringify(p, (k, v) => (typeof v === 'number' ? v * 2.15 : v)))) };
const kinds = { 마: K.kinds.마, 새마: K.kinds.마, 큰마: big }, truth = { 마: B.kinds.마, 새마: B.kinds.마, 큰마: B.kinds.마 };
const r = (x) => Math.round(x * 100) / 100;
const run = (name, kind, air) => {
  const w = lab([{ kind, n: 1, at: { p: [0, 0, 0] }, s: { heat: 5 } }], { kinds, truth, sky: { wind: 2, cover: 1, air: { day: air, night: air }, damp: air - 2 }, h: 20 }), Z = [];
  for (let i = 0; i < 14; i++) { w.run(1800); const q = w.T.all().find((o) => o.kind === kind); Z.push([r(q.s.heat), r(q.s.dead ?? 0)]); }
  console.log(name, '30분마다 [온도, 죽은 몫]', JSON.stringify(Z));
};
run('영하10 마', '마', -10);
run('영하10 새마', '새마', -10);
run('영하10 큰마(무게 열 배)', '큰마', -10);
run('영하1 마', '마', -1);
run('그대로: 영상3 마', '마', 3);
