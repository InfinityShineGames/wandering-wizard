// 곁의 이(정 60, 인정 0.8)가 앉아 있는 이에게 굴러 오는 돌을 닿기 앞에 막거나 치우나. V 의 shield.mjs 를 본뜬 한 번
// node scenes/Y/other.mjs
import { K, RAW, L } from '../tmp/kit.mjs';
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
const R = 0.15,
  round = { ...K.kinds['돌'], parts: [{ rod: [[-0.2, R, 0], [0.2, R, 0]], r: R }] };
for (const near of [1, 0]) {
  const w = home([man(1, [near ? 1.2 : 12, 0, 1.5], { nature: { 인정: 0.8 }, likes: { 1: 60 }, body: { hunger: 5, thirst: 5, tired: 10, sleepy: 5, gut: 0 } }), man(2, [0, 0, 0], { at: { pose: 'sit' }, body: { hunger: 5, thirst: 5, tired: 40, sleepy: 40 } })], [{ kind: '돌63', at: { p: [6, 0, 6] } }], { sky: { air: { day: 30, night: 30 } }, start: 10 * 3600, force: { 2: [[{ act: { do: 'rest', bear: 100 }, for: 1e5 }]] }, more: { known: { lived: RAW }, kinds: { ...Object.fromEntries([...new Set(L.map((l) => l.like))].map((n) => [n, K.kinds[n]])), 돌63: round } } });
  w.run(1); w.mind(1).rel[2] ??= { like: 60, sore: 0, no: -1e9, base: 60 };
  const o = w.T.all().find((q) => q.kind === '돌63'), now = () => w.own.time.read.now(), P = [0, 0.05, 7.5], did = new Set();
  w.bench.sub.submit([['things.move', o.k, 1, o.at, { way: [P, P], from: now(), v: 0, end: now() + 1, q: [0, 0, 0, 1], falls: 1, go: { v: [0, 0, -9], w: [-9 / R, 0, 0] } }]]);
  let saw = null;
  for (let s = 1; s <= 10; s++) {
    w.run(1);
    const m = w.mind(1), q = m.movers.find((q) => q.like === '돌63');
    saw ??= q ? { s, v: q.v, soon: q.soon ?? null } : null;
    for (const c of m.doing?.acts ?? []) did.add(m.doing.what + ' ' + c.act.do + (c.act.how ? ':' + c.act.how : ''));
  }
  const m1 = w.mind(1);
  console.log(near ? '곁' : '먼 데', JSON.stringify({ 본것: saw, 한것: [...did], 사이: m1.rel?.[2] ?? null, 아는이: Object.keys(m1.folk), 앉은이상처: w.own.bodies.read.of(w.k(2)).wounds }));
}
