import { man, rest, pose } from '../../engine/test/kit.js';
import { home } from '../../engine/test/home.js';
const out = (...a) => console.log(...a);
const body = { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 };
for (const late of [0, 3]) for (const [name, more, two] of [['둘레에 아무것도 없음', [], 0], ['곁에 침대와 가지', [{ kind: '침대', at: { p: [0, 0, 1.4] } }, { kind: '가지', at: { p: [-0.6, 0, 0] } }], 0], ['곁에 누운 여덟 살 아이', [], 1]]) {
  const me = man(1, [2.6, 0, 0], { dir: [-1, 0], nature: { 부지런: 0.5, 겁: 0.2, 성미: 0.5 }, body });
  const w = home(two ? [me, man(2, [-0.8, 0, 0], { age: 8, tall: 1.2, kg: 24, strong: 4, body })] : [me], [{ kind: '짚단', at: { p: [0, 0, 0] } }, { kind: '양동이', at: { p: [3.2, 0, 1.2] } }, { kind: '물', n: 6, at: { in: 1 } }, ...more], two ? { force: { 2: [[pose('lie'), rest(9999)]] } } : {});
  if (late) w.run(late);
  const k = w.T.all().find((o) => o.kind === '짚단').k;
  w.own.fire.do.light({ k, t: w.own.time.read.now() });
  let v = null, first = null, sec = 0, seen = null;
  for (; sec < 900 && (v === null); sec++) { w.run(1); const m = w.mind(1); if (seen === null && m.look[0]?.lit) seen = sec; if (m.doing?.what === '불 끄기') v = Math.round(m.doing.v * 10) / 10; }
  const b2 = two ? w.own.bodies.read.all().find((b) => b.key === 2) : null;
  out('11. 불이', late ? '자리에 앉은 뒤에 남' : '처음부터 있음', '|', name, '→ 불을 본 때', seen, '초, 끄러 나선 때', v === null ? '안 나섬(15분)' : sec + '초', '값', v, '그때 하던 일', w.mind(1).doing?.what, b2 ? '아이의 덴 데 ' + JSON.stringify(b2.wounds) + ' 자세 ' + w.T.pose(w.k(2)) : '', '짚', w.T.all().some((o) => o.k === k) ? '남음' : '다 탐');
}
