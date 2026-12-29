// 마음-1. 깨어 누워 쉬는 이 앞에 놓인 나뭇가지에 불이 붙는다. 언제 다시 고르고 얼마나 데나. 짝: 불이 안 붙음, 멀리서 붙음. node scenes/G13/fire.mjs [가까이(m) …]
import { home } from '../../engine/test/home.js';
import { man } from '../../engine/test/kit.js';
import { ground } from '../../engine/test/kit4.js';
import { laid } from '../../engine/test/lives.js';
import { K, B, RAW } from '../tmp/kit.mjs';
export const beside = (far, { lit = 1, sec = 180, log } = {}) => {
  const kinds = Object.fromEntries(['마', '개울물', '침대', '나뭇가지', '돌', '재', '옷', '흙'].map((k) => [k, structuredClone(K.kinds[k])])),
    F = laid([0, 0.12, 0.24, 0.36].map((x) => ({ kind: '나뭇가지', at: { p: [x - 0.18, 0, far] } }))),
    w = home([man(1, [0, 0, 0], { nature: { 부지런: 0.5, 성미: 0.5, 겁: 0.5 }, body: { hunger: 5, thirst: 5, tired: 60, sleepy: 10, gut: 0 } })], F.F, { ground: ground(), start: 10 * 3600, more: { kinds, mats: structuredClone(B.mats), truth: B.kinds, known: { lived: structuredClone(RAW) }, top: F.top } }),
    T = w.own.things;
  w.run(20);
  const p0 = w.at(1), pose = w.mind(1).self.pose, act = w.mind(1).self.act?.do;
  if (lit) for (const o of T.read.all().filter((x) => x.kind === '나뭇가지')) w.bench.sub.submit([['things.turn', o.k, { heat: 700 - (o.s.heat ?? 0) }], ['fire.light', { k: o.k, t: w.own.time.read.now() }]], 0);
  let off = null, sore = null, was = '';
  for (let s = 1; s <= sec; s++) {
    w.run(1);
    globalThis.PEEK?.(w, s);
    const m = w.mind(1), p = w.at(1), a = m.self.pain ?? 0, q = `${m.doing?.what} ${JSON.stringify(m.doing?.key)}`;
    if (a > 5) sore ??= s;
    if (off === null && Math.hypot(p[0] - p0[0], p[2] - p0[2]) > 0.3) off = s;
    if (log && (q !== was || s % 20 === 0)) console.log(s, p.map((v) => v.toFixed(1)).join(), m.self.pose, m.self.asleep ? '잠' : '깸', '아픔', a, '상처', m.self.g.hurt, q, JSON.stringify(m.why));
    was = q;
  }
  const b = w.own.bodies.read.of(w.k(1));
  return { pose, off, sore, wounds: b.wounds, burn: Math.round(b.g?.hurt ?? -1), alive: b.alive };
};
if (process.argv[1].endsWith('fire.mjs')) for (const far of process.argv.length > 2 ? process.argv.slice(2).map(Number) : [0.5, 0.7, 1, 3]) for (const lit of [1, 0]) console.log(far, lit ? '불' : '안 붙음', JSON.stringify(beside(far, { lit, log: process.env.LOG })));
