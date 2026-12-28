// 물의 계산. 얕은 물이 낮은 데로 퍼지는 것과, 물길에 이만큼 흐를 때의 물낯. 누구의 땅인지, 비인지 샘인지 모른다
const sqrt = Math.sqrt;
// 세제곱근의 제곱. 제곱근에서 다가간다(기기마다 같게)
const p23 = (v) => {
  let c = sqrt(sqrt(v)) || 1e-9;
  for (let i = 0; i < 7; i++) c -= (c - v / (c * c)) / 3;
  return c * c;
};
// 높은 칸부터의 차례. z 칸마다의 높이
export const order = (z) => {
  const n = z.length,
    K = new Float64Array(n),
    O = new Int32Array(n);
  /* 높이를 1/10mm로 끊고 같으면 칸의 차례 */ for (let c = 0; c < n; c++) K[c] = -Math.round(z[c] * 1e4) * 65536 + c;
  K.sort();
  for (let i = 0; i < n; i++) O[i] = K[i] - Math.floor(K[i] / 65536) * 65536;
  return O;
};
// 얕은 물을 한 번 퍼뜨린다. 높은 칸부터 낮은 이웃으로 넘겨, 한 번에 비탈 끝까지 내려간다. 옮긴 깊이의 합을 돌려준다
// LOSS 칸마다 떨어지며 잃은 만큼(옮긴 깊이 × 물낯의 차이, m²)을 더해 둔다
// N 한 줄의 칸 · Z 바닥의 높이 · W 물의 깊이(여기서 바뀐다) · F 흙에 붙어 흐르지 않는 얇은 막 · STAY 넘겨주지 않는 칸(물길, 땅의 끝) · E S 벽이 가른 데(오른쪽, 아래쪽). 벽 밑으로는 더디게 샌다
const LEAST = 1e-5;
export const spread = ({ N, O, Z, W, F, STAY, E, S, LOSS }) => {
  let all = 0;
  for (let i = 0; i < O.length; i++) {
    const c = O[i],
      m = W[c] - F[c];
    if (m <= 0 || STAY[c]) continue;
    const h = Z[c] + W[c];
    let a = h - Z[c + 1] - W[c + 1],
      b = h - Z[c - 1] - W[c - 1],
      d = h - Z[c + N] - W[c + N],
      g = h - Z[c - N] - W[c - N];
    a = a > LEAST ? (E?.[c] ? a / 8 : a) : 0;
    b = b > LEAST ? (E?.[c - 1] ? b / 8 : b) : 0;
    d = d > LEAST ? (S?.[c] ? d / 8 : d) : 0;
    g = g > LEAST ? (S?.[c - N] ? g / 8 : g) : 0;
    const s = a + b + d + g;
    if (!s) continue;
    const q = Math.min(m, Math.max(a, b, d, g) / 2) / s;
    W[c + 1] += a * q;
    W[c - 1] += b * q;
    W[c + N] += d * q;
    W[c - N] += g * q;
    W[c] -= s * q;
    all += s * q;
    if (LOSS) LOSS[c] += (a * a + b * b + d * d + g * g) * q;
  }
  return all;
};
// 물길의 물낯. 가로지르는 줄마다 한 번씩, 아래에서 위로 올라가며 센다: 아랫물이 받치는 높이에 바닥을 지나며 잃는 높이를 더하고, 넘을 턱이 있으면 넘을 만큼 차오른다
// rows [{ y [칸마다의 바닥], a, b 본디 물길의 첫 칸과 끝 칸 }] 위에서 아래로. q 흐르는 양(m³/s), C 칸의 크기(m), slope 끝의 기울기, rough 물길 · plain 둑 밖의 거친 만큼
// 돌려주는 것: 줄마다 { h 물낯, s 물의 기울기, l, r 물이 든 첫 칸과 끝 칸 }
export const levels = (rows, { q, C, slope, rough, plain }) => {
  const span = (R, h) => {
    const { y, a, b } = R;
    let m = -1;
    /* 본디 물길에서 가장 깊은 칸부터. 막았으면 물이 드는 칸부터 */ for (let k = a; k <= b; k++) if (y[k] < h && (m < 0 || y[k] < y[m])) m = k;
    if (m < 0) return null;
    let l = m,
      r = m;
    while (l > 0 && y[l - 1] < h) l--;
    while (r < y.length - 1 && y[r + 1] < h) r++;
    /* 쌓은 흙이 물길 안을 둘로 갈랐으면 갈린 쪽도 함께 흐른다 */ for (let k = a; k <= b; k++) if (y[k] < h) {
      l = Math.min(l, k);
      r = Math.max(r, k);
    }
    return [l, r];
  };
  const take = (R, h) => {
    const s = span(R, h);
    if (!s) return null;
    let K = 0,
      A = 0,
      T = 0;
    for (let k = s[0]; k <= s[1]; k++) {
      const d = h - R.y[k];
      if (d <= 0) continue;
      A += d * C;
      T += C;
      K += (C * d * p23(d)) / (k < R.a || k > R.b ? plain : rough);
    }
    return { K, A, T, s };
  };
  const solve = (R, ok) => {
    let a = Math.min(...R.y.slice(R.a, R.b + 1)),
      b = a + 6;
    for (let n = 0; n < 26; n++) {
      const m = (a + b) / 2,
        o = take(R, m);
      if (o && ok(o)) b = m;
      else a = m;
    }
    return b;
  };
  const out = [];
  let under = null;
  for (let i = rows.length - 1; i >= 0; i--) {
    const R = rows[i];
    let h;
    if (under === null) h = solve(R, (o) => o.K * sqrt(slope) >= q);
    else {
      const o = take(R, under),
        /* 가장 얕게 넘을 수 있는 높이 */ c = solve(R, (o) => (o.A * o.A * o.A * 9.8) / o.T >= q * q),
        e = take(R, c);
      h = Math.max(o ? under + Math.min(0.5, (q / o.K) * (q / o.K) * C) : under, e ? c + (0.5 * e.A) / e.T : c);
    }
    const o = take(R, h);
    out[i] = { h, s: o ? (q / o.K) * (q / o.K) : 0, l: o ? o.s[0] : 1, r: o ? o.s[1] : 0 };
    under = h;
  }
  return out;
};
// 깊이 d 에 기울기 s 일 때의 빠르기(m/s)
export const speed = (d, s, rough) => (d > 0 ? Math.min(3.5, (p23(d) * sqrt(s)) / rough) : 0);
