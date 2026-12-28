// 고른 것이 바뀔 때마다 무엇을 하려는지와 한 몸짓을 한 줄씩. 양동이가 가득 · 비었을 때. node scenes/due/look.mjs <kg> <분>
import { place, now, r } from './kit.mjs';
const kg = +(process.argv[2] ?? 11), min = +(process.argv[3] ?? 60),
  w = place({ h: 10, water: 5, sky: { wind: 1, air: { day: 20, night: 16 } }, who: { p: [-2.4, 0, 1], body: { tired: 60, thirst: 20, hunger: 10 } }, first: [{ kind: '침대', at: { p: [-3, 0, 2] } }, { kind: '양동이', at: { p: [-1.6, 0, 2] } }, ...(kg ? [{ kind: '개울물', n: kg, at: { in: 1 } }] : [])] }), t0 = now(w);
let last = '', n = 0;
for (let i = 0; i < min * 60; i++) {
  w.run(1);
  const m = w.mind(1), s = m.doing ? `${m.doing.what} ${JSON.stringify(m.doing.key)} ${m.doing.t}` : '-', D = w.did(1);
  if (s !== last || D.length !== n) console.log(`${now(w) - t0}초`, s === last ? '' : '고름 ' + s.slice(0, 80), D.slice(n).map((d) => `${d.how ?? d.do}${d.act.what?.like ? ':' + d.act.what.like : d.act.pose ? ':' + d.act.pose : ''}${d.no ? '!' + d.no : ''}`).join(' '), '| 손', m.self.hands.map((h) => h.like + (h.in ? r(h.in[0]?.n ?? 0, 1) : '')).join(), m.self.pose, 'deep', m.deep);
  last = s; n = D.length;
}
