// 검토 72-7: 추운 사람이 먼 불에 가나. 거리마다 무엇을 견주었나. node scenes/하루8/far.mjs <거리,…> [분] [줄 수]
import { yard } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
const [DS = '2.5,6.6', MIN = '40', ROWS = '5'] = process.argv.slice(2),
  r = (v, d = 2) => (typeof v === 'number' ? Math.round(v * 10 ** d) / 10 ** d : v);
for (const d of DS.split(',').map(Number)) {
  const q = [-3 + d * 0.85, 0, 2 - d * 0.53],
    w = yard({ food: [], x: 30, n: 0, H: 0, h: 21, sky: { air: { day: 2, night: 2 }, wind: 0.5, cover: 0.5, rain: 0 }, more: [0, 1, 2].map((i) => ({ kind: '나뭇가지', at: { p: [q[0], 0.1 * i, q[2]] } })), who: { body: { cold: 45, sleepy: 5, hunger: 5, thirst: 5 } }, init: (w) => { for (const o of w.T.all().filter((o) => o.kind === '나뭇가지')) w.own.fire.do.light({ k: o.k, t: w.own.time.read.now() }); } }),
    M = w.bench.minds.get(w.k(1));
  let last;
  console.log(`== 불까지 ${d}m`);
  for (let t = 0; t < +MIN * 60; t += 2) {
    w.run(2);
    const m = M.save(), c = compared.get(m);
    if (!c || c === last) continue;
    last = c;
    const fires = w.bench.from.burn.fires?.().length ?? '-', p = m.self.p;
    console.log(`${t}초 ${m.doing?.what} ${JSON.stringify(m.doing?.key)} · 추위 ${r(m.self.g.cold)} · 불까지 ${r(Math.hypot(p[0] - q[0], p[2] - q[2]))}m · 산 불 ${fires} · 아는 불 ${m.more.filter((o) => o.look?.lit && o.n > 0).length + Object.values(m.look).filter((o) => o?.lit).length}`);
    for (const x of c.L.slice(0, +ROWS)) console.log('     ', JSON.stringify({ what: x.what, key: x.key, D: r(x.D), win: r(x.win), ...((q) => ({ cold: q?.to && r(q.to.cold), gain: r(q?.gain), toil: r(q?.toil) }))(x.tell?.()) }).slice(0, 200));
  }
}
