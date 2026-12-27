// 한 물건을 함께 쥔 이들의 한 걸음. 저마다 가려는 만큼에서, 버티는 힘이 센 이일수록 덜 물러나며, 팔과 쥔 것이 닿는 만큼을 지킨다
// 모두가 팽팽하면 힘으로 무게를 매긴 평균 쪽으로 함께 간다. 둘이 맞서면 서고, 둘과 하나면 둘 쪽으로 끌린다. 넣은 차례와 상관없다
const sqrt = Math.sqrt;
// 매인 것 하나 { w: [[몇째, a, b], …], lo, hi }: 저마다의 자리를 (a, b)만큼 늘이고 돌려 더한 것의 길이가 lo 와 hi 사이다
// 둘의 사이는 [[i, 1, 0], [j, -1, 0]]. 굳은 막대의 가운데를 쥔 이는 두 끝을 쥔 이들의 자리에서 제 쥔 데를 셈한 것과의 사이다
export const spanOf = (w, P) =>
  w.reduce(
    ([x, z], [i, a, b]) => {
      const p = P(i);
      return [x + a * p[0] - b * p[1], z + b * p[0] + a * p[1]];
    },
    [0, 0],
  );
// L [{ p [x, z], d 가려는 만큼 [x, z], f 힘 }], T 매인 것들. 돌려주는 것 저마다 가는 만큼
export const tug = (L, T) => {
  const X = L.map((o) => [...o.d]),
    W = L.map((o) => 1 / Math.max(1e-6, o.f)),
    deg = Math.max(1, ...L.map((_, i) => T.filter((t) => t.w.some((x) => x[0] === i)).length)),
    was = T.map((t) => {
      const e = spanOf(t.w, (i) => L[i].p);
      return sqrt(e[0] * e[0] + e[1] * e[1]);
    });
  for (let n = 0; n < 240; n++) {
    const C = X.map(() => [0, 0]);
    let far = 0;
    T.forEach(({ w, lo, hi }, n) => {
      const [x, z] = spanOf(w, (i) => [L[i].p[0] + X[i][0], L[i].p[1] + X[i][1]]),
        d = sqrt(x * x + z * z) || 1e-9,
        /* 처음부터 벗어나 있었으면 그만큼은 봐준다. 걷는 것으로 당겨 붙이지 않는다 */ e = d > Math.max(hi, was[n]) ? d - Math.max(hi, was[n]) : d < Math.min(lo, was[n]) ? d - Math.min(lo, was[n]) : 0;
      if (!e) return;
      far = Math.max(far, Math.abs(e));
      const s = e / w.reduce((v, [i, a, b]) => v + (a * a + b * b) * W[i], 0) / d / deg;
      for (const [i, a, b] of w) {
        C[i][0] -= (a * x + b * z) * s * W[i];
        C[i][1] -= (a * z - b * x) * s * W[i];
      }
    });
    if (far < 1e-5) break;
    X.forEach((x, i) => {
      x[0] += C[i][0];
      x[1] += C[i][1];
    });
  }
  return X;
};
