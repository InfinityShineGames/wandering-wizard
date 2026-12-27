// 할 일을 고를 때 어느 갈래나 함께 쓰는 자: 가는 데 드는 것, 있다고 믿는 것들, 안 됐던 데, 걸음과 손의 차례
import { gap } from './memory.js';
export const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
const x15 = (v) => v * Math.sqrt(v);
// 못 견디게 된 만큼 0 ~ 100. 18까지는 아무렇지 않다. 지금 엔진의 식
export const press = (v) => (v <= 18 ? 0 : ((v - 18) / 82) * ((v - 18) / 82) * 100);
export const make = (C, M, W) => {
  // 가는 데 드는 것: 멀수록, 지칠수록, 게으를수록, 어두울수록. 지금 엔진의 식
  const cost = (m, d, dark) => d * (0.052 - 0.028 * m.nature.부지런 + 0.13 * x15(m.self.g.tired / 100)) + (dark > 0.6 ? d * 0.06 + m.nature.겁 * 4 : 0);
  // 있다고 믿는 것들: 그 자리에 놓인 것과 그릇에 든 것
  const stock = (m) => {
    const L = [];
    for (const o of C.first) {
      if (!o.p || m.on[o.i] !== 1) continue;
      const l = m.look[o.i];
      L.push({ like: o.kind, p: o.p, n: l ? (l.n ?? 1) : o.n, i: o.i, dry: 1 });
      for (const c of l ? (l.in ?? []) : (C.holds.get(o.i) ?? [])) if (c.n > 0.05) L.push({ like: c.like, p: o.p, n: c.n, i: o.i, in: 1 });
    }
    for (const o of m.more) {
      if (o.n <= 0) continue;
      L.push({ like: o.like, p: o.p, n: o.n, id: o.id });
      for (const c of o.look?.in ?? []) if (c.n > 0.05) L.push({ like: c.like, p: o.p, n: c.n, id: o.id, in: 1 });
    }
    /* 가까운 물가 셋 */ const S = C.shore.map((o) => [gap(m.self.p, o.p), o]).sort((a, b) => a[0] - b[0] || a[1].p[0] - b[1].p[0] || a[1].p[2] - b[1].p[2]);
    for (const [, o] of S.filter(([d, o], i) => i === 0 || S.slice(0, i).every(([, q]) => gap(q.p, o.p) > 2)).slice(0, 3)) L.push({ ...o, shore: 1 });
    return L;
  };
  // 안 됐던 데는 한동안 안 고른다
  const sour = (m, what, p, like) => {
    for (const f of m.fails) if (f.do === what && (like === undefined || f.like === like) && Math.abs(f.p[0] - p[0]) + Math.abs(f.p[2] - p[2]) < 0.3) return true;
    return false;
  };
  const free = (m) => m.self.hands.map((_, i) => ({ act: { do: 'part', how: 'drop', what: { hand: 0 } } }));
  // 걷기. 누웠거나 앉았으면 먼저 내려선다. 벌써 거기 있으면 걷지 않는다
  const go = (m, P, pace = 0.3) => {
    const s = W.start(m),
      far = P.some((q) => (q[0] - s.p[0]) * (q[0] - s.p[0]) + (q[2] - s.p[2]) * (q[2] - s.p[2]) > 0.02);
    return [
      ...(s.off ? [{ act: { do: 'pose', pose: 'stand', at: s.off } }] : []), /* 돌아갈 데 없이 막고 선 사람이 있으면 잠깐 기다렸다 간다 */ ...(far && W.held(m, P) ? [{ act: { do: 'rest' }, for: 5 }] : []), ...(far ? [{ act: { do: 'go', path: P, pace } }] : [])];
  };
  return { cost, stock, sour, free, go, gap };
};
