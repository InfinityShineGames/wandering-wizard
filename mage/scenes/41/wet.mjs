// 젖은 재료로 만들면 더 많이 나온다: 물의 무게가 재료로 바뀐다
import { build } from '../../engine/3-run/build.js';
import { load } from '../../engine/0-land/load.js';
import { land } from '../../engine/test/kit.js';
import { wild, ground } from '../../engine/test/kit4.js';
for (const [name, as] of [['sky', '바느질'], ['sky', '장작 패기'], ['brook', '끈 꼬기'], ['sky', '벼리기']]) {
  const { known: K, truth: B } = load(name), r = B.turns.find((x) => x.as === as), k = Object.keys(r.of)[0];
  for (const wet of [0, 0.5, 1]) {
    const w = build(land([{ kind: k, n: 4, at: { p: [0, 0, 0] }, ...(r.marks?.[k] ? { marks: r.marks[k] } : {}) }], ground(), wild(null, { kinds: K.kinds, truth: B.kinds, top: { mats: B.mats, bare: B.bare, spoil: B.spoil, first: [{ s: wet ? { wet } : {} }], turns: B.turns, why: { ...B.why }, start: 36000 } })), { strict: true, people: [], minds: {} }), { own, sub, from } = w.bench, T = own.things.read, o = T.all()[0], way = Object.keys(r.work)[0], m = from.turns.match(o.k, 'work', way);
    if (!m) { console.log(as, k, '안 맞음'); break; }
    const kg = T.kg(o.k); sub.submit(from.turns.into(m, { way }), o.k);
    console.log(name, as, k, 'x4 젖음', wet, kg.toFixed(3) + 'kg →', T.all().map((x) => x.kind + ' ' + x.n.toFixed(2) + ' 젖음 ' + (x.s.wet ?? 0) + ' ' + T.kg(x.k).toFixed(3) + 'kg').join(), '드는 일', (r.work[way] * kg).toFixed(0));
  }
}
