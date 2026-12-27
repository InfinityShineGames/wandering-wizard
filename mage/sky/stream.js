// 깊이 흐르는 물. 아는 것은 바닥의 높이, 흐르는 양, 바닥의 거친 만큼뿐이다. 거기서 깊이와 빠르기가 나온다
// 물길을 가로지르는 줄마다 한 번씩, 아래에서 위로 올라가며 센다: 아랫물이 받치는 높이에 바닥을 지나며 잃는 높이를 더하고, 넘을 턱이 있으면 턱을 넘을 만큼은 차오른다
// 메우면 윗물이 차고, 좁히면 빨라지고, 비가 오면 불어난다. 다리도 둑도 모른다
import { GROUND, WATER, STUFF as X } from './land.js';
import { cellAt, midAt, GRID, roomOf } from './wet.js';
import { height, lift } from './terrain.js';
const sqrt = Math.sqrt,
  sq = (v) => v * v,
  G = 9.8,
  U = 100000,
  D = GROUND.STREAM,
  HALF = WATER?.half ?? 0,
  DZ = 0.5,
  NS = Math.round((2 * HALF) / DZ),
  DX = 0.25,
  NX = Math.round((2 * HALF) / DX);
const p23 = (v) => {
    let c = sqrt(sqrt(v)) || 1e-9;
    for (let i = 0; i < 7; i++) c -= (c - v / (c * c)) / 3;
    return c * c;
  } /* 세제곱근은 기계마다 끝자리가 달라 제곱근에서 다가간다 */,
  xAt = (k) => (k + 0.5) * DX - HALF,
  zAt = (i) => (i + 0.5) * DZ - HALF,
  rowOf = (z) => Math.max(0, Math.min(NS - 1, Math.floor((z + HALF) / DZ))),
  colOf = (x) => Math.max(0, Math.min(NX - 1, Math.floor((x + HALF) / DX)));
const base = D ? new Float64Array(NS * NX) : null;
if (D) for (let i = 0; i < NS; i++) for (let k = 0; k < NX; k++) base[i * NX + k] = lift(xAt(k), zAt(i)) + height(xAt(k), zAt(i));
export const STREAM = D,
  inBed = (x, z) => !!D && Math.abs(x - D.mid(z)) < D.half(z);
export const Stream = {
  // 지금 바닥: 처음 땅에 쏟아 넣은 것과 파낸 것을 더한다
  bedAt(x, z) {
    return (inBed(x, z) ? D.bed(x, z) : lift(x, z) + height(x, z)) + this.raised(x, z);
  },
  raised(x, z) {
    const c = cellAt(x, z);
    if (c < 0) return 0;
    const f = this.run?.fill?.[c];
    return (f ? f.reduce((n, o) => n + o[1], 0) : 0) + (this.sea ? this.sea.cut[c] / U : 0);
  },
  running() {
    return (this.run ??= { up: 0, q: D.q, sig: '', fill: {}, in: 0, out: 0, t: 0 });
  },
  // 세계의 1분: 산에 내린 비가 숲을 지나 내려오고, 물이 불면 수위를 다시 센다
  courses() {
    const r = this.running(),
      mm = this.pour ?? 0;
    if (mm > D.keep) r.up += ((mm - D.keep) / 1000 / 60) * D.area;
    const n = r.up * D.lag;
    r.up -= n;
    if (r.up < 1) r.up = 0;
    r.q = D.q + n / 60;
    const sig = `${Math.round(r.q * 12)}|${r.v ?? 0}`;
    if (sig !== r.sig || !LV.H || LV.of !== this) {
      const same = sig === r.sig;
      r.sig = sig;
      this.levels(same);
    } /* 물의 높이는 적어 둔 물의 양에서만 나온다. 저장했다 이어도 같다 */
    if (LV.over) this.spread();
    if (this.t % 10 === 0) this.washes();
    if (this.t % 5 === 0) {
      this.shoves();
    }
  },
  // 줄마다 수위와 물의 기울기
  levels(same = false) {
    const r = this.run,
      Q = Math.round(r.q * 12) / 12,
      H = new Float64Array(NS),
      S = new Float64Array(NS),
      L = new Int32Array(NS),
      R = new Int32Array(NS),
      Y = new Float64Array(NS * NX);
    Y.set(base);
    for (const c in r.fill) {
      const [x, z] = midAt(+c),
        h = r.fill[c].reduce((a, o) => a + o[1], 0),
        i = rowOf(z),
        k = colOf(x - 0.12);
      Y[i * NX + k] += h;
      Y[i * NX + k + 1] += h;
    }
    const span = (i, h) => {
      const m = colOf(D.mid(zAt(i)));
      let a = m,
        b = m;
      /* 가운데가 턱이면 물이 드는 데까지 옆으로 찾는다 */ while (a > 0 && Y[i * NX + a - 1] < h) a--;
      while (b < NX - 1 && Y[i * NX + b + 1] < h) b++;
      if (Y[i * NX + m] >= h) {
        const w = Math.round(D.half(zAt(i)) / DX);
        let q = -1;
        for (let j = 1; j <= w && q < 0; j++)
          for (const e of [m - j, m + j])
            if (Y[i * NX + e] < h) {
              q = e;
              break;
            }
        if (q < 0) return null;
        a = b = q;
        while (a > 0 && Y[i * NX + a - 1] < h) a--;
        while (b < NX - 1 && Y[i * NX + b + 1] < h) b++;
      }
      return [a, b];
    };
    // 그 높이로 찼을 때 지나갈 수 있는 만큼(K)과 넓이, 물낯의 폭
    const take = (i, h) => {
      const s = span(i, h);
      if (!s) return null;
      let K = 0,
        A = 0;
      for (let k = s[0]; k <= s[1]; k++) {
        const d = h - Y[i * NX + k];
        if (d <= 0) continue;
        A += d * DX;
        K += (DX * d * p23(d)) / (Y[i * NX + k] > -0.2 && Math.abs(xAt(k) - D.mid(zAt(i))) > D.half(zAt(i)) ? D.plain : D.rough);
      }
      return { K, A, T: (s[1] - s[0] + 1) * DX, s };
    };
    const solve = (i, ok) => {
      let a = -3,
        b = 4;
      for (let n = 0; n < 24; n++) {
        const m = (a + b) / 2,
          o = take(i, m);
        if (o && ok(o)) b = m;
        else a = m;
      }
      return b;
    };
    const crit = (i) => {
      const h = solve(i, (o) => (o.A * o.A * o.A * G) / o.T >= Q * Q),
        o = take(i, h);
      return o ? h + 0.5 * (o.A / o.T) : h;
    };
    for (let i = NS - 1; i >= 0; i--) {
      let h;
      if (i === NS - 1) h = solve(i, (o) => o.K * sqrt(D.slope) >= Q);
      else {
        h = H[i + 1];
        const o = take(i, h);
        if (o) h = H[i + 1] + Math.min(0.5, sq(Q / o.K) * DZ);
        h = Math.max(h, crit(i));
      }
      H[i] = h;
      const o = take(i, h);
      S[i] = o ? sq(Q / o.K) : 0;
      L[i] = o ? o.s[0] : 1;
      R[i] = o ? o.s[1] : 0;
    }
    LV.H = H;
    LV.S = S;
    LV.L = L;
    LV.R = R;
    LV.Y = Y;
    LV.of = this;
    LV.over = 0;
    for (let i = 0; i < NS; i++)
      if (xAt(L[i]) < D.mid(zAt(i)) - D.half(zAt(i)) - 0.3 || xAt(R[i]) > D.mid(zAt(i)) + D.half(zAt(i)) + 0.3) LV.over = 1;
    if (!same) {
      this.fv = (this.fv ?? 0) + 1;
      r.n = (r.n ?? 0) + 1;
    }
  },
  // 물낯의 높이, 깊이, 빠르기
  levelAt(z) {
    return LV.of === this && LV.H ? LV.H[rowOf(z)] : -9;
  },
  deepAt(x, z) {
    if (!D || LV.of !== this || !LV.H) return 0;
    const i = rowOf(z),
      k = colOf(x);
    if (k < LV.L[i] || k > LV.R[i]) return 0;
    return Math.max(0, LV.H[i] - this.bedAt(x, z));
  },
  fastAt(x, z, d = this.deepAt(x, z)) {
    return d > 0 ? Math.min(3.5, (p23(d) * sqrt(LV.S[rowOf(z)])) / D.rough) : 0;
  },
  // 서서 버틸 수 있나. 키가 작으면 그만큼 얕아야 한다
  stands(x, z, tall = 1) {
    const d = this.deepAt(x, z);
    if (d < 0.05) return true;
    const v = this.fastAt(x, z, d);
    return d < D.lim[0] * tall && d * v < D.lim[2] * tall && (d > 0.35 || v < D.lim[1] * 1.6);
  },
  // 둑을 넘은 물은 땅 위로 퍼진다. 넘친 만큼만 얇은 물에 넘겨주고, 빠질 때는 저절로 낮은 데로 흘러 나간다
  spread() {
    const S = this.sea,
      N = GRID.N;
    for (let j = 0; j < N; j++) {
      const z = (j + 0.5) * GRID.C - HALF,
        i = rowOf(z),
        h = LV.H[i],
        a = cellAt(xAt(LV.L[i]), z),
        b = cellAt(xAt(LV.R[i]), z);
      for (let c = a; c <= b; c++) {
        if (GROUND.sink(midAt(c)[0], z)) continue;
        const w = Math.round(h * U) - S.z(c),
          old = S.W[c];
        if (w <= old) continue;
        const top = roomOf(c) ? old + Math.min(1200, w - old) : w;
        S.W[c] = top;
        S.sum.come += top - old;
        S.live = 1;
      }
    }
  },
  // 물에 쓸려 가는 것: 성긴 흙은 천천히 흐르는 물에도 씻기고, 굵은 돌은 버틴다
  washes() {
    const F = this.run.fill;
    let any = 0;
    for (const c in F) {
      const [x, z] = midAt(+c),
        v = this.fastAt(x, z);
      if (v <= 0) continue;
      const L = F[c],
        o = L.at(-1),
        lim = X[o[0]].wash;
      if (v <= lim) continue;
      const n = Math.min(o[1], 0.06 * (v / lim - 1) * (v / lim));
      if (n < 1e-4) continue;
      o[1] -= n;
      o[2] = (o[2] ?? 0) + n;
      this.run.lost = (this.run.lost ?? 0) + n * GRID.C * GRID.C;
      (this.run.gone ??= {})[o[0]] = this.t;
      any = 1;
      if (o[1] < 1e-4) {
        L.pop();
        if (!L.length) delete F[c];
      }
    }
    if (any) {
      this.run.v = (this.run.v ?? 0) + 1;
      for (const q of this.p)
        if (q && !q.sleep)
          for (const x in this.run.gone)
            if (
              this.run.gone[x] === this.t &&
              Object.keys(F)
                .concat(this.run.last ?? [])
                .some((c) => {
                  const [a, b] = midAt(+c);
                  return sq(a - q.x) + sq(b - q.z) < 64;
                }) &&
              !q.mem.craft?.wash?.[x]
            )
              this.sawWash(q, x);
    }
  },
  // 물에 쏟는다. 낮은 칸부터 채워진다. x 는 무엇, n 은 몇 짐. 쏟은 부피를 다 어딘가에 놓는다
  heapIn(cells, x, n, off = {}) {
    const r = this.run,
      A = GRID.C * GRID.C;
    let left = n * X[x].vol;
    const y = (c) => {
      const [a, b] = midAt(c);
      return this.bedAt(a, b) + (off[c] ?? 0);
    };
    while (left > 1e-6) {
      let b = cells[0],
        bs = 1e9;
      for (const c of cells) {
        const v = y(c);
        if (v < bs) {
          bs = v;
          b = c;
        }
      }
      const h = Math.min(left / A, 0.05),
        L = (r.fill[b] ??= []);
      if (L.at(-1)?.[0] === x) L.at(-1)[1] += h;
      else L.push([x, h]);
      left -= h * A;
    }
    r.last = cells.map(String);
    r.v = (r.v ?? 0) + 1;
    r.put = (r.put ?? 0) + n * X[x].vol;
  },
  volume() {
    let v = 0;
    for (const c in this.run?.fill ?? {}) for (const o of this.run.fill[c]) v += o[1] * GRID.C * GRID.C;
    return v;
  },
  // 물에 뜬 것은 물을 따라가다 기슭에 걸리거나 떠나간다
  shoves() {
    const A = this.run.afloat;
    if (!A?.length) return;
    this.run.afloat = A.filter((o) => {
      const v = Math.max(0.05, this.fastAt(o.x, o.z));
      if (o.low && v < 1.1) {
        this.adrift(o.k, o.l, o.x, o.z);
        return false;
      }
      /* 무거운 것은 물살이 잦아들면 바닥에 앉는다 */ o.z += v * 6;
      o.a = (o.a ?? 0) + 0.3;
      const m = D.mid(o.z),
        w = D.half(o.z);
      o.x += (m + o.s * (w - 0.35) - o.x) * 0.25;
      if (o.z > HALF - 1) {
        this.ended(o.l, '떠내려감', 0, o.k);
        return false;
      }
      if (Math.abs(o.x - m) > w * 0.7 && this.dice(210 + ((o.l.k ?? 0) % 40)) % 100 < (v < 0.6 ? 16 : 5)) {
        this.snag(o);
        return false;
      }
      return true;
    });
  },
  snag(o) {
    const s = o.s,
      x = D.mid(o.z) + s * (D.half(o.z) + 0.25),
      z = o.z;
    this.strand(o.k, o.l, x, z);
  },
};
export const LV = { H: null, of: null, over: 0 };
// 걸어 다닐 수 있는 데와 없는 데. 물이 깊거나 빠른 데는 막히고, 메워서 얕아지면 다시 열린다
export const wetWalls = (W) => (x, z) => (LV.of === W && LV.H && !W.stands(x, z) ? 1 : 0);
