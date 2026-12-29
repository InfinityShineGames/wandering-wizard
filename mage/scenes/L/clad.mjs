// 하루-8: 마를 먹는 중에 입은 옷에 불이 붙으면 벗나. node scenes/L/clad.mjs [불붙는 때(초). 0이면 처음부터, -1이면 안 붙는다]
import fs from 'node:fs';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { steady } from '../../engine/test/skies.js';
import { load } from '../../engine/0-land/load.js';
import { compared } from '../../engine/2-mind/think.js';
import { looked } from '../../engine/2-mind/trust.js';
const { known: K, truth: B } = load('brook'),
  AT = +(process.argv[2] ?? 30),
  lived = JSON.parse(fs.readFileSync(new URL('../../engine/test/lived.json', import.meta.url))),
  r = (v, d = 1) => (typeof v === 'number' ? Math.round(v * 10 ** d) / 10 ** d : v);
const w = home([man(1, [0, 0, 0], { at: { pose: 'stand' }, clad: [{ kind: '옷' }], nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 60, thirst: 5, tired: 5, sleepy: 5, gut: 0 } })], [0, 1, 2].map((i) => ({ kind: '마', at: { p: [1, 0, 1 + 0.2 * i] } })), { ground: { ...ground(), rain: '개울물' }, start: 12 * 3600, more: { kinds: Object.fromEntries(['마', '돌', '개울물', '나뭇가지', '디딤나무', '재', '옷', '흙'].map((k) => [k, K.kinds[k]])), truth: B.kinds, known: { lived }, top: { sky: steady({}) } } }),
  me = w.k(1),
  M = w.bench.minds.get(me);
let was = '', at = null;
for (let t = 0; t < 360; t++) {
  if (t === AT) w.own.fire.do.light({ k: w.T.all().find((q) => q.kind === '옷').k, t: w.own.time.read.now() });
  w.run(1);
  const b = w.own.bodies.read.of(me),
    m = M.save(),
    s = m.self,
    a = b.hands?.act ?? s.act,
    c = compared.get(m) ?? compared.get(M);
  const line = `느낌 더위 ${s.g.heat} 추위 ${s.g.cold} 아픔 ${s.pain} 남은 아픔 ${s.aches} · 옷 ${s.worn.map((q) => 'lit' + (q.lit ?? 0) + ' 열' + (q.warm ?? q.heat ?? '-')).join()} · 하는 일 ${w.did(1).at(-1)?.do ?? '-'} → ${JSON.stringify(m.doing?.acts?.map((x) => [x.act.do, x.act.how, x.act.what?.like ?? x.act.pose].filter(Boolean).join(':')))}`;
  if (line !== was) console.log(`${t}초 ${line} · 상처 ${JSON.stringify(Object.fromEntries(Object.entries(b.wounds).map(([k, v]) => [k, r(v)])))}`);
  was = line;
  if (c && c.t !== at) {
    at = c.t;
    console.log('    견줌', JSON.stringify(c.L.slice(0, 5).map((o) => [o.what, o.key, r(o.v), o.sum ?? o.s ?? ''])).slice(0, 700), '· 고름', m.doing?.what, JSON.stringify(m.doing?.key));
  }
  if (!b.alive) { console.log(`${t}초 숨짐`); break; }
}
