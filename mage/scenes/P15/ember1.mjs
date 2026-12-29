// 재에 묻은 가지 숯을 5분마다: 불의 세기 · 공기 몫 · 잃는 몫 · 온도 · 둘레
import { scene, ground } from '../../engine/test/kit4.js';
import { load } from '../../engine/0-land/load.js';
const { truth: B, known: K } = load('brook');
const cov = process.argv[2] ?? '재', kg = +(process.argv[3] ?? 1), kind = process.argv[4] ?? '나뭇가지';
const w = scene([{ kind, at: { p: [0, 0, 0] } }, ...(kg ? [{ kind: cov, n: kg, at: { p: [0, +(process.argv[5] ?? 0.17), 0] } }] : [])], { more: { kinds: { [kind]: K.kinds[kind], [cov]: K.kinds[cov] }, truth: B.kinds, top: { turns: B.turns, first: [{ s: { burnt: 0.8, heat: 600 } }, {}] } } });
const T = w.own.things.read, k = T.all()[0].k; w.own.fire.do.light({ k, t: w.own.time.read.now(), W: 500, ember: 2 });
const r = (v) => (typeof v === 'number' ? +v.toPrecision(3) : v);
console.log(JSON.stringify(K.kinds[kind]), T.dry(k));
for (let i = 0; i <= 72; i++) {
  const o = T.of(k), f = w.own.fire.read.of(k);
  if (!o || !f || i % (i < 12 ? 1 : 6) === 0) { const s = f && w.bench.from.burn.strength(w.fires()[0]);
  console.log(i * 5, o && r(o.s.burnt), o && r(T.dry(k)), 'T', o && r(o.s.heat), s && ['s', s.s, 'l', s.l, 'W0', s.W0, 'W', s.W, 'own', s.own, 'reach', s.reach, 'e', s.ember].map(r).join(' '), '|', T.all().filter((q) => q.k !== k).map((q) => q.kind + r(q.n) + JSON.stringify(q.at.smear ? 'smear' : q.at.p?.map(r)) + r(q.s.heat ?? 0)).join(' ')); }
  if (!o || !f) break; w.run(300);
}
