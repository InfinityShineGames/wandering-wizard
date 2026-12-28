// 마당에 흩어진 마: 집었다 놓았다를 되풀이하는 데를 찾아 무엇을 견주었나 보인다. node scenes/하루8/flip.mjs <씨> <시간>
import { compared } from '../../engine/2-mind/think.js';
import * as lives from '../../engine/test/lives.js';
const [S = '1', H = '7'] = process.argv.slice(2),
  w = lives.scat(lives.spots(+S)),
  M = w.bench.minds.get(w.k(1)),
  r = (v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v),
  L = [];
let last, shown = 0;
for (let t = 0; t < +H * 3600 && shown < 3; t += 1) {
  w.run(1);
  const m = M.save(), c = compared.get(m);
  if (!c || c === last) continue;
  last = c;
  L.push({ t, what: m.doing?.what, key: JSON.stringify(m.doing?.key), hands: m.self.hands.map((q) => q.like + (q.lit ?? '')).join(), p: m.self.p.map(r), acts: (m.doing?.acts ?? []).map((a) => a.act.how ?? a.act.pose ?? a.act.do).join(), top: c.L.slice(0, 5).map((x) => JSON.stringify({ what: x.what, key: x.key, D: r(x.D), win: r(x.win), loss: r(x.loss?.(5)) })), know: Object.fromEntries(Object.entries(m.know).filter(([k]) => /^(n|c) \d+ 0$|^c /.test(k))) });
  const Q = L.slice(-6);
  if (Q.length === 6 && Q[5].t - Q[0].t < 60 && Q.filter((x) => /grip/.test(x.acts)).length >= 2 && Q.filter((x) => /lay|drop/.test(x.acts)).length >= 2) {
    shown++;
    for (const x of Q.slice(-3)) { console.log(`${x.t}초 ${x.what} ${x.key} 쥔 것 ${x.hands} 선 데 ${x.p} 할 것 ${x.acts} 닿은 앎 ${JSON.stringify(x.know)}`); for (const y of x.top) console.log('     ', y); }
    L.length = 0;
  }
}
