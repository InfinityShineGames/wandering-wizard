// 네 땅을 15분 살고 저장해 이어 15분 더 산 것이 줄곧 산 것과 같은가. node scenes/84/slots.mjs <땅> <초>
import { LAND_NAMES, load } from '../../engine/0-land/load.js';
import { build } from '../../engine/3-run/build.js';
const SEC = +(process.argv[3] ?? 900);
const day = (w) => JSON.stringify(w.save());
for (const n of process.argv[2] ? [process.argv[2]] : LAND_NAMES) {
  const land = load(n), t0 = Date.now(), a = build(land, { strict: true });
  a.run(SEC);
  const b = build(land, { strict: true, saved: JSON.parse(day(a)) });
  a.run(SEC);
  b.run(SEC);
  console.log(n, day(a) === day(b) ? '같다' : '다르다', '불안한 이', a.save().minds.map(([, m]) => m.eerie ?? 0).join(' '), Math.round((Date.now() - t0) / 1000) + '초');
}
