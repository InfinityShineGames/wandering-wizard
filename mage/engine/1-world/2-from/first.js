// 처음 표의 몇째와 똑같이 놓여 있나. 번호가 아니라 생김새와 자리로 비교한다. 똑같은 것을 바꿔 놓으면 같다고 나온다
const name = (o, w) => JSON.stringify([o.kind, o.shape ?? 0, o.marks ?? 0, w.p.map((v) => Math.round(v * 1000)), (w.q ?? [0, 0, 0, 1]).map((v) => Math.round(v * 1000))]);
export const make = ({ things, table }) => {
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
  return { of, same: (k) => of(k) >= 0, keys: () => things.all().map((o) => o.k) };
};
