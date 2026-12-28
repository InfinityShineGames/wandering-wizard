import './line.js';
import test from 'node:test';
import ok from 'node:assert/strict';
import { meet, soon } from '../0-kernel/meet.js';
import { chance } from '../0-kernel/rand.js';
const dist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2),
  R = 0.22;
test('마주 걷는 둘은 어떤 거리에서 만나도 뚫지 않고 닿은 데서 선다', () => {
  for (let i = 0; i < 120; i++) {
    let a = [0, 0],
      b = [4 + i * 0.05, 0];
    for (let s = 0; s < 12; s++) {
      const [x, y] = meet([
        { p: a, d: [1.4, 0], r: R },
        { p: b, d: [-1.4, 0], r: R },
      ]);
      a = x.p;
      b = y.p;
      ok.ok(b[0] - a[0] > 2 * R - 1e-4, `${i} ${s} ${b[0] - a[0]}`);
    }
    ok.ok(Math.abs(dist(a, b) - 2 * R) < 1e-3);
  }
});
test('비켜 걸으면 스치며 지나간다. 앞사람을 따라잡으면 그 빠르기로 간다', () => {
  let a = [0, 0],
    b = [4, 0.1];
  for (let s = 0; s < 8; s++) {
    const [x, y] = meet([
      { p: a, d: [1.4, -0.5], r: R },
      { p: b, d: [-1.4, 0.2], r: R },
    ]);
    a = x.p;
    b = y.p;
  }
  ok.ok(a[0] > b[0] + 1);
  const [c, d] = meet([
    { p: [0, 0], d: [2, 0], r: R },
    { p: [1, 0], d: [0.5, 0], r: R },
  ]);
  ok.ok(Math.abs(d.p[0] - 1.5) < 1e-9 && Math.abs(c.p[0] - (1.5 - 2 * R)) < 1e-4, JSON.stringify([c, d]));
});
test('넣은 차례를 바꿔도 답이 같고, 아무도 겹치지 않는다', () => {
  for (let k = 0; k < 200; k++) {
    const L = [];
    for (let i = 0; i < 6; i++) {
      const p = [chance(k, i, 0, 'x') * 3, chance(k, i, 0, 'z') * 3];
      if (L.every((o) => dist(o.p, p) > 2 * R)) L.push({ p, d: [chance(k, i, 1, 'x') * 3 - 1.5, chance(k, i, 1, 'z') * 3 - 1.5], r: R });
    }
    const A = meet(L),
      o = [...L.keys()].reverse(),
      B = meet(o.map((i) => L[i]));
    o.forEach((i, j) => ok.ok(dist(A[i].p, B[j].p) < 1e-6, `${k} ${i} ${JSON.stringify([A[i].p, B[j].p])}`));
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) ok.ok(dist(A[i].p, A[j].p) > 2 * R - 1e-3, `${k} ${dist(A[i].p, A[j].p)}`);
  }
});
test('벽에서는 갈 수 있는 데까지만 간다. 몇 초 뒤 닿는지 미리 안다', () => {
  const [a] = meet([{ p: [0, 0], d: [2, 0], r: R }], (p, q, y) => ({ f: q[0] > 1 ? Math.max(0, (1 - p[0]) / (q[0] - p[0])) : 1, y }));
  /* 앞사람이 벽에 서면 뒷사람은 그 몸 앞에서 선다 */ const [b, c] = meet([{ p: [0, 0], d: [2, 0], r: R }, { p: [-0.5, 0], d: [2, 0], r: R }], (p, q, y) => ({ f: q[0] > 1 ? Math.max(0, (1 - p[0]) / (q[0] - p[0])) : 1, y }));
  ok.ok(Math.abs(b.p[0] - 1) < 1e-6 && b.p[0] - c.p[0] > 2 * R - 1e-3, JSON.stringify([b, c]));
  ok.ok(Math.abs(a.p[0] - 1) < 1e-9 && a.wall);
  ok.ok(Math.abs(soon({ p: [0, 0], v: [1, 0], r: R }, { p: [5, 0], v: [-1, 0], r: R }, 4) - (5 - 2 * R) / 2) < 1e-9);
  ok.equal(soon({ p: [0, 0], v: [1, 0], r: R }, { p: [5, 3], v: [-1, 0], r: R }, 4), null);
});
