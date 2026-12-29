// 경1-8: 떨어뜨릴 때도 벤 자국을 읽나, 조각이 둘인 널도 부러지나. node scenes/경1/notch.mjs. 엔진은 읽기만 한다(engine/test/now.test.js 의 falls 와 같은 길)
// 짐작(돌리기 앞): 반 벤 널은 성한 널보다 낮은 데서 떨어져도 턱에 부러진다. 같은 모양을 조각 둘로 적은 널도 조각 하나로 적은 널과 같은 높이에서 부러진다. 짝: 벤 자국이 턱에서 먼 끝에 있으면 성한 것과 같다(이것은 잰 값만 적는다)
import { world, man, rest } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
import { load } from '../../engine/0-land/load.js';
const L = load('river'),
  kinds = { ...more.kinds, 널: { mat: '나무', parts: [{ block: [0, 0.01, 0], h: [0.8, 0.01, 0.1] }] }, 두쪽널: { mat: '나무', parts: [{ block: [-0.4, 0.01, 0], h: [0.4, 0.01, 0.1] }, { block: [0.4, 0.01, 0], h: [0.4, 0.01, 0.1] }] }, 턱: { mat: '돌', parts: [{ block: [0, 0.15, 0], h: [0.02, 0.15, 0.3] }] } },
  M = { ...more, kinds, mats: { ...more.mats, 나무: L.truth.mats.나무 } },
  all = (w, kind) => w.T.all().filter((o) => o.kind === kind);
const falls = (kind, cut) => {
  for (let h = 0.05; h < 20; h *= 1.25) {
    const w = world([man(1, [0, 0, -4])], [{ kind: '턱', at: { p: [0, 0, 0] } }, { kind, at: { p: [5, 0, 5] } }], { 1: [[rest(99)]] }, { more: M }),
      o = all(w, kind)[0], t = w.own.time.read.now();
    if (cut) w.bench.sub.submit([['things.turn', o.k, { work: { 'cut:0:0': cut * w.bench.from.need(o.k, 0) } }]]);
    w.bench.sub.submit([['things.move', o.k, 1, w.T.of(o.k).at, { way: [[0, 0.3 + h, 0]], from: t, v: 0, end: t + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [0, 0, 0], w: [0, 0, 0] } }]]);
    w.run(4);
    if (all(w, kind).length > 1) return +h.toFixed(2);
  }
  return Infinity;
};
for (const [n, kind, cut] of [['성한 널(조각 하나)', '널', 0], ['30% 벤 널', '널', 0.3], ['반 벤 널', '널', 0.5], ['70% 벤 널', '널', 0.7], ['조각 둘로 적은 널', '두쪽널', 0], ['조각 둘로 적은 널을 반 벰', '두쪽널', 0.5]]) {
  try { console.log(n + ': 턱 위로 떨어져 부러지는 높이', falls(kind, cut), 'm'); } catch (e) { console.log(n + ': 멈춤', e.message.slice(0, 200)); }
}
