// 함께 들기: 저마다 다른 쪽으로 갈 때, 하나가 숨지거나 힘이 다를 때, 벽 · 문턱이 있을 때
import { world, man, rest, go, grip, drop } from '../../engine/test/kit.js';
import { more } from '../../engine/test/tools.js';
const D = (p, q) => Math.hypot(p[0] - q[0], p[2] - q[2]), R = (p) => p?.map((v) => +v.toFixed(2)).join(',');
const run = ({ n, dirs, strong = [], kind = '서까래', extra = [], hit, ground, sec = 25, name, X, pre = 3, saved, salt }) => {
  X ??= n === 1 ? [0] : [...Array(n)].map((_, i) => -1.8 + (3.6 * i) / (n - 1));
  const r = kind === '들보' ? 0.12 : 0.07,
    P = X.map((x, i) => man(i + 1, [x, 0, 0], { strong: strong[i] ?? 12 })),
    plans = Object.fromEntries(X.map((x, i) => [i + 1, [[{ act: { do: 'join', how: 'grip', what: { p: [0, 0, 0.5], like: kind, at: [x, 2 * r, 0.5] }, n: 1 }, till: { give: 1 }, for: 60 }, rest(pre), ...(dirs[i] ? [go([x + dirs[i][0], 0, dirs[i][1]])] : []), rest(500)]]]));
  const w = world(P, [{ kind, at: { p: [0, 0, 0.5] } }, ...extra], plans, { more, ground, saved, salt });
  const o = () => w.T.all().find((x) => x.kind === kind), pos = (k) => w.T.at(k, w.own.time.read.now());
  let last = null, jump = 0, held = 0, far = 0;
  for (let t = 0; t < sec; t++) {
    if (hit && t === hit.t) hit.do(w);
    w.run(1);
    const now = [o().k, ...X.map((_, i) => w.k(i + 1))].map((k) => w.T.of(k) && pos(k).p);
    if (last) now.forEach((p, i) => { if (!p || !last[i]) return; const d = D(p, last[i]); if (d > jump) jump = d; });
    last = now; held = o().at.hand?.length ?? 0;
    if (o().at.hand) { const b = w.T.boxes(o().k, w.own.time.read.now())[0]; for (const h of o().at.hand) { const p = pos(h).p; const L = b.v, d = [p[0] - b.c[0], p[2] - b.c[2]], s = Math.max(-b.h[1], Math.min(b.h[1], d[0] * L[0] + d[1] * L[2])); far = Math.max(far, Math.hypot(d[0] - L[0] * s, d[1] - L[2] * s)); } }
  }
  const e = o();
  console.log(name, '| 든 이', held, '물건', R(pos(e.k).p), '사람', X.map((_, i) => R(last[i + 1])).join(' / '), '| 1초 최대 이동', jump.toFixed(2), '쥔 데까지 최대', far.toFixed(2));
  return w;
};
export { run };
if (process.argv[1].endsWith('lift.mjs')) {
  run({ n: 2, dirs: [[0, 4], [0, 4]], name: '둘 같은 쪽' });
  run({ n: 2, dirs: [[0, 4], [0, -4]], name: '둘 엇갈림' });
  run({ n: 2, dirs: [[-4, 0], [4, 0]], name: '둘 서로 멀어짐' });
  run({ n: 2, dirs: [[4, 0], [-4, 0]], name: '둘 마주 옴' });
  run({ n: 2, dirs: [[0, 4], null], name: '하나만 감' });
  run({ n: 3, dirs: [[-4, 0], [0, 4], [4, 0]], name: '셋 세 쪽' });
  run({ n: 4, dirs: [[-4, 0], [0, 4], [0, -4], [4, 0]], name: '넷 네 쪽' });
  run({ n: 4, dirs: [[0, 4], [0, 4], [0, 4], [0, -4]], name: '셋 대 하나' });
  run({ n: 2, strong: [12, 48], dirs: [[0, 4], [0, -4]], name: '힘 1:4 엇갈림' });
  run({ n: 2, strong: [3, 40], dirs: [[0, 4], [0, 4]], name: '여린 이와 센 이' });
  const die = (w) => w.bench.sub.submit([['bodies.die', w.k(2), w.own.time.read.now(), '시험']]);
  run({ n: 2, dirs: [[0, 4], [0, 4]], hit: { t: 8, do: die }, name: '가다 하나 숨짐(서까래)' });
  run({ n: 3, kind: '들보', dirs: [[0, 4], [0, 4], [0, 4]], hit: { t: 8, do: die }, name: '셋 가다 하나 숨짐(들보)' });
  const wall = [{ kind: '벽', at: { p: [0, 0, 2.5] } }];
  run({ n: 2, dirs: [[0, 5], [0, 5]], extra: wall, name: '가운데 벽(물건만 걸림)' });
  run({ n: 2, dirs: [[0, 5], null], extra: [{ kind: '벽', at: { p: [-1.8, 0, 1.5] } }], name: '하나 앞에 벽' });
  run({ n: 3, dirs: [[0, 5], [0, 5], [0, 5]], strong: [12, 12, 12], extra: [{ kind: '벽', at: { p: [1.8 + 1.5, 0, 1.5] } }], name: '셋째 앞에만 벽' });
  const N = 32, y = Array(N * N).fill(0); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (j >= 18) y[j * N + i] = 30; 
  run({ n: 2, dirs: [[0, 4], [0, 4]], ground: { y }, name: '0.3m 턱' });
  const y2 = y.map((v) => (v ? 150 : 0));
  run({ n: 2, dirs: [[0, 4], [0, 4]], ground: { y: y2 }, name: '1.5m 턱' });
  const y3 = Array(N * N).fill(0); for (let i = 0; i < N; i++) for (let j = 18; j < N; j++) if (i > 16) y3[j * N + i] = 100;
  run({ n: 2, dirs: [[0, 4], [0, 4]], ground: { y: y3 }, name: '한 사람 쪽만 1m 턱' });
}
