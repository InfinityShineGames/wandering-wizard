// 검토 75의 2번: 젖은 옷이 2m 옆에 있다. 자세만 누움 · 섬, 옷만 젖음 · 마름. 추위 100. node scenes/75/mind3.mjs
// 짐작: 젖은 옷은 추위를 더한다고 알므로 입을 까닭이 없다. 그런데 누운 이만 입으러 갔다가 바로 벗는다: 입기의 값에 「누운 것이 선 것보다 나은 만큼」이 들어 있다
import { yard } from '../tmp/kit.mjs';
const T0 = Date.now(), r = (v) => Math.round(v);
for (const [pose, wet] of [['lie', 1], ['stand', 1], ['lie', 0], ['stand', 0]]) {
  if (Date.now() - T0 > 85000) { console.log('못 돌림(때가 다 됨)'); continue; }
  const w = yard({ food: [], x: 30, n: 0, H: 0, h: 5, sky: { air: { day: 8, night: 8 }, wind: 0.5, cover: 0.5, rain: 0 }, more: [{ kind: '옷', at: { p: [2, 0, 1] } }], who: { at: { p: [0, 0, 1], pose, dir: [0, 1] }, body: { cold: 100, hunger: 40, thirst: 5, sleepy: 44, tired: 10 } }, init: (w) => { if (wet) w.own.things.do.turn(w.T.all().find((o) => o.kind === '옷').k, { wet: 1 }); } });
  const L = []; let last = 0;
  for (let i = 0; i < 90; i++) { w.run(20); const n = w.T.worn(w.k(1)).length; if (n !== last) { L.push((n ? '입음' : '벗음') + ' ' + (i + 1) * 20 + '초'); last = n; } }
  console.log(pose, wet ? '젖은 옷' : '마른 옷', '|', L.join(' ') || '안 건드림', '| 추위', r(w.own.bodies.read.of(w.k(1)).g.cold), '|', w.did(1).filter((d) => d.do === 'join').map((d) => d.how + (d.act.to?.worn ? ':입기' : d.act.what?.worn !== undefined ? ':벗기' : '')).slice(0, 12).join(' '));
}
console.log('돈 때', r((Date.now() - T0) / 1000) + '초');
