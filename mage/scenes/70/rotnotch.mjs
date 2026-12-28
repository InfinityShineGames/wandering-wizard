// 검토 70: 눈금(열에 하나) 안에서 여려진 것. 줄곧 산 세계는 안 세고, 저장해 이은 세계는 다시 센다
import { scene } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
const kinds = { 막대: { mat: '나무', parts: [{ rod: [[0, 0, 0], [0, 3, 0]], r: 0.01 }] } }, copy = (x) => JSON.parse(JSON.stringify(x)),
  make = (wind, saved) => scene([{ kind: '막대', at: { p: [0, -0.4, 0] } }], { saved, more: { kinds, top: { start: 36000, sky: steady({ wind }) } } }),
  n = (w) => w.T.all().filter((o) => o.kind === '막대').length;
// 성한 것이 버티는 가장 센 바람과, 조금 썩은 것이 버티는 가장 센 바람 사이를 찾는다
const first = (wind, rot) => { const w = make(wind); if (rot) w.own.things.do.turn(w.find('막대').k, { rot }); w.run(180); return n(w); };
let lo = 9, hi = 40;
for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; first(m, 0) === 1 ? (lo = m) : (hi = m); }
console.log('성한 막대가 버티는 바람', lo.toFixed(2), '~', hi.toFixed(2));
for (const rot of [0.03, 0.06, 0.09, 0.12]) for (const d of [0.1, 0.25, 0.5]) {
  const wind = lo - d, a = make(wind); a.run(600);
  if (n(a) !== 1) continue;
  a.own.things.do.turn(a.find('막대').k, { rot }); a.run(120);
  const b = make(wind, copy(a.save())); a.run(1200); b.run(1200);
  console.log(`바람 ${wind.toFixed(2)} 썩은 몫 ${rot}: 줄곧 ${n(a)}토막 · 저장해 이음 ${n(b)}토막 · 처음부터 썩은 것 ${first(wind, rot)}토막${n(a) === n(b) ? '' : '   <- 갈라진다'}`);
}
