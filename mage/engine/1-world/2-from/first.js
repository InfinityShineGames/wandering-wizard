// 처음 표의 몇째와 똑같이 놓여 있나. 번호가 아니라 생김새와 자리로 비교한다. 똑같은 것을 바꿔 놓으면 같다고 나온다. 달린 것과 떨어진 것은 겉으로 다르다
const name = (o, w) => JSON.stringify([o.kind, o.at.twig !== undefined ? 1 : 0, o.shape ?? 0, o.marks ?? 0, w.p.map((v) => Math.round(v * 1000)), (w.q ?? [0, 0, 0, 1]).map((v) => Math.round(v * 1000))]);
import { bounds, boxOf, moved, heap, NOTURN } from '../../0-kernel/shape.js';
// 흐르는 것이 처음보다 이 몫보다 더 달라지면 달라진 것이 눈에 띈다. 잠정
const SEEM = 0.1;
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
    if (m && m[0] === w && m[2] === o.shape && m[3] === o.marks && m[4] === o.n && m[5] === o.at.twig) return m[1];
    const i = I.get(name(o, w)) ?? -1,
      /* 흐르는 것은 양이 모양이다. 눈에 띄게 줄거나 늘었으면 처음 그것이 아니다 */ j = i >= 0 && kinds[o.kind].flows && !o.shape && Math.abs(o.n - (table[i].n ?? 1)) > SEEM * (table[i].n ?? 1) ? -1 : i;
    M.set(k, [w, j, o.shape, o.marks, o.n, o.at.twig]);
    return j;
  };
  // 처음 표의 것들의 상자. 놓인 데는 표의 것이라 바뀌지 않는다
  const T = table.flatMap((o, i) => {
    if (!o.at.p) return [];
    /* 흐르는 것의 더미는 양에서 모양이 나온다 */ const L = (o.shape ?? kinds[o.kind].parts ?? [pile(o)]).map(boxOf),
      b = bounds(L);
    return [{ i, hung: o.at.twig !== undefined, p: o.at.p, boxes: L.map((x) => moved(x, o.at.p, o.at.q ?? NOTURN)), wide: Math.max(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]) }];
  });
  const now = new Map() /* 처음 표의 몇째 → 번호 */,
    same = new Map() /* 처음 표의 몇째 → 거기 똑같이 놓인 것들. 하나만 now 이고 나머지는 rest 다 */,
    rest = new Set(),
    WAS = new Map() /* 번호 → 몇째 */;
  let seen = -1;
  // 똑같이 놓인 것이 여럿이면 많은 것이 처음의 것이다. 양까지 같으면 상태로 가른다. 번호로 가르지 않는다
  const sure = (i) => {
    const L = [...(same.get(i) ?? [])].map((k) => [k, things.of(k)]).sort(([a, x], [b, y]) => y.n - x.n || (JSON.stringify(x.s) < JSON.stringify(y.s) ? -1 : JSON.stringify(x.s) > JSON.stringify(y.s) ? 1 : a - b));
    now.delete(i);
    if (L.length) now.set(i, L[0][0]);
    for (const [k] of L) rest.delete(k);
    for (const [k] of L.slice(1)) rest.add(k);
  };
  const put = (k) => {
    const i = things.of(k) ? of(k) : null,
      w = WAS.get(k);
    if (w !== undefined && w >= 0) {
      same.get(w).delete(k);
      if (w !== i) sure(w);
    }
    rest.delete(k);
    WAS.delete(k);
    if (i === null) return;
    WAS.set(k, i);
    if (i < 0) return void rest.add(k);
    (same.get(i) ?? same.set(i, new Set()).get(i)).add(k);
    sure(i);
  };
  // 자리가 바뀐 것만 다시 가른다
  const sort = () => {
    fresh();
    /* 상태는 자리가 그대로여도 달라지므로, 여럿이 겹친 데는 물을 때마다 다시 고른다 */ for (const [i, S] of same) if (S.size > 1) sure(i);
  };
  const fresh = () => {
    const s = seen < 0 ? null : things.moved(seen);
    if (!s) {
      now.clear();
      same.clear();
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
    table: T,
    // 지금 처음 그대로인 것: 처음 표의 몇째 → 번호
    now: () => (sort(), now),
    // 처음 그대로가 아닌 것들의 번호
    rest: () => (sort(), rest),
  };
};
