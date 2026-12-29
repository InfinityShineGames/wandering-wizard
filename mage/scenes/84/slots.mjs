// 네 땅을 15분 살고 저장해 이어 15분 더 산 것이 줄곧 산 것과 같은가. node scenes/84/slots.mjs <땅>
import { LAND_NAMES, load } from '../../engine/0-land/load.js';
import { build } from '../../engine/3-run/build.js';
import assert from 'node:assert/strict';
const day = (w) => JSON.stringify(w.save());
for (const n of process.argv[2] ? [process.argv[2]] : LAND_NAMES) {
  const land = load(n), t0 = Date.now(), a = build(land, { strict: true });
  a.run(900);
  const b = build(land, { strict: true, saved: JSON.parse(day(a)) });
  for (const [, m] of a.save().minds) assert.deepEqual(JSON.parse(JSON.stringify(m)), m);
  a.run(900);
  b.run(900);
  console.log(n, day(a) === day(b) ? '같다' : '다르다', '불안한 이', a.save().minds.map(([, m]) => m.eerie ?? 0).join(' '), Math.round((Date.now() - t0) / 1000) + '초');
}
