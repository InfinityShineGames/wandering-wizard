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
  let now = null,
    rev = -1;
  return {
    of,
    same: (k) => of(k) >= 0,
    table: T,
    // 지금 처음 그대로인 것: 처음 표의 몇째 → 번호
    now: () => {
      if (rev !== things.end()) {
        now = new Map();
        for (const o of things.all()) {
          const i = of(o.k);
          if (i >= 0) now.set(i, o.k);
        }
        rev = things.end();
      }
      return now;
    },
  };
};
