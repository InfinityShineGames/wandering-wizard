// 물과 사람 사이. 물이 방에 들고, 바닥의 것이 젖고, 사람이 퍼내고 파고 따라가 보고, 들고 가던 것을 쏟는다
import { feels } from './said.js';
import { WATER, HOMES, STUFF as X, BODY, SPOTS, GROUND } from './land.js';
import { Pool, cellAt, midAt, GRID, ROOMS } from './wet.js';
import { course, extend, entry, upstream, depthOf, runs, sideOf, yields } from './course.js';
import { around } from './keep.js';
import { GATE, roadAt } from './nav.js';
import { HD, HW, sq, clear, padOf } from './solid.js';
import { lift } from './terrain.js';
import { bodyOf } from './tops.js';
import { inBed } from './stream.js';
import { irk } from './want.js';
import { dwell } from './known.js';
import * as M from './mind.js';
const HK = Object.keys(HOMES),
  U = 100000,
  r2 = (v) => Math.round(v * 100) / 100,
  P_ = (q) => 'p' + q,
  EVEN = 400; /* 이만큼 안이면 고르다고 본다. 잠정 */
void SPOTS;
void HD;
void HW;
const sqrt2 = Math.sqrt,
  SEEP = {},
  cuts2 = (x0, z0, x1, z1, ax, az, bx, bz) => {
    const ex = x1 - x0,
      ez = z1 - z0,
      dx = bx - ax,
      dz = bz - az,
      d = dx * ez - dz * ex;
    if (Math.abs(d) < 1e-9) return false;
    const t = ((x0 - ax) * ez - (z0 - az) * ex) / d,
      u = ((x0 - ax) * dz - (z0 - az) * dx) / d;
    return t >= 0 && t < 1 && u >= -0.02 && u <= 1.02;
  };
export const Flow = {
  // 세계의 1분에 물도 1분 흐른다
  waters() {
    const S = (this.sea ??= new Pool()),
      t = this.t,
      rain = this.sky === '비';
    if (rain && !this.pour) {
      let q = this.dice(151) % 100;
      for (const [p, lo, hi] of WATER.pour) {
        if (q < p) {
          this.pour = lo + (this.dice(152) % (hi - lo + 1));
          break;
        }
        q -= p;
      }
      S.fresh();
      this.poured = 0;
    } else if (!rain) this.pour = 0;
    if (this.pour) this.poured += this.pour;
    S.step(this.pour ?? 0, this.sky === '맑음' && this.h > 8 && this.h < 17, t, rain ? this.shedding() : null, this.seeps());
    if (t % 5 === 0) this.floods();
    if (t % 10 === 0 && S.live) this.soaks();
    if (this.blots && t % 30 === 0) {
      this.blots = this.blots.filter((b) => (b.L -= rain && !this.over(...b.at) ? b.L0 * 0.12 : b.L0 * 0.012) > 0.02);
      if (!this.blots.length) delete this.blots;
    }
  },
  // 덮은 것에 내린 비는 낮은 쪽 끝으로 떨어진다. 새는 덮개는 그대로 맞는 셈이다. 지붕이 걷히면 비는 그 자리에 바로 떨어진다
  shedding() {
    this.shells();
    if (CAP.of === this && CAP.v === (this.fv ?? 0)) return CAP.A;
    const A = new Int32Array(GRID.N * GRID.N).fill(-1);
    for (const g of this.shells())
      if (g.C.length)
        for (let c = 0; c < A.length; c++) {
          const [x, z] = midAt(c);
          if (sq(x - g.c[0]) + sq(z - g.c[1]) > g.R * g.R) continue;
          const o = this.lidAt(x, z);
          if (!o || o.v < 1 || o.f !== g.f) continue;
          const q = o.f.parts[o.i],
            [lo, hi] = q.a[1] <= q.b[1] ? [q.a, q.b] : [q.b, q.a],
            flat = hi[1] - lo[1] < 0.02,
            n = sqrt2(sq(lo[0] - hi[0]) + sq(lo[2] - hi[2])) || 1,
            end = flat && sq(q.b[0] - x) + sq(q.b[2] - z) < sq(q.a[0] - x) + sq(q.a[2] - z) ? q.b : lo,
            s = end === hi && !flat ? 0 : 1,
            u = q.wide ? [(end[0] - (end === q.a ? q.b : q.a)[0]) / n, (end[2] - (end === q.a ? q.b : q.a)[2]) / n] : o.f.dir;
          void s;
          let a = x,
            b = z,
            k = 0;
          while (this.over(a, b) === 1 && k++ < 40) {
            a += u[0] * 0.25;
            b += u[1] * 0.25;
          }
          A[c] = cellAt(a + u[0] * 0.1, b + u[1] * 0.1);
        }
    CAP.of = this;
    CAP.v = this.fv ?? 0;
    CAP.A = A;
    return A;
  },
  // 벽이 가른 칸. 벽 밑으로는 물이 더디게 스민다
  seeps() {
    if (SEEP.of === this && SEEP.v === (this.fv ?? 0)) return SEEP;
    const N = GRID.N,
      E = new Uint8Array(N * N),
      S = new Uint8Array(N * N),
      C = GRID.C;
    for (const [x0, z0, x1, z1] of this.panes()) {
      const [a, b, c, d] = [Math.min(x0, x1) - C, Math.max(x0, x1) + C, Math.min(z0, z1) - C, Math.max(z0, z1) + C];
      for (let x = a; x <= b; x += C)
        for (let z = c; z <= d; z += C) {
          const q = cellAt(x, z);
          if (q < 0) continue;
          const [mx, mz] = midAt(q);
          if (cuts2(x0, z0, x1, z1, mx, mz, mx + C, mz)) E[q] = 1;
          if (cuts2(x0, z0, x1, z1, mx, mz, mx, mz + C)) S[q] = 1;
        }
    }
    SEEP.of = this;
    SEEP.v = this.fv ?? 0;
    SEEP.E = E;
    SEEP.S = S;
    return SEEP;
  },
  // 방에 물이 드나. 깨어 있는 식구는 보고, 자던 사람은 소리에 깬다
  floods() {
    const S = this.sea;
    if (!S.live && !this.fl) return;
    for (const q of this.p) if (q?.nest && q.sleep && S.depth(cellAt(q.x, q.z)) > 0.008 && this.dice(161 + q.id) % 10 < 3) this.wake(q);
    for (const h of HK) {
      const I = S.inside(h),
        F = this.fl?.[h],
        on = F?.on;
      if (!on && !(I.n >= 3 && I.d > 0.005)) continue;
      if (!on) {
        const side = entry(S, h),
          H = HOMES[h],
          e = { w: 0, a: '물길', s: '듦', to: h, at: h, seen: [], t: this.t, i: this.base + this.log.length };
        (this.fl ??= {})[h] = { on: this.t, max: 0, side, e, saw: {} };
        void H;
        this.log.push(e);
        const f = side && this.cut2(`~${h}.${sideOf(h, side)}`);
        if (f?.done && this.pour) this.spillover(f);
      }
      const G = this.fl[h];
      G.max = Math.max(G.max, I.d);
      G.side ??= entry(S, h);
      if (I.d < 0.003 || I.n < 1) {
        G.on = 0;
        continue;
      }
      for (const q of this.p) {
        if (!q || q.away || q.home !== h || this.nook(q) !== h) continue;
        if (q.sleep) {
          if (I.d > 0.008 && this.dice(160 + q.id) % 10 < 2) this.wake(q);
          continue;
        }
        this.wade(q, h, I, G);
      }
    }
  },
  // 물이 든 것을 겪는다: 얼마나, 어느 쪽에서, 바닥에 젖으면 안 될 무엇이 있나
  wade(q, h, I, G) {
    const m = ((q.mem.flood ??= {})[h] ??= { n: 0 }),
      S = this.sea,
      low = {},
      H = HOMES[h];
    for (const x in this.store[h])
      if (X[x].soak) {
        const n = this.sunk(h, x);
        if (n) low[x] = n;
      }
    m.t = this.t;
    m.low = Object.keys(low);
    m.lows = low;
    this.puddles(q, h);
    if (G.side) {
      m.side = G.side;
      const D = Math.abs(G.side[0] * H.f[0] + G.side[1] * H.f[1]) > 0.5 ? HD : HW;
      m.out = [r2(H.x + G.side[0] * (D + 1.7)), r2(H.z + G.side[1] * (D + 1.7))];
    }
    if (!G.saw[q.id]) {
      G.saw[q.id] = 1;
      m.n++;
      m.traced = 0;
      G.e.seen.push(q.id);
      M.remember(q, G.e, this.t);
      this.bother(q, '~' + h, Math.min(2, 0.7 + I.d * 25), 0);
      if (q.plan.length && !q.doing && !q.eating && !q.path) this.stop(q);
    }
    void S;
  },
  // 눈에 보이는 방의 물: 얼마나 깊은가, 손이 닿는 어디에 고였나, 문 밖 어디에 버리나
  puddles(q, h) {
    const m = q.mem.flood?.[h],
      S = this.sea,
      [gx, gz] = GATE[h],
      f = HOMES[h].f;
    if (!m) return;
    const I = S.inside(h);
    m.d = I.d;
    m.out2 = [r2(gx + f[0] * 0.9), r2(gz + f[1] * 0.9)];
    m.pools = [];
    if (I.d < 0.004) return;
    for (const c of ROOMS[HK.indexOf(h)]) {
      if (S.W[c] < 400) continue;
      const [x, z] = midAt(c),
        A = around([x, 0, z], h);
      if (A.length && !A.far) m.pools.push({ at: [x, z], d: S.depth(c) });
    }
  },
  // 바닥에 놓여 물에 잠긴 것
  sunk(h, x) {
    let n = 0;
    for (const l of this.store[h]?.[x] ?? [])
      if (l.P && !l.up)
        for (const p of l.P)
          if (p && p[1] < 0.02 + bodyOf(x).size[1] + 0.2 && this.sea.depth(cellAt(p[0], p[2])) > 0.003) n += Math.min(l.n, bodyOf(x).per ?? 1);
    return n;
  },
  soaks() {
    for (const h of HK) {
      if (!this.fl?.[h]?.on) continue;
      for (const x of Object.keys(this.store[h])) {
        const to = X[x].soak;
        if (!to) continue;
        let wet = 0;
        for (const l of this.store[h][x]) {
          if (!l.P || l.up) continue;
          const per = bodyOf(x).per ?? 1;
          for (let i = l.P.length - 1; i >= 0; i--) {
            const p = l.P[i];
            if (!p || p[1] > 0.02 + bodyOf(x).size[1] + 0.05 || this.sea.depth(cellAt(p[0], p[2])) < 0.006 || this.dice(170) % 5) continue;
            const n = Math.min(per, l.n);
            l.n -= n;
            l.P.splice(i, 1);
            wet += n;
          }
        }
        if (!wet) continue;
        this.store[h][x] = this.store[h][x].filter((l) => l.n > 1e-6);
        if (!this.store[h][x].length) delete this.store[h][x];
        this.put(h, to, [{ n: wet, made: [] }], { how: '젖음', x });
        const seen = this.p.filter((q) => q && !q.sleep && this.nook(q) === h).map((q) => q.id),
          e = { w: 0, a: '물길', s: '젖음', x, n: wet, to: h, at: h, seen, t: this.t, i: this.base + this.log.length };
        this.log.push(e);
        for (const q of seen) {
          M.remember(this.p[q], e, this.t);
          this.bother(this.p[q], '~' + h, 0.4, 60);
        }
        this.share(h);
      }
    }
  },
  cut2(k) {
    return this.cuts?.find((f) => f.k === k);
  },
  // 판 데가 넘쳤다: 더 깊어야 한다는 것을 안다. 넘치지 않았는데도 들었다면 다른 데서 온 것이다
  spillover(f) {
    f.over = this.t;
    f.good = 0;
    const e = { w: 0, a: '물길', s: '넘침', to: f.ref, k: f.k, at: f.ref, seen: [], t: this.t, i: this.base + this.log.length };
    for (const q of this.p)
      if (q && !q.sleep && q.home === f.ref) {
        e.seen.push(q.id);
        (q.mem.over ??= {})[f.k] = this.t;
        const c = (q.mem.craft ??= {});
        c.cut = Math.max(c.cut ?? 0, f.deep + 0.07);
        M.remember(q, e, this.t);
      }
    this.log.push(e);
  },
  // 비가 그쳤다. 많이 왔는데도 방이 말랐으면 판 보람이 있다
  cleared() {
    this.recall();
    for (const f of this.cuts ?? [])
      if (
        f.done &&
        HOMES[f.ref] &&
        !f.good &&
        this.poured > 1700 &&
        !(this.fl?.[f.ref]?.max > 0.005 && this.fl[f.ref].on) &&
        !(f.over > this.t - 900)
      ) {
        f.good = this.t;
        const e = {
          w: 0,
          a: '물길',
          s: '비켜감',
          to: f.ref,
          k: f.k,
          at: f.ref,
          /* 집에 있거나 집이 보이는 데 있던 사람만 안다 */ seen: this.p
            .filter((q) => q && !q.sleep && !q.away && !q.dead && (this.nook(q) === f.ref || this.sees3(q, HOMES[f.ref].x, HOMES[f.ref].z)))
            .map((q) => q.id),
          t: this.t,
          i: this.base + this.log.length,
        };
        this.log.push(e);
        for (const q of e.seen) {
          M.remember(this.p[q], e, this.t);
          if (this.p[q].home !== f.ref) continue;
          this.p[q].g.심심 = Math.max(0, this.p[q].g.심심 - 15);
          if (this.p[q].mem.irk) delete this.p[q].mem.irk['~' + f.ref];
        }
      }
  },
  // 여기 땅의 높이(0.01mm). 물길 바닥이면 거기 부은 것까지 친다
  topOf(c) {
    const at = midAt(c);
    return inBed(...at) ? Math.round(this.bedAt(...at) * U) : this.sea.z(c);
  },
  // 판 자리가 눈에 들어온다. 파고 있는 사람을 보면 누가 팠는지도 안다. 땅에 그려 둔 줄이 있으면 지금 높이를 다시 본다
  eye2(me) {
    for (const f of this.cuts ?? []) {
      const a = midAt(f.cells[f.cells.length >> 1].c);
      if (!this.inSight(me, f.cells) || this.split(me.x, me.z, ...a)) continue;
      const left = f.cells.filter((q) => this.sea.z(q.c) > q.b + EVEN),
        i = left[0];
      this.yields2(me, f);
      (me.mem.ct ??= {})[f.k] = {
        whole: !left.length,
        left: left.length,
        deep: f.deep,
        done: f.done,
        avoid: f.avoid,
        at: i ? midAt(i.c).map(r2) : midAt(f.cells[0].c).map(r2),
        t: this.t,
      };
      for (const q of this.p) if (q?.doing?.k === f.k) (me.mem.dug ??= {})[f.k] = q.id;
    }
    for (const k in me.mem.cut ?? {}) this.resees(me, me.mem.cut[k]);
  },
  inSight(me, cells) {
    return cells.some((q, i) => {
      if (i % 4) return false;
      const [x, z] = midAt(q.c);
      return sq(x - me.x) + sq(z - me.z) < 56;
    });
  },
  // 보이는 데의 높이를 다시 본다
  resees(me, d) {
    if (d.none) return;
    for (const o of [...d.cells, ...(d.heap ?? [])]) if (sq(o.at[0] - me.x) + sq(o.at[1] - me.z) < 56) o.y = this.topOf(o.c);
  },
  // 땅에 줄을 그려 본다: 어느 칸을 얼마나 낮추고 파낸 흙을 어디로 보내나. 남이 벌여 놓은 줄을 보았으면 그 줄을 잇는다
  lines(me, k, d) {
    const cell = (q) => {
        const at = midAt(q.c),
          n = Math.sqrt(sq(at[0] - me.x) + sq(at[1] - me.z)) || 1;
        return { c: q.c, at, b: q.b, y: this.topOf(q.c), to: q.e >= 0 ? midAt(q.e) : [at[0] + (at[0] - me.x) / n, at[1] + (at[1] - me.z) / n] };
      },
      f = me.mem.ct?.[k] && this.cut2(k),
      o = f ?? d;
    return ((me.mem.cut ??= {})[k] = o
      ? {
          k,
          ref: o.ref,
          deep: o.deep,
          side: o.side,
          near: o.near ?? [],
          avoid: (o.avoid ?? []).slice(),
          ...(o.foot ? { foot: o.foot } : {}),
          cells: o.cells.map(cell),
          ...(o.fill ? { heap: o.fill.map((c) => ({ c, at: midAt(c), y: this.topOf(c) })) } : {}),
          t: this.t,
        }
      : { none: 1, t: this.t });
  },
  // 물이 드는 집마다: 물이 오는 쪽을 가로질러 낮은 데까지 이어지는 줄. 넘치면 더 깊게, 남의 집으로 갔으면 비켜 가게 고쳐 그린다
  ditches(me) {
    for (const k in me.mem.irk ?? {}) {
      if (k[0] !== '~' || this.sky === '비') continue;
      const ref = k.slice(1),
        N = me.mem.flood?.[ref];
      if (!N?.side || me.mem.irk[k].n < 0.4) continue;
      const ck = k + '.' + sideOf(ref, N.side),
        d = me.mem.cut?.[ck];
      if (d?.none && this.t - d.t < 1440) continue;
      if (!d || d.none) {
        const far = me.t.인정 + (me.sk[WATER.key] ?? 0) * 0.6 > 0.92 ? HK.filter((h) => h !== ref) : [],
          o = me.mem.ct?.[ck] ? null : (course(this.sea, ref, N.side, depthOf(me), far) ?? course(this.sea, ref, N.side, depthOf(me)));
        this.lines(me, ck, o && { ...o, ref, avoid: far });
      } else this.redraws(me, ck, d);
    }
  },
  redraws(me, k, d) {
    if (d.cells.some((o) => o.y > o.b + EVEN)) return;
    const Y = me.mem.sorry?.[k],
      deep = depthOf(me);
    if (Y && !d.avoid.includes(Y.to)) {
      const E = extend(this.sea, d, [...d.avoid, Y.to]);
      d.avoid = [...d.avoid, Y.to];
      if (!E) return;
      const add = E.cells.map((q) => ({ c: q.c, at: midAt(q.c), b: q.b, y: this.topOf(q.c), to: midAt(q.e >= 0 ? q.e : q.c + 1) }));
      Object.assign(d, { cells: [...add, ...d.cells], near: E.near, turn: Y.to });
    } else if (me.mem.over?.[k] > (this.cut2(k)?.done ?? 0) && deep > d.deep + 0.02) {
      for (const o of d.cells) o.b -= Math.round((deep - d.deep) * U);
      Object.assign(d, { deep, again: 1 });
    }
  },
  // 머물 자리의 둘레: 그림의 크기만큼 둘러 낮추고 그 흙으로 안을 돋운다
  rings(me, k, p) {
    const ck = k + '^',
      d = me.mem.cut?.[ck];
    if (d && !d.none) this.redraws(me, ck, d);
    else if (p.g) this.lines(me, ck, this.plot(k, p.g));
  },
  // 판 자취: 누가 어디를 얼마나 낮췄나. 줄을 그린 사람이 첫 흙을 뜰 때 남고, 다 낮아지면 물이 갈 길이 생긴 것이다
  traces(me, k, c) {
    const d = me.mem.cut?.[k];
    if (!d?.cells) return;
    let f = this.cut2(k);
    if (!f)
      (this.cuts ??= []).push((f = { k, id: (this.cutn = (this.cutn ?? 0) + 1), ref: d.ref, by: me.id, t: this.t, cells: [], done: 0, good: 0 }));
    if (f.cells.length !== d.cells.length || f.deep !== d.deep) {
      const was = new Map(f.cells.map((q) => [q.c, q]));
      f.cells = d.cells.map((o) => ({ up: 0, w: 0, ...was.get(o.c), c: o.c, b: o.b, e: cellAt(...o.to) }));
      if (d.heap) f.fill = d.heap.map((o) => o.c);
      Object.assign(f, { deep: d.deep, side: d.side, near: d.near, avoid: d.avoid.slice(), done: 0, ...(d.foot ? { foot: d.foot } : {}) });
    }
    for (const q of f.cells) {
      const ok = this.sea.z(q.c) <= q.b + EVEN;
      if (ok && !q.up) Object.assign(q, { up: this.t, w: q.c === c ? me.id : q.w || me.id });
      else if (!ok) q.up = 0;
    }
    if (f.done || f.cells.some((q) => !q.up)) return;
    f.done = this.t;
    f.good = 0;
    this.emit({
      w: me.id,
      a: '물길',
      s: f.fill ? '터 돋움' : d.turn ? '비켜 줌' : d.again ? '더 팜' : '돌림',
      to: d.turn || f.ref,
      k,
      by: [...new Set(f.cells.map((o) => o.w))].filter((o) => o && o !== me.id),
    });
    if (d.turn) {
      const T = dwell(me, d.turn)[0];
      if (T) me.mem.say.push({ to: T, c: { a: '물길', s: '비켜 줌', w: me.id, to: d.turn, t: this.t }, t: this.t });
    }
    delete d.turn;
    delete d.again;
  },
  // 물이 온 데를 거슬러 올라가 본다. 판 자리에 닿으면 그것이 까닭이다
  trace2(me, s) {
    const S = this.sea,
      N = me.mem.flood?.[me.home];
    if (!N?.out) return false;
    if (this.run && (s.bank ?? !s.on)) {
      const r = this.dams(me, s, N);
      if (r === 1) return this.sees2(me, s, N);
      if (r === 2) s.bank = s.on = 0; /* 물가에는 까닭이 없다. 물이 온 쪽을 거슬러 본다 */
      else if (r) return;
    }
    if (!s.on) {
      s.on = 1;
      let c0 = -1,
        v = 0;
      for (let j = -3; j <= 3; j++)
        for (let i = -3; i <= 3; i++) {
          const c = cellAt(N.out[0] + i * GRID.C, N.out[1] + j * GRID.C);
          if (c >= 0 && S.R[c] > v) {
            v = S.R[c];
            c0 = c;
          }
        }
      N.traced = this.t;
      if (c0 < 0) return true;
      let L = upstream(S, c0);
      /* 거슬러 가다가 남이 판 자리를 지나면 거기서 멈춘다 */ const by = (c) =>
          (this.cuts ?? []).find(
            (o) =>
              o.ref !== me.home &&
              o.cells.some(
                (q) => q.up && Math.abs((q.c % GRID.N) - (c % GRID.N)) < 3 && Math.abs(Math.floor(q.c / GRID.N) - Math.floor(c / GRID.N)) < 3,
              ),
          ),
        j = L.findIndex(by);
      if (j >= 0) {
        L = L.slice(0, j + 1);
        s.hit = by(L[j]).k;
      }
      s.L = [L[L.length >> 1], L.at(-1)].map((c) => midAt(c));
      this.moved(me, { to: me.home, trace: 1 });
      this.head(me, null, this.stand(me, s.L[0]));
      return;
    }
    if (s.L.length > 1) {
      s.L.shift();
      this.head(me, null, this.stand(me, s.L[0]));
      return;
    }
    this.look(me);
    const f = s.hit && this.cut2(s.hit);
    N.why = f ? f.k : '산';
    if (!f) {
      this.knew(me, '물길을 봄', null, { use: '산', at2: me.home });
      return true;
    }
    const L = dwell(me, f.ref).filter((q) => q !== me.id),
      w = me.mem.dug?.[f.k] ?? L.sort((a, b) => (this.p[b].age < 60) - (this.p[a].age < 60) || M.rel(me, a).like - M.rel(me, b).like)[0];
    this.knew(me, '물길을 봄', null, { use: '판 자리', of: w, at2: f.ref });
    if (!w) return true;
    const e = { a: '물길', s: '보냄', w, to: me.home, from: f.ref, t: this.t, rid: 'w' + this.t + '_' + me.id };
    e.d = [[me.home, '쓸모', -30]];
    M.remember(me, e, this.t);
    M.swayBy(me, { ...e, a: '일' }, this.t, 0.5 + 0.5 * me.t.성미);
    if (0.25 + me.t.성미 + (me.t.말수 - 0.5) * 0.3 - me.t.겁 * 0.2 > 0.3) me.mem.say.push({ to: w, c: feels(me.id, -1, { ...e }), t: this.t });
    return true;
  },
  // 방에 든 물이 개울이 넘친 것이면, 어디가 막혔는지는 모른 채 물가를 따라 내려가며 본다. 메운 데가 눈에 들어오면 거기까지다
  dams(me, s, N) {
    const h = HOMES[me.home];
    if (!s.bank) {
      if (this.volume() < 0.6 || this.levelAt(h.z) < lift(h.x, h.z) - 0.35) return false;
      s.bank = 1;
      s.dam = h.z;
      N.traced = this.t;
      this.moved(me, { to: me.home, trace: 1 });
    } else {
      /* 쌓인 흙이 보이고, 그 위와 아래의 물 높이가 한 뼘 넘게 다르면 거기가 막은 데다. 잠정 */ const F = Object.keys(this.run.fill).filter((c) => this.sees3(me, ...midAt(+c), 81)),
        z = F.length ? midAt(+F[F.length >> 1])[1] : 0;
      if (F.length && Math.abs(this.levelAt(z - 2.5) - this.levelAt(z + 2.5)) > 0.2) {
        s.dam = z;
        return 1;
      }
      /* 한 번에 여섯 걸음씩. 물길이 끝나도록 없으면 다른 까닭이다 */ s.dam += 6 * (this.levelAt(h.z + 6) <= this.levelAt(h.z - 6) ? 1 : -1);
      if (Math.abs(s.dam) > 18) return 2;
    }
    s.on = 1;
    this.head(me, null, this.stand(me, [GROUND.STREAM.mid(s.dam) - 4.6, s.dam]));
    return true;
  },
  sees2(me, s, N) {
    N.why = 'dam';
    this.look(me);
    this.knew(me, '물길을 봄', null, { use: '메운 자리', at2: me.home });
    const C = (me.mem.craft ??= {});
    C.vent = 1;
    this.repic(me, me.mem.deep?.k ?? 'c:w:' + s.dam);
    irk(me, me.mem.deep?.k ?? 'c:w:' + s.dam, 4, this.t, 0);
    const saw = new Set(
      Object.entries(me.mem.hands ?? {})
        .filter(([k]) => k[0] === 'c')
        .flatMap(([, H]) => Object.keys(H).map(Number)),
    );
    for (const w of (this.run.fillBy ?? []).filter((q) => saw.has(q))) {
      if (w === me.id || this.p[w].home === me.home) continue;
      const e = { a: '물길', s: '막음', w, to: me.home, from: me.mem.deep?.k, t: this.t, rid: 'w' + this.t + '_' + me.id + '_' + w };
      e.d = [[me.home, '쓸모', -28]];
      M.remember(me, e, this.t);
      M.swayBy(me, { ...e, a: '일' }, this.t, 0.45 + 0.5 * me.t.성미);
      me.mem.say.push({ to: w, c: feels(me.id, -1, { ...e }), t: this.t });
    }
    for (const q of this.p)
      if (q && q !== me && q.home === me.home && q.age > 13)
        me.mem.say.push({ to: q.id, c: { lore: ['vent', 1], irk: me.mem.deep?.k }, t: this.t });
    return true;
  },
  stand(me, p) {
    return clear(p[0], p[1], 0.3) && !padOf(p[0], p[1], 0.4) ? [...p] : (this.around(me, p[0], p[1]) ?? [...p]);
  },
  // 제 집의 물을 남의 집으로 보냈다는 말을 들었다. 미안하면 다시 돌릴 마음을 먹는다
  told2(q, c, who) {
    const F = (this.cuts ?? []).filter((f) => f.ref === c.from && f.done && !f.avoid.includes(c.to)),
      k = (F.find((f) => f.near.includes(c.to)) ?? F[0])?.k;
    if (!k) return;
    if (yields(q, M.rel(q, who).like)) {
      (q.mem.sorry ??= {})[k] = { to: c.to, t: this.t };
      irk(q, c.from[0] === 'n' ? c.from : '~' + c.from, 1.6, this.t, 0);
    }
  },
  // 젖은 비탈에서 미끄러진다. 들고 가던 것 가운데 담긴 것은 쏟아진다
  slip(me) {
    if (!me.path) return;
    const c = cellAt(me.x, me.z),
      S = this.sea;
    if (c < 0) return;
    const g = Math.abs(lift(me.x, me.z + 0.3) - lift(me.x, me.z - 0.3)) / 0.6,
      wet = Math.max(S.W[c] > 40 ? 1 : 0, S.damp(c) > 0.85 ? 0.7 : 0);
    if (g < 0.25 || !wet) return;
    const load = M.kg(me.hand),
      wary = this.t - (me.mem.slid ?? -1e9) < 4320 ? 0.35 : 1,
      p =
        24 *
        wet *
        (roadAt(me.x, me.z) < 0.7 ? 0.6 : 1) *
        (1 + load / 9) *
        (me.why === '비' || me.plan[0]?.run ? 1.8 : 1) *
        (me.age > 60 || me.age < 12 ? 1.3 : 1) *
        wary;
    if (this.dice(180 + me.id) % 1000 >= p) return;
    me.mem.slid = this.t;
    me.wet += 14;
    me.g.피로 = Math.min(100, me.g.피로 + 3);
    me.hold = this.t + 2;
    let any = 0;
    for (const x of Object.keys(me.hand))
      if (BODY[x]?.pour && X[x].d && this.has(P_(me.id), x) >= 1) {
        const n = Math.max(1, Math.round(this.has(P_(me.id), x) * (0.5 + (this.dice(190) % 50) / 100))),
          L = this.take(P_(me.id), x, n);
        for (const l of L) this.ended(l, '쏟음', me.id, x);
        this.pourOut(x, n, me.x + (me.fx ?? 0) * 0.5, me.z + (me.fz ?? 0) * 0.5, null);
        this.emit({ w: me.id, a: '물길', s: '쏟음', x, n });
        any = 1;
      }
    if (!any) this.emit({ w: me.id, a: '몸', s: '미끄러짐' });
    me.fallen = this.t;
  },
  // 쏟는다: 묽은 몫은 물이 되어 흐르고 스민다. 걸쭉한 것은 제 두께만큼만 퍼져 그 자리에 남는다
  pourOut(x, n, a, b, inn) {
    const L = n * X[x].w,
      T = X[x].thick ?? 0,
      thin = T ? 0.55 : 1;
    this.sea.add(cellAt(a, b), L * thin);
    if (T) (this.blots ??= []).push({ x, at: [r2(a), r2(b)], L: L * (1 - thin), L0: L * (1 - thin), T, t: this.t, inn });
  },
};
const CAP = { sig: '', A: null };
void runs;
