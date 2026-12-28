import { yard, line, g, know, RAW } from './kit.mjs';
// 깊은 물에 빠진 사람은 무엇을 탓하나. 물가에서 추워진 사람은?
for (const [n, o] of [['깊은 물에서 시작', { who: { p: [6, -0.6, 0] }, H: 0.5, n: 4 }], ['물가에 선 사람', { who: { p: [4.7, 0, 0] }, H: 1, n: 4 }]]) {
  const w = yard(o), m = w.mind(1);
  console.log(n, m.self.p.map((v) => +v.toFixed(1)), JSON.stringify(g(w)), 'sick', m.self.sick, JSON.stringify(m.self.wounds), w.did(1).slice(0, 6).map((x) => x.do + (x.act.pose ?? x.act.what?.like ?? '')).join(' '));
  console.log('  ', JSON.stringify(know(w)));
}
