// 성격이 다른 한 사람이 같은 데에서 며칠을 사는 것. node scenes/nature/days.mjs <씨> <날> '{"의지":0.9}' [익은 마 몇 개]
// 하루마다 성격이 얼마나 옮겨졌나, 무엇을 몇 번 했나, 느낌마다 가장 높던 때
import { scat, spots } from '../../engine/test/lives.js';
const [seed = 1, days = 3, nat = '{}', food = 20] = process.argv.slice(2),
  S = spots(+seed),
  more = Array.from({ length: +food }, (_, i) => ({ kind: '익은 마', at: { p: [S.cooked[0] + (i % 5) * 0.25, 0, S.cooked[1] + 0.4 + Math.floor(i / 5) * 0.25] } })),
  w = scat(S, { more }),
  m0 = w.mind(1);
Object.assign(m0.nature, JSON.parse(nat));
Object.assign(m0.inborn, JSON.parse(nat));
const f = (x) => +x.toFixed(3);
let n = 0;
for (let d = 0; d < +days; d++) {
  const top = {};
  for (let h = 0; h < 48; h++) {
    w.run(1800);
    for (const [g, v] of Object.entries(w.mind(1).self.g)) top[g] = Math.max(top[g] ?? 0, Math.round(v));
  }
  const m = w.mind(1),
    D = w.did(1).slice(n),
    c = {};
  n += D.length;
  for (const q of D) c[q.how ?? q.do] = (c[q.how ?? q.do] ?? 0) + 1;
  console.log('날', d + 1, '옮겨진 것', JSON.stringify(Object.fromEntries(Object.keys(m.nature).filter((k) => m.nature[k] !== m.inborn[k]).map((k) => [k, f(m.nature[k] - m.inborn[k])]))), '걸은 m', Math.round(D.reduce((s, q) => s + (q.moved ?? 0), 0)), JSON.stringify(c), '꼭대기', JSON.stringify(top), '쌓인 것', JSON.stringify(Object.fromEntries(Object.entries(m.bent).map(([k, v]) => [k, v.map(f)]))));
}
