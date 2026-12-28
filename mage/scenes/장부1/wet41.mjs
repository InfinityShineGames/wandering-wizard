// 41-2-2: 젖은 재료로 만들면 물이 물건이 되나. 남아 있는 「딴것이 되는 줄」 가운데 하나(초 빚기)와 벼리기
import { build } from '../../engine/3-run/build.js';
import { load, r, wild, ground, safe } from './lib.mjs';
import { land } from '../../engine/test/kit.js';
const { known: K, truth: B } = load('sky');
for (const as of ['초 빚기', '벼리기']) for (const wet of [0, 1]) console.log(as, '젖음', wet, safe(() => {
  const rr = B.turns.find((x) => x.as === as), ks = Object.keys(rr.of), way = Object.keys(rr.work)[0];
  const each = (k) => K.kinds[k].flows ? 1 : 0;
  const F = ks.map((k, i) => ({ kind: k, n: 1, at: { p: [i * 0.15, 0, 0] } }));
  const w = build(land(F, ground(), wild(null, { kinds: K.kinds, truth: B.kinds, top: { mats: B.mats, bare: B.bare, turns: B.turns, why: { ...B.why }, start: 36000 } })), { strict: true, people: [], minds: {} }), { own, sub, from } = w.bench, T = own.things.read;
  // 몫을 맞춘다: 첫째 1에 둘째를 같은 무게로
  if (as === '벼리기') own.things.do.shape?.(T.all().find((o) => o.kind === '도끼').k, null, { chip: 1 }); const O = T.all(), m0 = T.kg(O[0].k), m1 = T.kg(O[1].k), want = as === '초 빚기' ? m0 : m0 * 0.3;
  own.things.do.turn(O[1].k, {}); if (K.kinds[ks[1]].flows) own.things.do.gain({ kind: ks[1], n: want - O[1].n }, O[1].at, 901);
  if (wet) for (const o of T.all()) if (T.sips(o.k) > 0) own.things.do.turn(o.k, { wet });
  const before = T.all().map((o) => `${o.kind} ${r(o.n, 2)} ${r(T.kg(o.k))}kg 젖음 ${o.s.wet ?? 0}`).join(' + ');
  const m = from.turns.match(T.all()[0].k, 'work', way); if (!m) return before + ' 안 맞음';
  sub.submit(from.turns.into(m, { way }), T.all()[0].k);
  return before + ' → ' + T.all().map((o) => `${o.kind} ${r(o.n, 3)} ${r(T.kg(o.k))}kg 젖음 ${r(o.s.wet ?? 0)}`).join(' + ') + ' 밖 ' + JSON.stringify(sub.outside());
}));
