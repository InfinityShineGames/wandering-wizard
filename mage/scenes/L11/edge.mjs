// 가장자리에 선 몸이 네 쪽으로 발을 떼나. node scenes/L11/edge.mjs [보기]
import { K, B } from '../tmp/kit.mjs';
import { live } from '../../engine/test/live.js';
import { man } from '../../engine/test/kit.js';
import { ground, wild } from '../../engine/test/kit4.js';

const kinds = Object.fromEntries(['침대', '돌', '디딤나무'].map((k) => [k, structuredClone(K.kinds[k])]));
const W = wild(undefined, { kinds, mats: B.mats, truth: B.kinds });
export const at = (kind, p, to, sec = 6, n = 1) => {
  const w = live([man(1, p, { nature: {} })], [{ kind, at: { p: [0, 0, 0] } }], { ground: ground(), more: { ...W, kinds: { ...W.kinds, ...kinds }, mats: { ...W.mats, ...B.mats } }, force: { [man(1, p).key]: [[{ act: { do: 'go', path: [to], pace: 0.3 } }, { act: { do: 'rest' }, for: 999 }]] } });
  const T = w.own.things.read, k = w.k(1), t = () => T.at(k, w.own.time.read.now()).p.map((v) => +v.toFixed(3));
  const a = t(); w.run(sec); return { a, b: t(), did: w.did(1).map((d) => d.do + (d.no ? ' 안됨 ' + JSON.stringify(d.no) : '')).join(','), w };
};

// 네 가장자리에 세워 네 쪽으로. 물건 셋
const E = { 침대: [0.3, [0, 0.895], [0, -0.795], [0.38, 0.05], [-0.38, 0.05]], 디딤나무: [0.44, [0, 0.16], [0, -0.16], [0.16, 0], [-0.16, 0]], 돌: [0.2, [0, 0.11], [0, -0.11], [0.12, 0], [-0.12, 0]] };
let bad = 0, n = 0;
for (const [kind, [y, ...S]] of Object.entries(E)) for (const [x, z] of S) {
  const R = [[0, 1.5], [0, -1.5], [1.5, 0], [-1.5, 0]].map(([dx, dz]) => { const r = at(kind, [x, y, z], [x + dx, y, z + dz], 4); n++; const m = Math.hypot(r.b[0] - r.a[0], r.b[2] - r.a[2]); if (m < 0.05) bad++; return m.toFixed(2); });
  console.log(kind, x, z, '남 북 동 서로 간 거리', R.join(' '));
}
console.log('못 뗀 것', bad, '/', n);
process.exit();
