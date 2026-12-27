// 처음 표의 몇째와 똑같이 놓여 있나. 번호가 아니라 생김새와 자리로 비교한다. 똑같은 것을 바꿔 놓으면 같다고 나온다
const name = (o, w) => JSON.stringify([o.kind, o.shape ?? 0, o.marks ?? 0, w.p.map((v) => Math.round(v * 1000)), (w.q ?? [0, 0, 0, 1]).map((v) => Math.round(v * 1000))]);
import { bounds, boxOf, moved, heap, NOTURN } from '../../0-kernel/shape.js';
export const make = ({ things, table, kinds }) => {
  const pile = (o) => heap(things.vol(o.kind, o.n ?? 1));
  // table: 처음 물건의 겉모습 [{ kind, at, shape, marks }]. known 의 것
  const I = new Map();
  table.forEach((o, i) => {
    if (!o.at.p) return;
    const k = name(o, o.at);
    if (!I.has(k)) I.set(k, i);
  });
  const M = new Map() /* 번호 → [자리, 몇째] */;
  const of = (k) => {
    const o = things.of(k);
    if (!o || !things.still(k)) return -1;
    const w = things.at(k, 0),
      m = M.get(k);
    if (m && m[0] === w && m[2] === o.shape && m[3] === o.marks) return m[1];
    const i = I.get(name(o, w)) ?? -1;
    M.set(k, [w, i, o.shape, o.marks]);
    return i;
  };
  // 처음 표의 것들의 상자. 놓인 데는 표의 것이라 바뀌지 않는다
  const T = table.flatMap((o, i) => {
    if (!o.at.p) return [];
    /* 흐르는 것의 더미는 양에서 모양이 나온다 */ const L = (o.shape ?? kinds[o.kind].parts ?? [pile(o)]).map(boxOf),
      b = bounds(L);
    return [{ i, p: o.at.p, boxes: L.map((x) => moved(x, o.at.p, o.at.q ?? NOTURN)), wide: Math.max(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]) }];
  });
  const now = new Map() /* 처음 표의 몇째 → 번호 */,
    rest = new Set(),
    WAS = new Map() /* 번호 → 몇째 */;
  let seen = -1;
  const put = (k) => {
    const i = things.of(k) ? of(k) : null,
      w = WAS.get(k);
    if (w !== undefined && w >= 0 && now.get(w) === k) now.delete(w);
    rest.delete(k);
    WAS.delete(k);
    if (i === null) return;
    WAS.set(k, i);
    if (i >= 0) now.set(i, k);
    else rest.add(k);
  };
  // 자리가 바뀐 것만 다시 가른다
  const sort = () => {
    const s = seen < 0 ? null : things.moved(seen);
    if (!s) {
      now.clear();
      rest.clear();
      WAS.clear();
      for (const o of things.all()) put(o.k);
      seen = things.moved(Infinity).to;
      return;
    }
    for (const k of new Set(s.ks)) put(k);
    seen = s.to;
  };
  return {
    of,
    same: (k) => of(k) >= 0,
    table: T,
    // 지금 처음 그대로인 것: 처음 표의 몇째 → 번호
    now: () => (sort(), now),
    // 처음 그대로가 아닌 것들의 번호
    rest: () => (sort(), rest),
  };
};
