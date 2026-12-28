// 썩기: 같은 자리의 마를 이틀. 맑음 · 비 · 물속 · 추위 · 더위. 그리고 바람에 이름만 다른 짚
import { yard, live, one, say, rest, scene } from './k.mjs';
for (const [n, o, air] of [['맑음 22도', {}], ['비 맞음', { sky: '비', mm: 8 }], ['물에 잠김', { water: [[1.25, 1.25, 30]] }], ['영하 15도', {}, -15], ['영상 38도', {}, 38]]) {
  const L = yard('hill', { first: [{ kind: '마', at: { p: [1.2, 0, 1.2] } }], people: [one(1, [-5, 0, -5])], ...o });
  if (air !== undefined) L.truth.sky.air = { day: air, night: air, rain: 0 };
  const w = live(L, { plans: { 1: [[rest(1e7)]] } });
  w.run(48 * 3600);
  say('썩기 이틀', n, w.all('마').map((x) => JSON.stringify(x.s)).join(), '공기', +w.own.sky.read.air(w.own.time.read.now()).toFixed(1), '물', +w.own.ground.read.water(1.2, 1.2).toFixed(2));
}
const straw = { mat: '마른풀', parts: [{ block: [0, 0.1, 0], h: [0.3, 0.1, 0.2], fill: 0.05 }] },
  sky = { start: '바람', rain: { start: 0, stop: 0, fogAfter: 0, mm: [{ of: 1, from: 1, to: 1 }] }, fog: { from: 0, to: 0, start: 0, clears: 24, stop: 0 }, wind: { start: 0, stop: 0, strong: [{ of: 1, times: 2.5 }] }, spell: { days: 8, times: [1] }, air: { day: 22, night: 12, rain: -3 } },
  w = scene([{ kind: '짚가', at: { p: [-3, 0, 0] } }, { kind: '짚나', at: { p: [3, 0, 0] } }], { sky: '맑음', more: { kinds: { 짚가: straw, 짚나: straw }, truth: { 짚가: { rub: 0.5, air: 0.05 }, 짚나: { rub: 0.5 } }, top: { sky } } });
for (let i = 0; i < 3; i++) { w.run(3600); say('바람', w.own.sky.read.wind(), 'air 있음', JSON.stringify(w.show('짚가')), '없음', JSON.stringify(w.show('짚나')), '나간 것', JSON.stringify(w.out())); }
