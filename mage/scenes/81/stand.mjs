// 1초 덴 뒤 시켜서 두 시간 서 있게 한다. 아무 데도 안 아픈데 「서 있으면 아프다」가 약해지나. 그리고 1초를 한 시간으로 불리나. node scenes/81/stand.mjs
import { yard } from '../tmp/kit.mjs';
for (const [T, like] of [[65, '돌'], [300, '돌']]) {
  const w = yard({ n: 6, food: ['익은 마'], H: 0, h: 9, x: 60, who: { at: {}, p: [0, 0, 1], body: { hunger: 5, thirst: 5, tired: 5, sleepy: 5, gut: 0 } }, more: [{ kind: like, at: { p: [0.4, 0, 1] } }], force: { 1: [[{ act: { do: 'join', how: 'grip', what: { like, p: [0.4, 0, 1] }, bear: 100 } }, { act: { do: 'part', how: 'drop', what: { hand: 0 } } }, { act: { do: 'rest' }, for: 1e5 }]] } });
  w.own.things.do.turn(w.own.things.read.all().find((x) => x.kind === like).k, { heat: T });
  const L = []; let t = 0; for (const s of [1, 1, 1, 1, 2, 4, 50, 540, 3000, 3600]) { w.run(s); t += s; const m = w.mind(1), k = m.know['p stand 4'] ?? m.know['p stand 2'], n = Object.keys(m.know).find((x) => /^n \d+ 0$/.test(x) && m.know[x].hurt); L.push(`${t}초 느낀 아픔 ${m.self.g.hurt ?? w.own.bodies.read.of(w.k(1)).g.hurt ?? '-'} 서기 ${k?.hurt ?? 0} 겪은 셈 ${(m.seen['p stand 4']?.n.hurt ?? 0)} 돌 ${n ? m.know[n].hurt : 0}`); }
  console.log(T + '도', w.own.things.read.pose(w.k(1)), '\n  ', L.join('\n   '));
}
