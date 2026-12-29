// 세계의 양동이는 하나인데 기억에 몇 줄로 남나. node scenes/side/pail.mjs [분]
import { yard } from '../tmp/kit.mjs';
const w = yard({ n: 10, H: 0, who: { nature: { 성미: 0.2 } } }), T = w.own.things.read;
let last = '';
for (let s = 1; s <= +(process.argv[2] ?? 16) * 60; s++) {
  w.run(1);
  const t = w.own.time.read.now(), m = w.mind(1),
    real = T.all().filter((o) => o.kind === '양동이').map((o) => JSON.stringify(o.at.p ? { p: T.at(o.k, t).p.map((v) => +v.toFixed(2)), on: o.at.on } : Object.keys(o.at))).join(),
    mem = m.more.filter((o) => o.like === '양동이').map((o) => `#${o.id} n${o.n} (${o.p}) 본 때 ${o.t - t}`).join(' | ') + ' 처음 표 ' + m.on.map((x, i) => (x && w.land?.known?.first?.[i]?.kind === '양동이' ? i : '')).filter((x) => x !== '').join(),
    q = real + ' ‖ ' + mem.replace(/본 때 -?\d+/g, '');
  if (q !== last) console.log(`${s}초 ${m.self.pose} (${m.self.p.map((v) => v.toFixed(1))}) 세계 ${real} ‖ 기억 ${mem}`);
  last = q;
}
