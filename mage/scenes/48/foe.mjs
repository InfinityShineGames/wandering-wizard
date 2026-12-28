import { yard, line, g, know, RAW } from './kit.mjs';
const i = RAW.look.findIndex((l) => l.like === '돌');
const put = (what, rate) => (l) => l.body.push(...[0.4, 0.8].map((gap) => ({ b: i, gap, l: [{ what, rate, for: 3600 }] })));
// 침대 곁에 돌을 둔다. 물통도 먹을 것도 없는 데서 졸린 밤
for (const h of [10, 21]) for (const [n, mut] of [['모름', undefined], ['다침 50', put('hurt', 50)], ['앓음 50', put('sick', 50)], ['추위 +60', put('cold', 60)], ['목마름 +60', put('thirst', 60)], ['배김 +60', put('sore', 60)], ['졸림 +60', put('sleepy', 60)]]) {
  const w = yard({ mut, H: 2, h, who: { p: [-3, 0.4, 2], body: { hunger: 0, thirst: 0, tired: 30, sleepy: 70, cold: 20 } }, more: [{ kind: '돌', at: { p: [-2.4, 0, 2] } }], n: 1, food: ['마'], init: (w) => {} });
  const p = w.mind(1).self.p, d = Math.hypot(p[0] + 2.4, p[2] - 2);
  console.log(h + '시', n, '돌에서', d.toFixed(2), 'm', w.mind(1).self.pose, w.did(1).slice(0, 6).map((x) => x.do + (x.act.pose ?? x.act.what?.like ?? '')).join(' '), JSON.stringify(g(w)));
}
