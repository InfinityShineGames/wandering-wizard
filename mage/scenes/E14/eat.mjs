// 배고픔 80인 이가 언제 먹나. 고를 때마다 앞의 셋과 따진 것을 적는다. 가는 길에 빈 양동이가 있어 한 걸음에 오르려다 멎는다. node scenes/E14/eat.mjs [초] [배고픔] [적을 앞의 수]
import { yard } from '../tmp/kit.mjs';
import { compared } from '../../engine/2-mind/think.js';
const [S = 1800, HUNGER = 80, SHOW = 3] = process.argv.slice(2).map(Number);
const w = yard({ n: 12, food: ['익은 마', '익은 마'], h: 10, H: 0, who: { p: [0, 0, 2.2], at: {}, nature: { 성미: 0.3 }, body: { hunger: HUNGER } } });
const T = w.own.things.read, k = w.k(1);
let last = null, ate = null;
for (let s = 1; s <= S && ate === null; s++) {
  w.run(1); const M = w.bench.minds.get(k).save(), c = compared.get(M), d = M.doing;
  if (c && c !== last) { last = c;
    console.log(s, c.quick ? '새것만' : '온', '느낌', Object.entries(M.self.g).filter(([, v]) => v > 1).map(([g, v]) => g + Math.round(v)).join(' '), T.pose(k), T.at(k, w.own.time.read.now()).p.map((v) => v.toFixed(1)).join(), '| 하는', d ? d.what + JSON.stringify(d.key) : '-', '\n   차례', c.L.slice(0, SHOW).map((o) => `${o.what}${JSON.stringify(o.key)} D${o.D?.toFixed(1)} 잃 ${[0, 5, 30, 60].map((t) => Math.round(o.loss(t))).join('/')}`).join('\n        '), '\n   따진', c.mused?.L.length + '/' + c.mused?.all, c.mused?.L.slice(0, 12).map((o) => `${o.what}:${(+o.e).toFixed(1)}→${o.v === null ? 'x' : (+o.v).toFixed(1)}`).join(' '));
  }
  if (w.did(1).some((x) => x.do === 'gulp' && x.n > 0)) ate = s;
}
console.log('다 삼킨 초', ate, w.did(1).slice(0, 12).map((x) => (x.how ?? x.act.pose ?? x.do) + (x.no ? '안됨' : '')).join(' ')); process.exit();
