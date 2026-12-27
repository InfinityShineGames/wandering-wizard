// 물. 하늘에서 온 것도, 동이에서 쏟은 것도, 땅 위에서는 같은 물이다. 아는 것은 땅의 높이와 흙의 성질과 물의 양뿐이다. 도랑도 웅덩이도 모른다
// 모두 정수로 센다(1 = 0.01mm). 그래서 한 방울도 늘거나 사라지지 않고, 어느 기계에서나 같다
import { WATER, HOMES, GROUND } from './land.js';
import { height, lift, bare } from './terrain.js';
import { roadAt } from './nav.js';
import { padOf } from './solid.js';
const C = WATER?.cell ?? 1,
  H = WATER?.half ?? 1,
  N = Math.round((2 * H) / C),
  NN = N * N,
  U = 100000,
  A = C * C; // 1m = 100000
export const cellAt = (x, z) => {
    const i = Math.floor((x + H) / C),
      j = Math.floor((z + H) / C);
    return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i;
  },
  midAt = (c) => [((c % N) + 0.5) * C - H, (Math.floor(c / N) + 0.5) * C - H],
  SIDE = [1, -1, N, -N],
  GRID = { N, C, H };
const Z0 = new Int32Array(WATER ? NN : 0),
  IN = new Int32Array(Z0.length),
  HOLD = new Int32Array(Z0.length),
  FILM = new Int32Array(Z0.length),
  ROOM = new Uint8Array(Z0.length) /* 다진 바닥 */,
  SINK = new Uint8Array(Z0.length),
  HK = Object.keys(HOMES);
export const ROOMS = HK.map(() => []);
if (WATER)
  for (let c = 0; c < NN; c++) {
    const [x, z] = midAt(c),
      k = HK.indexOf(padOf(x, z)),
      h = HOMES[HK[k]];
    ROOM[c] = k + 1;
    const roofed = !h && GROUND.roofed?.(x, z);
    Z0[c] =
      Math.round(((roofed ? 0.18 : 0) + (GROUND.sink?.(x, z) ? -1 : 0)) * U) +
      Math.round((h ? lift(h.x, h.z) + (h.floor ?? 0.1) : lift(x, z) + height(x, z)) * U);
    const s = GROUND.SOIL[GROUND.soilAt(x, z, { road: roadAt(x, z), bare: bare(x, z), home: !!h || roofed })];
    IN[c] = Math.max(1, Math.round((s.in * 100) / 60));
    HOLD[c] = s.hold * 100;
    FILM[c] = Math.round(s.film * 100);
    if (GROUND.sink?.(x, z)) SINK[c] = 1; /* 강이나 섬 밖: 여기 닿은 물은 떠난다 */
    if (h) ROOMS[k].push(c);
  }
export const roomOf = (c) => (c < 0 || !ROOM[c] ? null : HK[ROOM[c] - 1]),
  low = (c) => Z0[c];
const NOWALL = { E: new Uint8Array(NN), S: new Uint8Array(NN) },
  RANK = new Int32Array(NN),
  CUR = new Int32Array(Math.ceil(NN / 32)),
  NEXT = new Int32Array(CUR.length);
let ROW = null;
export class Pool {
  constructor() {
    this.W = new Int32Array(NN);
    this.R = new Int32Array(NN);
    this.G = new Int32Array(NN);
    this.cut = new Int32Array(NN);
    this.sum = { fell: 0, come: 0, out: 0, deep: 0, air: 0, spilt: 0, drawn: 0 };
    this.carry = 0;
    this.live = 0;
    this.up = WATER.draws.map(() => 0);
    for (let c = 0; c < NN; c++) this.G[c] = Math.round(HOLD[c] * 0.4);
    this.sum.start = this.G.reduce((a, b) => a + b, 0);
  }
  z(c) {
    return Z0[c] + this.cut[c];
  }
  top(c) {
    return Z0[c] + this.cut[c] + this.W[c];
  }
  // 깊이(m)와 흙이 젖은 만큼(0~1)
  depth(c) {
    return c < 0 ? 0 : this.W[c] / U;
  }
  damp(c) {
    return c < 0 ? 0 : this.G[c] / HOLD[c];
  }
  runs(c) {
    return c >= 0 && this.W[c] > FILM[c];
  }
  // 1분. mm 시간당 비, cover 칸마다 비가 어디로 가나(-1 그대로 맞는다)
  step(mm, sun, t, cover, seep) {
    this.seep = seep;
    const { W, G, sum } = this;
    let any = 0;
    if (mm) {
      this.carry += mm * 100;
      const r = Math.floor(this.carry / 60);
      this.carry -= r * 60;
      if (r) {
        for (let c = 0; c < NN; c++) {
          const s = cover ? cover[c] : -1;
          W[s < 0 ? c : s] += r;
        }
        sum.fell += r * NN;
      }
      any = 1;
    }
    WATER.draws.forEach((q, i) => {
      if (mm > q.keep) this.up[i] += Math.round((((mm - q.keep) * q.area) / 60 / A) * 100);
      const n = Math.floor(this.up[i] * q.lag);
      if (n > 200) {
        this.up[i] -= n;
        const c = cellAt(...q.at);
        W[c] += n >> 1;
        W[c - 1] += n - (n >> 1);
        sum.come += n;
        any = 1;
      } else this.up[i] = 0;
    });
    if (!any && !this.live) {
      if (t % 10 === 0) this.dry(sun);
      return;
    }
    let move = 0;
    for (let c = 0; c < NN; c++) {
      const w = W[c];
      if (!w) continue;
      let s = IN[c];
      if (s > w) s = w;
      const r = HOLD[c] - G[c];
      if (s > r) s = r;
      if (s > 0) {
        W[c] = w - s;
        G[c] += s;
      }
      if (W[c] > FILM[c]) move++;
    }
    this.hot = 0;
    this.many = move > NN / 8;
    if (move)
      if (any) this.rush = 20;
      else if (this.rush) this.rush--;
    for (let k = 0; k < (this.rush ? 16 : 4); k++) if (this.flow() < 60000) break;
    /* 새로 들어온 물이 자리를 잡은 뒤에는 얇게, 더디게 흐른다 */ if (t % 10 === 0) this.dry(sun);
    let live = 0;
    for (let c = 0; c < NN; c++)
      if (W[c]) {
        live = 1;
        break;
      }
    this.live = live;
  }
  // 높은 칸부터 차례로 아래로 넘긴다. 한 번에 비탈 끝까지 내려간다. 옮긴 양을 돌려준다
  flow() {
    const O = this.order();
    if (ROW !== O) {
      ROW = O;
      for (let i = 0; i < NN; i++) RANK[O[i]] = i;
      this.hot = 0;
    }
    let all = 0;
    const W = this.W;
    if (this.many) {
      this.hot = 0;
      for (let i = 0; i < NN; i++) {
        const c = O[i];
        if (W[c] > FILM[c]) all += this.spill(c, -1);
      }
      return all;
    }
    /* 젖은 칸이 적으면 그 칸만 높은 데부터 차례로 본다. 답은 같다 */ if (this.hot) CUR.set(NEXT);
    else {
      CUR.fill(0);
      for (let c = 0; c < NN; c++) if (W[c] > FILM[c]) CUR[RANK[c] >> 5] |= 1 << (RANK[c] & 31);
    }
    NEXT.fill(0);
    this.hot = 1;
    for (let w = 0; w < CUR.length; w++)
      for (let bits = CUR[w]; bits; bits = CUR[w]) {
        const j = 31 - Math.clz32(bits & -bits),
          at = w * 32 + j,
          c = O[at];
        CUR[w] &= ~(1 << j);
        if (W[c] > FILM[c]) {
          NEXT[w] |= 1 << j;
          all += this.spill(c, at);
        }
      }
    return all;
  }
  // 한 칸에서 낮은 이웃으로 넘긴 양. at 지금 보는 차례(-1이면 적어 두지 않는다)
  spill(c, at) {
    const { W, R, cut, sum } = this,
      m = W[c] - FILM[c],
      i = c % N;
    if (SINK[c] || i === 0 || i === N - 1 || c < N || c >= NN - N) {
      W[c] -= m;
      sum.out += m;
      return 0;
    }
    const h = Z0[c] + cut[c] + W[c],
      { E, S } = this.seep ?? NOWALL;
    let e0 = h - Z0[c + 1] - cut[c + 1] - W[c + 1],
      e1 = h - Z0[c - 1] - cut[c - 1] - W[c - 1],
      e2 = h - Z0[c + N] - cut[c + N] - W[c + N],
      e3 = h - Z0[c - N] - cut[c - N] - W[c - N];
    if (e0 < 0) e0 = 0;
    else if (E[c]) e0 >>= 3;
    if (e1 < 0) e1 = 0;
    else if (E[c - 1]) e1 >>= 3;
    if (e2 < 0) e2 = 0;
    else if (S[c]) e2 >>= 3;
    if (e3 < 0) e3 = 0;
    else if (S[c - N]) e3 >>= 3;
    /* 벽 밑과 문틈은 물을 더디게 들인다 */ const s = e0 + e1 + e2 + e3;
    if (!s) return 0;
    let q = Math.max(e0, e1, e2, e3) >> 1;
    if (q > m) q = m;
    if (!q) return 0;
    const a = Math.floor((q * e0) / s),
      b = Math.floor((q * e1) / s),
      d = Math.floor((q * e2) / s),
      g = Math.floor((q * e3) / s),
      n = a + b + d + g;
    W[c] -= n;
    R[c] += n;
    W[c + 1] += a;
    W[c - 1] += b;
    W[c + N] += d;
    W[c - N] += g;
    if (at >= 0) {
      if (a) this.mark(c + 1, at);
      if (b) this.mark(c - 1, at);
      if (d) this.mark(c + N, at);
      if (g) this.mark(c - N, at);
    }
    return n;
  }
  mark(c, at) {
    const k = RANK[c];
    if (k > at) CUR[k >> 5] |= 1 << (k & 31);
    else NEXT[k >> 5] |= 1 << (k & 31);
  }
  order() {
    if (!this.ord) {
      const O = new Int32Array(NN),
        k = new Float64Array(NN);
      for (let c = 0; c < NN; c++) k[c] = -(Z0[c] + this.cut[c]) * 16384 + c;
      k.sort();
      for (let i = 0; i < NN; i++) {
        const c = k[i] - Math.floor(k[i] / 16384) * 16384;
        O[i] = c;
      }
      Object.defineProperty(this, 'ord', { value: O, writable: true, enumerable: false, configurable: true });
    }
    return this.ord;
  }
  // 새 비가 오면 지난번 자국은 씻긴다
  fresh() {
    this.R.fill(0);
  }
  // 열 분마다: 깊은 데로 빠지고 볕과 바람에 마른다
  dry(sun) {
    const { W, G, sum } = this,
      a = sun ? 5 : 1;
    for (let c = 0; c < NN; c++) {
      if (G[c] * 3 > HOLD[c]) {
        const n = Math.min(G[c], ROOM[c] ? 2 : 18);
        G[c] -= n;
        sum.deep += n;
      }
      if (W[c]) {
        const n = Math.min(W[c], a);
        W[c] -= n;
        sum.air += n;
      } else if (G[c]) {
        const n = Math.min(G[c], a);
        G[c] -= n;
        sum.air += n;
      }
    }
  }
  // 붓고 뜬다. 리터로 받아 실제로 오간 리터를 돌려준다
  add(c, L) {
    if (c < 0) return 0;
    const n = Math.round((L / 1000 / A) * U);
    this.W[c] += n;
    this.sum.spilt += n;
    this.live = 1;
    this.rush = 20;
    return (n * A * 1000) / U;
  }
  draw(c, L) {
    if (c < 0) return 0;
    const n = Math.min(this.W[c], Math.round((L / 1000 / A) * U));
    this.W[c] -= n;
    this.sum.drawn += n;
    return (n * A * 1000) / U;
  }
  // 땅을 파거나 돋운다. 파낸 흙은 부르는 쪽이 어딘가에 놓아야 한다
  // 열이 흙을 말린다
  bake(c, L) {
    if (c < 0) return 0;
    const n = Math.min(this.G[c], Math.round((L / 1000 / A) * U));
    this.G[c] -= n;
    this.sum.air += n;
    return n;
  }
  dig(c, n) {
    this.cut[c] += n;
    this.ord = null;
    this.live = 1;
    this.rush = 20;
  }
  // 어느 집 바닥에 물이 얼마나 들었나: 가장 깊은 데(m), 젖은 칸 수, 리터
  inside(k) {
    let d = 0,
      n = 0,
      v = 0;
    for (const c of ROOMS[HK.indexOf(k)]) {
      const w = this.W[c];
      if (w > FILM[c]) {
        n++;
        v += w;
        if (w > d) d = w;
      }
    }
    return { d: d / U, n, L: (v * A * 1000) / U };
  }
  total() {
    let s = 0;
    for (let c = 0; c < NN; c++) s += this.W[c] + this.G[c];
    return s;
  }
  owed() {
    const m = this.sum;
    return m.start + m.fell + m.come + m.spilt - m.out - m.deep - m.air - m.drawn;
  }
  pack() {
    const run = (A2) => {
      const L = [];
      for (let i = 0; i < NN;) {
        let j = i + 1;
        while (j < NN && A2[j] === A2[i]) j++;
        L.push(j - i > 1 ? `${A2[i].toString(36)}*${(j - i).toString(36)}` : A2[i].toString(36));
        i = j;
      }
      return L.join(',');
    };
    return {
      W: run(this.W),
      R: run(this.R),
      G: run(this.G),
      cut: run(this.cut),
      lost: this.lost,
      sum: { ...this.sum },
      carry: this.carry,
      up: this.up.slice(),
      live: this.live,
      rush: this.rush,
    };
  }
  static from(o) {
    const p = Object.create(Pool.prototype),
      read = (s) => {
        const A2 = new Int32Array(NN);
        let i = 0;
        for (const q of s.split(',')) {
          const [v, n] = q.split('*'),
            x = parseInt(v, 36),
            m = n ? parseInt(n, 36) : 1;
          A2.fill(x, i, i + m);
          i += m;
        }
        return A2;
      };
    return Object.assign(p, {
      W: read(o.W),
      R: read(o.R),
      G: read(o.G),
      cut: read(o.cut),
      lost: o.lost,
      sum: { ...o.sum },
      carry: o.carry,
      up: o.up.slice(),
      live: o.live,
      rush: o.rush,
    });
  }
}
