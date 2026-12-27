// 같은 초의 나눔. 여럿이 같은 것을 바랄 때 저마다 얼마를 갖나. 부른 차례는 답을 가르지 않는다
// 가까운 것이 같다고 보는 거리(m). 손 너비보다 훨씬 작다. 잠정
const SAME = 0.02;
// 온전한 것 have 개를 손에 가까운 것부터 하나씩. 베어 먹던 하나가 섞여 있으면 그것도 하나로 센다
// L [{ by, n 바라는 수, d 손에서의 거리 }]. 바란 손보다 적게 남으면 남은 것을 그 손들이 함께 쥔다
// 돌려주는 것 { got: Map by → 양, both: [{ by: [함께 쥔 이들], n }] }
export const whole = (have, L) => {
  const cnt = new Map(L.map((w) => [w.by, 0])),
    S = [...L].sort((a, b) => a.d - b.d || (a.by < b.by ? -1 : 1)),
    both = [];
  let left = Math.ceil(have - 1e-9);
  const miss = left - have; /* 온전하지 않은 하나에서 모자란 만큼 */
  for (;;) {
    const Q = S.filter((w) => cnt.get(w.by) < Math.ceil(w.n - 1e-9));
    if (!Q.length || left < 1) break;
    // 한 바퀴에 저마다 하나씩. 모자라면 가까운 쪽부터
    if (left >= Q.length) {
      for (const w of Q) cnt.set(w.by, cnt.get(w.by) + 1);
      left -= Q.length;
      continue;
    }
    const edge = Q[left - 1].d + SAME,
      sure = Q.filter((w) => w.d < edge - 2 * SAME),
      tie = Q.filter((w) => w.d >= edge - 2 * SAME && w.d <= edge);
    for (const w of sure) cnt.set(w.by, cnt.get(w.by) + 1);
    left -= sure.length;
    if (tie.length === left) for (const w of tie) cnt.set(w.by, cnt.get(w.by) + 1);
    else both.push({ by: tie.map((w) => w.by), n: left });
    left = 0;
  }
  const got = new Map(cnt);
  /* 베어 먹던 것은 마지막에 남은 하나다 */ if (miss > 1e-9 && !left) {
    if (both.length) both[0].n -= miss;
    else {
      const w = S.findLast((w) => got.get(w.by) > 0);
      if (w) got.set(w.by, got.get(w.by) - miss);
    }
  }
  return { got, both };
};
// 흐르는 것 have kg. L [{ by, n 바라는 양, rate 한 초에 받는 양 }]. 저마다 제 빠르기로 뜨다가 다 뜬 이는 멈추고, 바닥나면 함께 멈춘다
export const flow = (have, L) => {
  const got = new Map(L.map((w) => [w.by, 0]));
  let left = have,
    Q = L.filter((w) => w.n > 0 && w.rate > 0);
  while (Q.length && left > 1e-9) {
    const r = Q.reduce((s, w) => s + w.rate, 0),
      t = Math.min(left / r, ...Q.map((w) => (w.n - got.get(w.by)) / w.rate));
    for (const w of Q) got.set(w.by, got.get(w.by) + w.rate * t);
    left -= r * t;
    Q = Q.filter((w) => w.n - got.get(w.by) > 1e-9);
  }
  return got;
};
// 자리. 겹치면 저마다 온 쪽으로, 서로 닿는 데까지 물러난다. 한 물건(k)을 함께 놓는 이들은 서로 비키지 않는다. L [{ by, k, p, from, boxes }]. over(a, b) 두 상자가 겹친 깊이
const BACK = 0.05;
export const room = (L, over) => {
  const R = L.map((w) => {
    const x = w.from[0] - w.p[0],
      z = w.from[2] - w.p[2],
      n = Math.sqrt(x * x + z * z);
    return { ...w, u: n > 1e-6 ? [x / n, z / n] : null, s: 0 };
  });
  const at = (w) => w.boxes.map((b) => ({ ...b, c: [b.c[0] + w.u[0] * w.s, b.c[1], b.c[2] + w.u[1] * w.s] }));
  // 온 쪽이 없으면(그 자리에 서 있었으면) 상대의 반대쪽
  for (const a of R)
    if (!a.u) {
      const b = R.find((o) => o !== a && o.u) ?? null;
      a.u = b ? [-b.u[0], -b.u[1]] : [0, 0];
    }
  for (let i = 0; i < 40; i++) {
    const hit = R.filter((a) => R.some((b) => b !== a && (a.k === undefined || b.k !== a.k) && at(a).some((x) => at(b).some((y) => over(x, y) > 0.02))));
    if (!hit.length) break;
    for (const a of hit) a.s += BACK;
  }
  return new Map(R.map((w) => [w.by, [w.p[0] + w.u[0] * w.s, w.p[1], w.p[2] + w.u[1] * w.s]]));
};
// 힘. 더한 값. L [[x, y, z], …]. 큰 것부터 더해 넣은 차례가 끝자리에 남지 않게 한다
export const sum = (L) => {
  const S = [...L].sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]),
    o = [0, 0, 0];
  for (const f of S) for (let i = 0; i < 3; i++) o[i] += f[i];
  return o;
};
