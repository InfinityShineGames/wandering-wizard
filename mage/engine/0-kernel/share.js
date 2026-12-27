// 같은 초의 나눔. 여럿이 같은 것을 바랄 때 저마다 얼마를 갖나. 부른 차례는 답을 가르지 않는다
// 가까운 것이 같다고 보는 거리(m). 손 너비보다 훨씬 작다. 잠정
const SAME = 0.02;
// 온전한 것 have 개를 손에 가까운 것부터 하나씩. L [{ by, n 바라는 수, d 손에서의 거리 }]
// 끝에 남은 하나를 여럿이 함께 바라면 함께 쥔다. 돌려주는 것 { got: Map by → 수, both: 함께 쥔 이들 }
export const whole = (have, L) => {
  const got = new Map(L.map((w) => [w.by, 0])),
    both = [];
  let left = have;
  for (;;) {
    const Q = L.filter((w) => got.get(w.by) < w.n);
    if (!Q.length || left < 1) break;
    // 한 바퀴에 저마다 하나씩. 모자라면 가까운 쪽부터
    if (left >= Q.length) {
      for (const w of Q) got.set(w.by, got.get(w.by) + 1);
      left -= Q.length;
      continue;
    }
    const S = [...Q].sort((a, b) => a.d - b.d),
      edge = S[left - 1].d + SAME,
      sure = S.filter((w) => w.d < edge - 2 * SAME),
      tie = S.filter((w) => w.d >= edge - 2 * SAME && w.d <= edge);
    for (const w of sure) got.set(w.by, got.get(w.by) + 1);
    left -= sure.length;
    if (tie.length === left) for (const w of tie) got.set(w.by, got.get(w.by) + 1);
    else {
      // 남은 것이 이들의 수로 나뉘지 않는다. 하나씩 함께 쥔다
      for (let i = 0; i < left; i++) both.push(tie.map((w) => w.by));
    }
    break;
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
// 힘. 더한 값. L [[x, y, z], …]. 큰 것부터 더해 넣은 차례가 끝자리에 남지 않게 한다
export const sum = (L) => {
  const S = [...L].sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]),
    o = [0, 0, 0];
  for (const f of S) for (let i = 0; i < 3; i++) o[i] += f[i];
  return o;
};
