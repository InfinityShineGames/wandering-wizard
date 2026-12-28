// 침대 둘레 2m만 춥다. 벗어났다가 몇 번 되돌아가나, 숨 막혀 걷는 것을 빼면 몇 번 걷나
import { yard, calmMass, name } from './kit.mjs';
import { gap } from '../../engine/2-mind/memory.js';
for (const on of [0, 1]) {
  const w = calmMass(yard({ h: 11, body: { cold: 20 } })), M = w.bench.minds.get(w.k(1)), j = M.judge, W = {}; let inn = 1, back = 0, small = 0, r0 = null, hot = 0;
  M.judge = () => { const r = j(), m = M.save(); if (!r.keep) W[m.doing.what] = (W[m.doing.what] ?? 0) + 1; return r; };
  w.run(1);
  for (let i = 0; i < 180; i++) { const m = w.mind(1), near = gap(m.self.p, [-3, 0, 2]) < 2; if (near && on) w.own.bodies.do.need(w.k(1), { cold: 6 }); if (near && !inn) back++; inn = near; hot += near; w.run(60); const r = w.mind(1).odd.cold?.r; if (r !== undefined && r !== r0 && r < 1) small++; r0 = r; }
  console.log(on ? '침대 둘레만 추움' : '안 추움', '| 세 시간에 그 데로 되돌아간 횟수', back, '거기 있던 분', hot, '| 무엇 때문에 새로 골랐나', JSON.stringify(W), '| 미치는 데를 1m보다 좁게 고친 횟수', small, '끝 추위', Math.round(w.mind(1).self.g.cold));
}
