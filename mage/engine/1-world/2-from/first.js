// 처음 표의 몇째와 똑같이 놓여 있나. 번호가 아니라 생김새와 자리로 비교한다. 똑같은 것을 바꿔 놓으면 같다고 나온다
const name = (o) => (o.at.p ? JSON.stringify([o.kind, o.shape ?? 0, o.marks ?? 0, o.at.p.map((v) => Math.round(v * 1000)), (o.at.q ?? [0, 0, 0, 1]).map((v) => Math.round(v * 1000))]) : '');
export const make = ({ things, table }) => {
  // table: 처음 물건의 겉모습 [{ kind, p, q, shape, marks }]. known 의 것
  const I = new Map();
  table.forEach((o, i) => {
    const k = name({ kind: o.kind, shape: o.shape, marks: o.marks, at: { p: o.p, q: o.q } });
    if (!I.has(k)) I.set(k, i);
  });
  const M = new Map() /* 번호 → [자리, 몇째] */;
  const of = (k) => {
    const o = things.of(k);
    if (!o?.at.p) return -1;
    const m = M.get(k);
    if (m && m[0] === o.at && m[2] === o.shape && m[3] === o.marks) return m[1];
    const i = I.get(name(o)) ?? -1;
    M.set(k, [o.at, i, o.shape, o.marks]);
    return i;
  };
  return { of, same: (k) => of(k) >= 0, keys: () => things.all().map((o) => o.k) };
};
