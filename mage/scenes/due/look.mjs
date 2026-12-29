// 고를 때마다 까닭과 하려는 것, 물에 떠 있는 줄 아나, 끝낸 몸짓을 한 줄씩. node scenes/due/look.mjs <양동이의 물 kg> <몇 분>
import { place, now, r } from './kit.mjs';
const kg = +(process.argv[2] ?? 11), min = +(process.argv[3] ?? 60),
  w = place({ h: 10, water: 5, sky: { wind: 1, air: { day: 20, night: 16 } }, who: { p: [-2.4, 0, 1], body: { tired: 60, thirst: 20, hunger: 10 } }, first: [{ kind: '침대', at: { p: [-3, 0, 2] } }, { kind: '양동이', at: { p: [-1.6, 0, 2] } }, ...(kg ? [{ kind: '개울물', n: kg, at: { in: 1 } }] : [])] }),
  t0 = now(w), M = w.bench.minds.get(w.k(1)), judge = M.judge;
let n = 0;
M.judge = () => {
  const m = M.save(), why = JSON.stringify(m.why), cold = Math.round(m.self.g.cold), D = w.did(1), did = D.slice(n).map((d) => `${d.how ?? d.do}${d.act.what?.like ? ':' + d.act.what.like : d.act.pose ? ':' + d.act.pose : ''}${d.no ? '!' : ''}`).join(' ');
  n = D.length;
  const o = judge(), z = M.save();
  if (!o.keep) console.log(`${now(w) - t0}초 | 끝낸 것 ${did || '-'} | 까닭 ${why} | 고름 ${z.doing?.what} ${JSON.stringify(z.doing?.key)?.slice(0, 50)} → ${(z.doing?.acts ?? []).map((a) => (a.act.how ?? a.act.do) + (a.act.what?.like ? ':' + a.act.what.like : a.act.pose ? ':' + a.act.pose : '')).join(' ')} | 추위 ${cold} deep ${m.deep} 손 ${m.self.hands.map((h) => h.like + (h.in ? r(h.in[0]?.n ?? 0, 1) : '')).join()}`);
  return o;
};
w.run(min * 60);
