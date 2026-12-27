// 할 일을 고를 때 어느 갈래나 함께 쓰는 자: 가는 데 드는 것, 있다고 믿는 것들, 안 됐던 데, 걸음과 손의 차례
import { gap } from './memory.js';
export const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
const x15 = (v) => v * Math.sqrt(v),
  /* 밭 한 자리라고 치는 둘레(m). 잠정 */ AROUND = 4;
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
      L.push({ like: o.kind, p: o.p, n: l ? (l.n ?? 1) : o.n, i: o.i, ...(l?.turned ? { turned: l.turned } : {}), t: l?.t ?? m.start, ...(l?.wet ? { wet: l.wet } : {}), ...(o.marks ? { marks: o.marks } : {}), ...(o.twig !== undefined ? { twig: 1 } : {}) });
      for (const c of l ? (l.in ?? []) : (C.holds.get(o.i) ?? [])) if (c.n > 0.05) L.push({ like: c.like, p: o.p, n: c.n, i: o.i, in: 1, t: l?.t ?? m.start, ...(c.marks ? { marks: c.marks } : {}), ...(c.turned ? { turned: c.turned } : {}), ...(c.wet ? { wet: c.wet } : {}) });
    }
    for (const o of m.more) {
      if (o.n <= 0) continue;
      L.push({ like: o.like, p: o.p, n: o.n, id: o.id, t: o.t, ...(o.look?.wet ? { wet: o.look.wet } : {}), ...(o.marks ? { marks: o.marks } : {}), ...(o.look?.turned ? { turned: o.look.turned } : {}), ...(C.plants.length && C.plants.some((q) => Math.abs(q.p[0] - o.p[0]) + Math.abs(q.p[2] - o.p[2]) < 0.3) ? { twig: 1 } : {}) });
      for (const c of o.look?.in ?? []) if (c.n > 0.05) L.push({ like: c.like, p: o.p, n: c.n, id: o.id, in: 1, t: o.t, ...(c.marks ? { marks: c.marks } : {}), ...(c.turned ? { turned: c.turned } : {}), ...(c.wet ? { wet: c.wet } : {}) });
    }
    /* 가까운 물가 셋. 본 적 있는 데만 */ const S = C.shore.filter((o) => m.old || m.when[o.cell] !== undefined).map((o) => [gap(m.self.p, o.p), o]).sort((a, b) => a[0] - b[0] || a[1].p[0] - b[1].p[0] || a[1].p[2] - b[1].p[2]);
    for (const [, o] of S.filter(([d, o], i) => i === 0 || S.slice(0, i).every(([, q]) => gap(q.p, o.p) > 2)).slice(0, 3)) L.push({ like: o.like, p: o.p, n: o.n, shore: 1 });
    return L;
  };
  // 안 됐던 데는 한동안 안 고른다
  const sour = (m, what, p, like) => {
    let near = 0;
    for (const f of m.fails) {
      if (f.do !== what || (like !== undefined && f.like !== like)) continue;
      const d = Math.abs(f.p[0] - p[0]) + Math.abs(f.p[2] - p[2]);
      if (d < 0.3) return true;
      if (d < AROUND) near++;
    }
    /* 같은 것을 찾아 곁의 둘을 더듬었는데 다 비었으면, 그 둘레도 빈 줄로 안다. 보면 다시 안다 */ return what === 'grip' && like !== undefined && near >= 2;
  };
  // 본 데와 맞닿은 안 본 데. 가까운 것부터 몇 곳. 낯선 땅에 온 사람은 여기로 나아간다
  const edge = (m) => {
    if (m.old) return [];
    const N = C.rows,
      L = [];
    for (const c in m.when)
      for (const d of [1, -1, N, -N]) {
        const q = +c + d;
        if (q < 0 || q >= N * N || m.when[q] !== undefined || (Math.abs(d) === 1 && Math.floor(q / N) !== Math.floor(c / N))) continue;
        const p = C.midAt(q);
        L.push([gap(m.self.p, p), q, p]);
      }
    L.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return L.filter(([, q], i) => i === 0 || L[i - 1][1] !== q).slice(0, 6).map(([, q, p]) => ({ cell: q, p }));
  };
  const free = (m) => m.self.hands.map((_, i) => ({ act: { do: 'part', how: 'drop', what: { hand: 0 } } }));
  // 걷기. 누웠거나 앉았으면 먼저 내려선다. 벌써 거기 있으면 걷지 않는다
  const go = (m, P, pace = 0.3) => {
    const s = W.start(m),
      /* 막혀서 다시 가는 만큼 더 기다린다. 5초에서 두 배씩 20초까지 */ wait = Math.min(20, 5 * (1 << Math.min(6, m.jam && m.t - m.jam.t < 60 ? m.jam.n - 1 : 0))),
      far = P.some((q) => (q[0] - s.p[0]) * (q[0] - s.p[0]) + (q[2] - s.p[2]) * (q[2] - s.p[2]) > 0.02);
    return [
      ...(s.off ? [{ act: { do: 'pose', pose: 'stand', at: s.off } }] : []), /* 돌아갈 데 없이 막고 선 사람이 있으면 잠깐 기다렸다 간다 */ ...(far && W.held(m, P) ? [{ act: { do: 'rest' }, for: wait, queue: 1 }] : []), ...(far ? [{ act: { do: 'go', path: P, pace } }] : [])];
  };
  return { cost, stock, edge, sour, free, go, gap };
};
