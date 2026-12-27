// 한 물건을 함께 쥔 이들의 한 걸음. 저마다 가려는 만큼에서, 버티는 힘이 센 이일수록 덜 물러나며, 팔과 쥔 것이 닿는 만큼을 지킨다
// 모두가 팽팽하면 힘으로 무게를 매긴 평균 쪽으로 함께 간다. 둘이 맞서면 서고, 둘과 하나면 둘 쪽으로 끌린다. 넣은 차례와 상관없다
const sqrt = Math.sqrt;
// L [{ p [x, z], d 가려는 만큼 [x, z], f 힘 }], T [[몇째, 몇째, 가장 가까이, 가장 멀리], …]. 돌려주는 것 저마다 가는 만큼
export const tug = (L, T) => {
  const X = L.map((o) => [...o.d]),
    W = L.map((o) => 1 / Math.max(1e-6, o.f)),
    deg = Math.max(1, ...L.map((_, i) => T.filter((t) => t[0] === i || t[1] === i).length));
  for (let n = 0; n < 240; n++) {
    const C = X.map(() => [0, 0]);
    let far = 0;
    for (const [i, j, lo, hi] of T) {
      const x = L[j].p[0] + X[j][0] - L[i].p[0] - X[i][0],
        z = L[j].p[1] + X[j][1] - L[i].p[1] - X[i][1],
        d = sqrt(x * x + z * z) || 1e-9,
        /* 처음부터 벗어나 있었으면 그만큼은 봐준다. 걷는 것으로 당겨 붙이지 않는다 */ was = sqrt((L[j].p[0] - L[i].p[0]) * (L[j].p[0] - L[i].p[0]) + (L[j].p[1] - L[i].p[1]) * (L[j].p[1] - L[i].p[1])),
        e = d > Math.max(hi, was) ? d - Math.max(hi, was) : d < Math.min(lo, was) ? d - Math.min(lo, was) : 0;
      if (!e) continue;
      far = Math.max(far, Math.abs(e));
      const s = e / (W[i] + W[j]) / d / deg;
      C[i][0] += x * s * W[i];
      C[i][1] += z * s * W[i];
      C[j][0] -= x * s * W[j];
      C[j][1] -= z * s * W[j];
    }
    if (far < 1e-5) break;
    X.forEach((x, i) => {
      x[0] += C[i][0];
      x[1] += C[i][1];
    });
  }
  return X;
};
