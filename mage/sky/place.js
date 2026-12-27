// 놓기. 사람은 놓던 데 가까이의 빈자리에 맞춰 놓고, 손은 지치고 어둡고 어릴수록 빗나간다.
// 받쳐지면 그대로 있고, 받쳐지지 않으면 물리(phys.js)가 떨어뜨리고 굴리고 깨뜨린다. 어느 땅 어느 자리든 이 한 가지로 놓인다
import { feels } from './said.js';
import { POS } from './nav.js';
import { cellAt } from './wet.js';
import { RODS, isSheet } from './stuff.js';
import { SPOIL, JOIN, GROUND } from './land.js';
import { floats } from './body3.js';
import { Phys, makeBody, rot } from './phys.js';
import { sq, clear } from './solid.js';
import { HOMES } from './land.js';
import * as M from './mind.js';
import { keep, around } from './keep.js';
import { tops, uv, xz, topY, bodyOf, kindAt, around3, high, CLOTH, FOOT } from './tops.js';
// 넘어지지 않고 돌기만 한 것은 바로 놓인 것으로 적는다
const pose = (p, q) => (Math.abs(q[0]) < 0.025 && Math.abs(q[2]) < 0.025 ? [...p, r3(1 - 2 * q[1] * q[1]), r3(2 * q[1] * q[3])] : [...p, ...q]);
const r3 = (v) => Math.round(v * 1000) / 1000,
  abs = Math.abs,
  sqrt = Math.sqrt,
  cl = (v, a, b) => (v < a ? a : v > b ? b : v),
  CAP = 48,
  TILT = [
    [1, 0],
    [0.9962, 0.0872],
    [0.9962, -0.0872],
    [0.9848, 0.1736],
    [0.9848, -0.1736],
  ];
// 자세: [x, y, z, c, s] 는 바로 놓인 것(돌린 각의 코사인 · 사인), [x, y, z, q…] 는 넘어진 것
export const quat = (p) => {
  if (p.length > 5) return p.slice(3);
  const w = sqrt(Math.max(0, (1 + p[3]) / 2));
  return w < 0.01 ? [0, 1, 0, 0] : [0, p[4] / (2 * w), 0, w];
};
// 어느 축에서 본 반 크기
const half = (p, b, ax, az) => {
  const [a, h, c] = b.size;
  if (b.form === 'ball') return a;
  if (p.length === 5) return abs(p[3] * ax - p[4] * az) * a + abs(p[4] * ax + p[3] * az) * c;
  const q = p.slice(3),
    X1 = rot(q, [1, 0, 0]),
    Y1 = rot(q, [0, 1, 0]),
    Z1 = rot(q, [0, 0, 1]);
  return abs(X1[0] * ax + X1[2] * az) * a + abs(Y1[0] * ax + Y1[2] * az) * h + abs(Z1[0] * ax + Z1[2] * az) * c;
};
const tall = (p, b) => {
  if (b.form === 'ball') return b.size[0];
  if (p.length === 5) return b.size[1];
  const q = p.slice(3),
    y = (v) => abs(rot(q, v)[1]);
  return y([1, 0, 0]) * b.size[0] + y([0, 1, 0]) * b.size[1] + y([0, 0, 1]) * b.size[2];
};
const FLAT = { slab: 1, bowl: 1 };
export const Place = {
  // 이 자리에 놓인 것 하나하나
  things(ref, T) {
    const L = [],
      S = this.store[ref] ?? {};
    for (const x in S)
      for (const l of S[x])
        if (l.P)
          for (let i = 0; i < l.P.length; i++) {
            const p = l.P[i];
            if (p) L.push({ x, l, i, p, b: bodyOf(x) });
          }
    return T ? L.map((o) => this.onT(o, T)) : L;
  },
  onT(o, T) {
    const [u, v] = uv(T, o.p[0], o.p[2]),
      h = tall(o.p, o.b);
    return { ...o, u, v, eu: half(o.p, o.b, T.c, -T.s), ev: half(o.p, o.b, T.s, T.c), lo: o.p[1] - h, up: o.p[1] + h };
  },
  // T 위의 빈자리: 가려던 데서 가깝고, 같은 것 곁이고, 되도록 바닥에. near 는 [x, z]
  seat(ref, T, x, near, L, me, near2) {
    const b = bodyOf(x),
      [a, h, c] = b.size,
      rim = T.rim,
      gr = T.ground,
      J = gr ? this.toss(71, 8) : 0,
      base = T.b >= T.a ? (c >= a ? [1, 0] : [0, 1]) : c >= a ? [0, 1] : [1, 0],
      tw = rim || (T.a < 0.25 && T.b < 0.25) ? [1, 0] : TILT[this.toss(72, 5)],
      yw = gr
        ? [
            [1, 0],
            [0.7071, 0.7071],
            [0, 1],
            [-0.7071, 0.7071],
            [-1, 0],
            [-0.7071, -0.7071],
            [0, -1],
            [0.7071, -0.7071],
          ][J]
        : [base[0] * tw[0] - base[1] * tw[1], base[1] * tw[0] + base[0] * tw[1]];
    const eu = b.form === 'ball' ? a : abs(yw[0]) * a + abs(yw[1]) * c,
      ev = b.form === 'ball' ? a : abs(yw[1]) * a + abs(yw[0]) * c,
      [nu, nv] = uv(T, near[0], near[1]),
      O = L.filter(
        (o) => o.up > (T.p[1] ?? -9) - 0.01 && o.lo < (T.p[1] ?? 0) + (T.head ?? 1.4) && abs(o.u) < T.a + o.eu + 0.1 && abs(o.v) < T.b + o.ev + 0.1,
      ),
      edge = rim || gr ? 0 : 0.008 + 0.03 * (me?.t.부지런 ?? 0.5),
      mu = Math.max(0, T.a - eu),
      mv = Math.max(0, T.b - ev),
      su = rim ? 2 * eu + 0.006 : Math.max(0.035, eu * 0.55),
      sv = rim ? 2 * ev + 0.006 : Math.max(0.035, ev * 0.55),
      kin = O.filter((o) => o.x === x),
      top = rim ?? (T.head ? Math.min(0.34, T.head) : 0.34);
    let best = null,
      bs = 1e9;
    let u0 = -mu,
      u1 = mu,
      v0 = -mv,
      v1 = mv;
    if (gr) {
      u0 = Math.max(u0, nu - 1);
      u1 = Math.min(u1, nu + 1);
      v0 = Math.max(v0, nv - 1);
      v1 = Math.min(v1, nv + 1);
    }
    const N = Math.max(1, Math.floor((u1 - u0) / su + 1e-6) + 1),
      M = Math.max(1, Math.floor((v1 - v0) / sv + 1e-6) + 1),
      du = N > 1 ? (rim ? su : (u1 - u0) / (N - 1)) : 0,
      dv = M > 1 ? (rim ? sv : (v1 - v0) / (M - 1)) : 0,
      U0 = rim ? -((N - 1) * du) / 2 : N > 1 ? u0 : (u0 + u1) / 2,
      V0 = rim ? -((M - 1) * dv) / 2 : M > 1 ? v0 : (v0 + v1) / 2;
    for (let i = 0; i < N; i++)
      for (let j = 0; j < M; j++) {
        const u = U0 + i * du,
          v = V0 + j * dv;
        let y = null,
          H = null;
        for (const o of O)
          if (abs(o.u - u) < o.eu + eu + 0.002 && abs(o.v - v) < o.ev + ev + 0.002) {
            (H ??= []).push(o);
            if (y === null || o.up > y) y = o.up;
          }
        const [wx, wz] = xz(T, u, v),
          g = topY(T, wx, wz);
        if (near2 && sq(wx - near2[0]) + sq(wz - near2[1]) > 0.77) continue;
        if (
          T.free &&
          !(a > 0.9
            ? [-0.9, -0.45, 0, 0.45, 0.9].every((k) => {
                const [px, pz] = xz(T, u + k * a * yw[0], v - k * a * yw[1]);
                return clear(px, pz, 0.06);
              })
            : clear(wx, wz, Math.max(eu, ev) * 0.8) && !this.split(near[0], near[1], wx, wz, 0.3))
        )
          continue;
        if (H && rim && b.nest) for (const o of H) if (o.up > y - 0.002 && o.x === x && abs(o.u - u) < 0.03 && abs(o.v - v) < 0.03) H.nest = o;
        if (H && !rim) {
          let A = 0,
            mid = 0;
          for (const o of H)
            if (o.up > y - 0.006) {
              if (!FLAT[o.b.form] || (o.b.form === 'bowl' && o.x !== x) || (o.b.crush && o.x !== x) || o.p.length > 5) {
                A = -9;
                break;
              }
              A +=
                Math.min(o.u + o.eu, u + eu) - Math.max(o.u - o.eu, u - eu) > 0
                  ? (Math.min(o.u + o.eu, u + eu) - Math.max(o.u - o.eu, u - eu)) * (Math.min(o.v + o.ev, v + ev) - Math.max(o.v - o.ev, v - ev))
                  : 0;
              const dx = wx - o.p[0],
                dz = wz - o.p[2];
              if (abs(dx * o.p[3] - dz * o.p[4]) < o.b.size[0] * 0.4 && abs(dx * o.p[4] + dz * o.p[3]) < o.b.size[2] * 0.4) {
                mid = 1;
                if (b.nest && o.x === x) H.nest = o;
              }
            }
          if (!mid || A < 2.2 * eu * ev || b.form === 'ball' || b.form === 'stone' || b.form === 'log') continue;
        }
        if (H && H.nest) y -= 2 * h - b.nest;
        const lo = H ? Math.max(y, g) : g;
        if (
          lo + 2 * h - g > (rim ? Math.max(top, 2 * h) : Math.max(Math.min(0.34, 3 * Math.min(eu, ev)), 2 * h)) ||
          (T.head && lo + 2 * h - g > T.head)
        )
          continue;
        let s = sqrt(sq(u - nu) + sq(v - nv)) * (rim ? 0.1 : 0.8) + (lo - g) * (rim ? 9 : 2.2);
        if (kin.length && !gr) {
          let k = 9;
          for (const o of kin) {
            const d = sq(o.u - u) + sq(o.v - v);
            if (d < k) k = d;
          }
          s += sqrt(k) * 0.55 - 0.1;
        }
        if (edge) {
          const e = Math.min(T.a - eu - abs(u), T.b - ev - abs(v));
          if (e < edge) s += (edge - e) * 3;
        }
        if (s < bs) {
          bs = s;
          best = { u: H?.nest ? H.nest.u : u, v: H?.nest ? H.nest.v : v, y: lo, T, yw, eu, ev, H: !!H, nest: H?.nest ?? null };
        }
      }
    return best;
  },
  // 손의 흔들림(m). 정해 둔 확률이 아니라 그 사람의 지금 몸에서 나온다. 수치는 잠정
  shake(me) {
    if (!me) return 0;
    const once = me.mem.did.some((q) => q.a === '떨어짐' && this.t - q.t < 360) ? 0.2 : 1 /* 방금 떨어뜨린 사람은 손끝을 보며 놓는다 */,
      tired = Math.max(0, me.g.피로 - 45) / 55,
      d = this.view(me, []).dark,
      load = Math.max(0, me.age < 14 ? 1 : me.age > 64 ? 0.6 : 0);
    return (
      once *
      (0.006 + 0.052 * tired * tired + 0.018 * Math.max(0, d - 0.5) * 2 + 0.012 * load + (me.sick > 30 ? 0.015 : 0)) *
      (1.35 - 0.6 * me.t.부지런)
    );
  },
  toss(k, n) {
    return this.dice(k) % n;
  },
  // 걸음을 바꾸지 않는 주사위: 놓기만 쓴다
  dice(k) {
    let x = ((this.seed * 7919) ^ (this.t * 40503) ^ ((this.dn = (this.dn ?? 0) + 1) * 2654435761) ^ (k * 65537)) >>> 0;
    x = Math.imul(x ^ (x >>> 15), 2246822519) >>> 0;
    x = Math.imul(x ^ (x >>> 13), 3266489917) >>> 0;
    return (x ^ (x >>> 16)) >>> 0;
  },
  bell2(k) {
    return ((this.dice(k) % 1000) + (this.dice(k + 1) % 1000) + (this.dice(k + 2) % 1000) + (this.dice(k + 3) % 1000) - 1998) / 577;
  },
  // 어느 면에 놓을까: 놓던 데에서 가까운 면부터, 다 차면 그 앞의 바닥에
  where3(ref, x, l, near, hand) {
    if (l.at && !l.fall && FOOT[ref])
      return [{ p: [l.at[0] + FOOT[ref][0], null, l.at[2] + FOOT[ref][1]], a: 0.42, b: 0.24, c: 1, s: 0, rim: 0.5, work: 1 }];
    if (l.at && !l.fall) {
      const y = l.at[1] < 0.16 ? null : l.at[1] - 0.02;
      return [{ p: [l.at[0], y, l.at[2]], a: 0.25, b: 0.25, c: 1, s: 0, rim: 0.5, work: 1 }];
    }
    if (l.up) {
      const U = tops(ref).filter((T) => T.high);
      if (U.length) {
        U.aim = [U[0].p[0], U[0].p[2]];
        return [...U, ...this.where3(ref, x, { ...l, up: 0 }, near, hand)];
      }
    }
    const K = keep(ref, x),
      P = K?.pts ?? [[near[0], 0, near[1]]];
    let p = P[0],
      d0 = 1e9;
    for (const q of P) {
      const d = sq(q[0] - near[0]) + sq(q[2] - near[1]);
      if (d < d0) {
        d0 = d;
        p = q;
      }
    }
    const L = [];
    for (const T of tops(ref)) {
      if (T.cloth || (T.only && !T.only.includes(x)) || (T.not && T.not.includes(x))) continue;
      const [u, v] = uv(T, p[0], p[2]),
        a = Math.max(0, abs(u) - T.a),
        b = Math.max(0, abs(v) - T.b);
      L.push([sqrt(a * a + b * b) + abs((T.p[1] ?? 0) - p[1]) * 1.2 - (T.only ? 3 : 0), T]);
    }
    L.sort((a, b) => a[0] - b[0]);
    const F = L.map((o) => o[1]);
    F.aim = [p[0], p[2]];
    F.push({ p: [p[0], null, p[2]], a: 1.5, b: 1.5, c: 1, s: 0, ground: 1, free: 1 });
    return F;
  },
  // 손이 닿는 데서 벗어났나. 자리 밖으로 멀리 굴러간 것은 잃어버린 것이고, 하루가 지나면 풀숲에 묻힌다
  // 바닥에 떨어져 있는 것이 눈에 들어온다. 처음 보는 깨진 것이면 누가 그랬을까 한다
  spill(me) {
    const ref = me.at,
      S = this.store[ref],
      t = this.t,
      F = [],
      N = {};
    if (!this.litter?.[ref]) {
      if (me.mem.fell?.[ref]) delete me.mem.fell[ref];
      return;
    }
    for (const x in S)
      for (const l of S[x])
        if (l.fall && !(JOIN && (RODS()[x] || isSheet(x)) && this.frames?.some((f) => f.ref === ref && !f.done))) {
          const mine = me.mem.did.some((d) => d.a === '떨어짐' && d.to === ref && t - d.t < 300 && (d.x === x || d.x === l.was));
          if (!((me.mem.nope?.[l.k] ?? -1e9) > t - 1440) && around(l.at).length) F.push({ x, at: l.at, t, mine, k: l.k });
          if (l.was && !me.mem.shard?.[l.k]) {
            (me.mem.shard ??= {})[l.k] = t;
            if (ref === me.home || me.mem.place[ref]?.own === me.home || me.mem.place[ref]?.alms === me.home) (N[l.was] ??= []).push(l);
          }
        }
    (me.mem.fell ??= {})[ref] = F.slice(0, 4);
    for (const x in N) this.wonder(me, ref, N[x][0], N[x].length);
  },
  wonder(me, ref, l, n) {
    const w = M.blameFor(me, ref, this.t),
      e = { a: '떨어짐', x: l.was, n, to: ref, how: '깨짐', own: me.home, miss: true, rid: 'b' + l.k + '_' + me.id, t: this.t, ...(w ? { w } : {}) };
    this.knew(me, '깨진 것을 봄', l.was, { at2: ref, ...(w ? { of: w } : {}) });
    M.remember(me, e, this.t);
    if (w && me.age > 12 && me.t.성미 + this.toss(91, 10) * 0.06 > 0.42) me.mem.say.push({ to: w, c: feels(me.id, -1, M.shape(e)), t: this.t });
  },
  // 물건 하나를 놓는다
  putDown(ref, x, l, i, H) {
    const me = H?.w ? this.p[H.w] : null,
      b = bodyOf(x),
      hand = me ? [me.x, me.z] : null,
      W = this.where3(ref, x, l, hand ?? [0, 0], hand),
      aim = l.at ? [l.at[0], l.at[2]] : hand && W.aim ? [(W.aim[0] * 1.6 + hand[0]) / 2.6, (W.aim[1] * 1.6 + hand[1]) / 2.6] : (W.aim ?? [0, 0]);
    if (!me && !l.at && !HOMES[ref] && W[0]?.ground && !W[0].free) {
      const T = W[0];
      aim[0] = T.p[0] + ((this.toss(81, 201) - 100) / 100) * T.a * 0.9;
      aim[1] = T.p[2] + ((this.toss(82, 201) - 100) / 100) * T.b * 0.9;
    }
    let s = null;
    for (const r of hand && !l.at ? [hand, null] : [null]) {
      for (const T of W) {
        s = this.seat(ref, T, x, aim, this.things(ref, T), me, r);
        if (s) break;
      }
      if (s) break;
    }
    if (!s) {
      l.P[i] = 0;
      return;
    }
    const { T } = s,
      flat = T.ground || T.rim,
      m = flat || (s.nest && this.shake(me) < 0.03) ? 0 : this.shake(me),
      ou = m * this.bell2(11),
      ov = m * this.bell2(21),
      put = (u, v, y) => {
        const [wx, wz] = xz(T, u, v),
          y0 = T.ground ? topY(T, wx, wz) : y;
        return [
          r3(wx),
          r3((T.ground && !s.H ? y0 : y) + b.size[1] * (b.form === 'ball' ? 0 : 1) + (b.form === 'ball' ? b.size[0] : 0)),
          r3(wz),
          r3(s.yw[0] * T.c - s.yw[1] * T.s),
          r3(s.yw[1] * T.c + s.yw[0] * T.s),
        ];
      };
    let u = s.u + ou,
      v = s.v + ov;
    const ti = JOIN && !flat ? tops(ref).indexOf(T) : -1;
    if (ti >= 0 && u > T.a - 0.004 && this.edge(ref, ti, 1)) u = Math.max(0, T.a - s.eu * 0.6);
    const out = abs(u) > T.a - 0.004 || abs(v) > T.b - 0.004,
      L = m
        ? this.things(ref, T).filter(
            (o) => !(s.nest && o.x === x && abs(o.u - s.u) < 0.04 && abs(o.v - s.v) < 0.04) && o.lo < s.y + 2 * b.size[1] && o.up > s.y + 0.01,
          )
        : [],
      bang = L.some((o) => abs(o.u - u) < o.eu + s.eu - 0.02 && abs(o.v - v) < o.ev + s.ev - 0.02),
      rolls = b.form === 'ball' && !flat && sqrt(ou * ou + ov * ov) > 0.012;
    if (!out && !bang && !rolls) {
      for (const o of L)
        if (abs(o.u - u) < o.eu + s.eu && abs(o.v - v) < o.ev + s.ev) {
          u = s.u;
          v = s.v;
        }
      return (l.P[i] = put(u, v, s.y));
    }
    // 빗나갔다. 옆의 것과 함께 물리에 맡긴다
    const p = put(u, v, s.y + (bang ? 0.05 : 0.02));
    if (T.ground) p[1] += 0.02;
    const [vx, vz] = [(ou * T.c + ov * T.s) * 12, (-ou * T.s + ov * T.c) * 12];
    l.P[i] = p;
    const n1 = l.n;
    this.tumble(ref, [{ x, l, i, p, b, v: [cl(vx, -1, 1), 0, cl(vz, -1, 1)], me: 1 }], { how: '놓음', w: me?.id ?? 0 });
    if (ti >= 0) this.slipped(me, ref, x, T, ti, l, n1);
    return p;
  },
  // 땅 밖의 물에 떨어진 것은 물이 가져간다. 뜨는 것은 떠내려가고 무거운 것은 가라앉는다
  swept(x, l, p) {
    if (GROUND.land?.(p[0], p[2], 0) ?? true) return false;
    this.ended(l, floats(x, l) ? '떠내려감' : '가라앉음', 0, x);
    return true;
  },
  // 물건이 어디의 것인지는 지금 놓인 위치가 정한다. 굴러가거나 떠밀려 다른 데에 가면 그 데의 것이다
  rebag(ref) {
    if (ref[1] === ':' && ref[0] !== 's') return;
    const S = this.store[ref];
    for (const x of Object.keys(S ?? {})) {
      let out = null;
      for (const l of S[x]) {
        const p = l.P?.find((q) => q) ?? (l.fall ? l.at : null);
        if (!p) continue;
        const r = this.nearRef(p[0], p[2]);
        if (r !== ref) (out ??= []).push([l, r]);
      }
      if (!out) continue;
      for (const [l, r] of out) {
        S[x].splice(S[x].indexOf(l), 1);
        ((this.store[r] ??= {})[x] ??= []).push(l);
      }
      if (!S[x].length) delete S[x];
    }
  },
  // 테두리 안이나 일하는 자리에 쌓인 것. 무너지지 않는다
  rimmed(ref, o) {
    return (
      (!!o.l.at && !o.l.fall) ||
      tops(ref).some((T) => {
        if (!T.rim) return false;
        const [u, v] = uv(T, o.p[0], o.p[2]);
        return abs(u) < T.a + 0.02 && abs(v) < T.b + 0.02;
      })
    );
  },
  // 받쳐지지 않는 것들과 그 곁의 것을 가라앉을 때까지 흘린다
  tumble(ref, L, { how, w, wind }) {
    if (!wind && L.some((o) => o.p[1] > 0.9)) this.nets(L);
    const c = L[0].p,
      near = this.things(ref)
        .filter((o) => !this.rimmed(ref, o) && !L.some((q) => q.l === o.l && q.i === o.i) && sq(o.p[0] - c[0]) + sq(o.p[2] - c[2]) < 0.5)
        .sort((a, b) => sq(a.p[0] - c[0]) + sq(a.p[2] - c[2]) - sq(b.p[0] - c[0]) - sq(b.p[2] - c[2]))
        .slice(0, 13 - Math.min(12, L.length)),
      U = [...L, ...near],
      B = U.map((o) => [o.l.k + '.' + o.i, o.x, o.p.slice(0, 3), quat(o.p), o.v ?? [0, 0, 0]]),
      m = {
        ref,
        t: this.t,
        how,
        B,
        wind,
        boxes: JOIN ? [...around3(ref, c[0], c[2]), ...this.lips(ref), ...this.walls3(ref, c, B)] : around3(ref, c[0], c[2]),
        floor: null,
        at: c.slice(0, 3),
        low: this.lows(c[0], c[2]),
      };
    this.moves = [...(this.moves ?? []).filter((q) => q.t === this.t), m];
    /* 함께 흔들리지 않는 것도 거기 있다. 떨어지는 것이 뚫고 들어가지 못한다 */ const piled = this.things(ref)
      .filter((o) => sq(o.p[0] - c[0]) + sq(o.p[2] - c[2]) < 1 && !U.some((q) => q.l === o.l && q.i === o.i))
      .map((o) =>
        o.p.length === 5 && o.b.form !== 'ball'
          ? { p: o.p.slice(0, 3), h: [o.b.size[0], tall(o.p, o.b), o.b.size[2] ?? o.b.size[0]], c: o.p[3], s: o.p[4], mu: o.b.mu }
          : { p: o.p.slice(0, 3), h: [half(o.p, o.b, 1, 0), tall(o.p, o.b), half(o.p, o.b, 0, 1)].map((v) => v * 0.9), c: 1, s: 0, mu: o.b.mu },
      );
    if (piled.length) m.boxes = [...m.boxes, ...piled];
    const F = this.under3(ref, U),
      B0 = m.boxes,
      near4 = () => [...B0, ...F.flatMap((q) => this.frameOf(q, ref))];
    if (F.length) m.boxes = near4();
    let f = launch(m).settle(wind ? 5 : 6);
    if (F.length && this.struck(f, U, ref, how)) {
      /* 맞고 넘어진 사람이 있으면, 넘어진 몸 위로 떨어진다 */ m.boxes = near4();
      f = launch(m).settle(wind ? 5 : 6);
    }
    const E = {},
      X1 = {},
      gone = [],
      hide = (m.hide = []);
    m.end = f.t;
    const hit = (f.hits ?? []).filter((h) => h.k || h.g);
    f.B.forEach((o, j) => {
      const u = U[j],
        p = o.p.map(r3),
        q = o.q.map((v) => Math.round(v * 1e4) / 1e4),
        y0 = u.p[1],
        d = sqrt(sq(p[0] - u.p[0]) + sq(p[2] - u.p[2])),
        fell = y0 - p[1] > 0.15 || (wind && d > 0.35),
        lost = p[1] < Math.min(-0.6, Math.max(-8, this.soilY(p[0], p[2])) - 0.6);
      if (!o.broken && !fell && d < 0.004 && abs(y0 - p[1]) < 0.02) {
        hide.push(u.l.P[u.i]);
        return;
      }
      if (!o.broken && !fell) {
        hide.push((u.l.P[u.i] = pose(p, q)));
        return;
      }
      gone.push([u, p, q, !!o.broken, lost]);
      const k = o.broken ? '깨짐' : wind ? '바람' : u.me ? (u.b.form === 'ball' ? '구름' : '손') : '밀림';
      (o.broken ? X1 : E)[u.x] = { n: ((o.broken ? X1 : E)[u.x]?.n ?? 0) + 1, k };
    });
    const S = this.store[ref];
    for (const [u, p, q, brk, lost] of gone) {
      const l = u.l,
        per = Math.min(l.n, u.b.per ?? 1),
        /* 담긴 물은 떨어진 데에 쏟아진다 */ pour = l.fill > 0 ? (l.fill * per) / l.n : 0;
      if (pour) {
        l.fill -= pour;
        if (l.fill < 1e-9) delete l.fill;
        this.sea?.add(cellAt(p[0], p[2]), pour);
      }
      l.n -= per;
      l.P[u.i] = null;
      if (lost) {
        this.ended({ ...l, n: per }, '아래로 빠짐', w, u.x);
        continue;
      }
      if (this.swept(u.x, l, p)) continue;
      const to = brk ? SPOIL : u.x,
        n = {
          n: per,
          made: l.made,
          hand: l.hand,
          day: this.t,
          at: [p[0], p[1], p[2]],
          P: [pose(p, q)],
          fall: 1,
          id: l.id,
          h: (l.h ?? []).slice(),
          ...(l.of ? { of: l.of } : {}),
          ...(l.wet !== undefined ? { wet: l.wet } : {}),
          ...(l.lit > this.t ? { lit: l.lit } : {}),
          ...(brk ? { was: u.x } : {}),
        };
      n.h.push([this.t, wind ? '날림' : brk ? '깨짐' : '떨어짐', ref, w]);
      hide.push(n.P[0]);
      const bag =
        ref[1] === ':' && ref[0] !== 's' && sq(p[0] - (POS[ref]?.[0] ?? p[0])) + sq(p[2] - (POS[ref]?.[1] ?? p[2])) < 16
          ? ref
          : this.nearRef(p[0], p[2]);
      n.k = ++this.uid;
      ((this.store[bag] ??= {})[to] ??= []).push(n);
      u.k2 = n.k;
      u.l2 = { ref: bag, l: n };
    }
    for (const [u] of gone) if (u.l.P) u.l.P = u.l.P.filter((p) => p !== null);
    for (const x of Object.keys(S)) {
      S[x] = S[x].filter((l) => l.n > 1e-6);
      if (!S[x].length) delete S[x];
    }
    const C = { at: c };
    for (const x in E) this.fell(ref, x, E[x].n, E[x].k, 0, w, C, gone);
    for (const x in X1) this.fell(ref, x, X1[x].n, '깨짐', 0, w, C, gone);
    for (const q of F) {
      if (q.kind) continue;
      q.pin ??= this.nook(q) ?? ref;
      if (q.pin && !this.weight(q).length) q.pin = null;
      else if (q.pin && !q.tug0 && !q.dead && q.down) {
        q.tug0 = this.t;
        this.emit({ w: q.id, a: '몸', s: '깔림', down: 1, x: this.weight(q)[0].x });
      }
      if (!q.pin) q.tug0 = 0;
    }
    if (hit.length) this.strikes(hit, U, ref, how);
  },
  // 걸음이 끝날 때: 늘고 준 만큼 놓고 걷는다. 누가 했는지 알면 그 사람 앞에서 고른다
  tidy() {
    const H0 = this.hands;
    this.hands = undefined;
    this.dn = 0;
    for (const ref in this.store) {
      const S = this.store[ref];
      let D = null,
        k = 0,
        lit = 0;
      for (const x in S) {
        const K = kindAt(ref, x);
        if (K === 1) continue;
        const per = bodyOf(x).per ?? 1;
        for (const l of S[x]) {
          if (l.fall) {
            lit = 1;
            continue;
          }
          if ((K === 2 && !l.at && !l.P?.some((q) => q)) || (l.at && CLOTH[ref])) {
            if (l.P) l.P = undefined;
            continue;
          }
          k += l.P?.length ?? 0;
          const n = Math.min(CAP, Math.ceil(l.n / per - 1e-6));
          if ((l.P?.length ?? 0) !== n) (D ??= []).push([x, l, n]);
        }
      }
      if (lit) (this.litter ??= {})[ref] = 1;
      else if (this.litter?.[ref]) delete this.litter[ref];
      const N = (this.tally ??= {});
      if (!D && !H0?.[ref] && (N[ref] ?? 0) === k) continue;
      this.sort2(ref, D ?? [], H0?.[ref]);
      let m = 0;
      for (const x in S) for (const l of S[x]) if (!l.fall && l.P) m += l.P.length;
      N[ref] = m;
      this.rebag(ref);
    }
  },
  sort2(ref, D, H) {
    const me = H?.w ? this.p[H.w] : null,
      free = [],
      at = me ? [me.x, me.z] : null;
    let last = null;
    const came = {},
      went = {};
    for (const [x, l, n] of D)
      if (l.P && l.P.length > n) {
        const b = bodyOf(x),
          all = this.things(ref);
        while (l.P.length > n) {
          const j = this.topmost(l, b, all, at);
          const [p] = l.P.splice(j, 1);
          if (p) {
            free.push(p);
            (went[x] ??= []).push(p);
            last = p;
          }
          for (let q = all.length - 1; q >= 0; q--) if (all[q].l === l) all.splice(q, 1);
          l.P.forEach((p2, i) => p2 && all.push({ x, l, i, p: p2, b }));
        }
      }
    // 통째로 들려 간 묶음이 있던 자리. 그 위에 있던 것은 내려앉는다
    if (H?.took)
      for (const [x, p] of H.took) {
        free.push(p);
        (went[x] ??= []).push(p);
        last = p;
      }
    if (!me)
      /* 저절로 다른 것이 된 것은 있던 그 자리에 있다. 위에 얹힌 것은 그다음에 내려앉는다 */ for (const [x, l, n] of D) {
        l.P ??= [];
        while (l.P.length < n) {
          const k = free.findIndex(
            (p) => p.length === 5 && !this.things(ref).some((o) => abs(o.p[0] - p[0]) + abs(o.p[2] - p[2]) < 0.02 && abs(o.p[1] - p[1]) < 0.02),
          );
          if (k < 0) break;
          const p = free.splice(k, 1)[0];
          l.P.push([p[0], r3(this.under(ref, p, x, l)), p[2], p[3], p[4]]);
        }
      }
    this.sag(ref, H?.w);
    for (const [x, l, n] of D) {
      l.P ??= [];
      while (l.P.length < n) {
        const i = l.P.length;
        l.P.push(0);
        const q = this.putDown(ref, x, l, i, H);
        if (q) (came[x] ??= []).push((last = q));
        if (l.n <= 0) break;
      }
    }
    void last;
    for (const s of this.shown ?? [])
      if (s.o === ref) {
        const w = this.p[s.w],
          B = bodyOf(s.x),
          d = (p) => {
            if (!w) return 0;
            const g = this.grab(p, B, w);
            return sq(g[0] - w.x) + sq(g[2] - w.z);
          },
          Q = s.how === '집음' ? went[s.x] : ['놓음', '내려놓음'].includes(s.how) ? came[s.x] : null;
        if (!Q?.length) continue;
        Q.sort((a, b) => d(a) - d(b));
        s.ps = Q.slice(0, 6);
        if (s.how !== '내려놓음' && d(Q[0]) < 0.79) s.at = w ? this.grab(Q[0], B, w).slice(0, 3) : Q[0].slice(0, 3);
      }
  },
  // 한 묶음에서 손이 갈 하나: 위에 얹힌 것이 없고 가까운 것
  topmost(l, b, all, at, out) {
    let j = l.P.indexOf(0),
      bs = 1e9;
    if (j < 0)
      for (let i = 0; i < l.P.length; i++) {
        const p = l.P[i],
          up = p[1] + tall(p, b),
          hu = half(p, b, 1, 0),
          hv = half(p, b, 0, 1);
        let hid = 0;
        for (const o of all)
          if (
            o.p[1] > p[1] + 0.01 &&
            abs(o.p[0] - p[0]) < hu + 0.2 &&
            abs(o.p[2] - p[2]) < hv + 0.2 &&
            !(o.l === l && o.i === i) &&
            abs(o.p[0] - p[0]) < half(o.p, o.b, 1, 0) + hu - 0.01 &&
            abs(o.p[2] - p[2]) < half(o.p, o.b, 0, 1) + hv - 0.01 &&
            o.p[1] - tall(o.p, o.b) < up + 0.03
          ) {
            hid = 1;
            break;
          }
        const s = (at ? sq(p[0] - at[0]) + sq(p[2] - at[1]) : -p[1]) + hid * 50;
        if (s < bs) {
          bs = s;
          j = i;
        }
      }
    if (out) out.s = j < 0 ? 99 : l.P[j] === 0 ? -1 : bs;
    return j;
  },
  // 여러 묶음 가운데 위에 있는 것부터 집는다
  byHand(ref, x, me) {
    const L = this.store[ref]?.[x];
    if (!L || L.length < 2 || !L.some((l) => l.P && !l.at)) return;
    const all = this.things(ref),
      b = bodyOf(x),
      S = new Map(
        L.map((l, i) => {
          const o = { s: 60 + i * 0.001 };
          if (l.P && !l.fall && !l.at) this.topmost(l, b, all, [me.x, me.z], o);
          return [l, o.s];
        }),
      );
    L.sort((a, c) => S.get(a) - S.get(c));
  },
  // 긴 것은 가운데가 아니라 가까운 데를 잡는다
  grab(p, b, me) {
    if (p.length !== 5 || b.form === 'ball') return p;
    const dx = me.x - p[0],
      dz = me.z - p[2],
      u = cl(dx * p[3] - dz * p[4], -b.size[0] * 0.8, b.size[0] * 0.8),
      v = cl(dx * p[4] + dz * p[3], -b.size[2] * 0.8, b.size[2] * 0.8);
    return [p[0] + u * p[3] + v * p[4], p[1], p[2] - u * p[4] + v * p[3]];
  },
  // 손을 뻗을 만한 것 몇: 가까운 것부터. 자리를 고를 때는 한 뼘 어림이면 넉넉하다
  handy(ref, x, me) {
    const L = (this.store[ref]?.[x] ?? []).filter((l) => l.P && !l.at && l.P.some((p) => p) && this.mine(me, l));
    if (!L.length) return null;
    const all = this.things(ref),
      b = bodyOf(x),
      O = [];
    for (const l of L) {
      const o = {},
        j = this.topmost(l, b, all, [me.x, me.z], o);
      if (l.P[j]) O.push([o.s, this.grab(l.P[j], b, me)]);
    }
    if (!O.length) return null;
    O.sort((a, c) => a[0] - c[0]);
    return O.slice(0, 4).map(([, p]) => [Math.round(p[0] * 20) / 20, p[1], Math.round(p[2] * 20) / 20]);
  },
  // 이 자세 바로 아래의 받침 높이에 맞춘 가운데 높이
  // 땅에 놓이면 어느 높이에 얹히나. 긴 것은 양쪽에 걸치면 가운데가 비어도 떠 있다
  restY(p, b) {
    const y = this.soilY(p[0], p[2]);
    if (b.form !== 'log' || b.size[0] < 0.6) return y;
    const u =
      p.length === 5
        ? [p[3], -p[4]]
        : (() => {
            const r = rot(p.slice(3), [1, 0, 0]);
            return [r[0], r[2]];
          })();
    let L = -99,
      R = -99;
    for (let s = 0.15; s <= 1; s += 0.17) {
      L = Math.max(L, this.soilY(p[0] - u[0] * b.size[0] * s, p[2] - u[1] * b.size[0] * s));
      R = Math.max(R, this.soilY(p[0] + u[0] * b.size[0] * s, p[2] + u[1] * b.size[0] * s));
    }
    return Math.max(y, Math.min(L, R));
  },
  under(ref, p, x, l) {
    const b = bodyOf(x),
      h = b.form === 'ball' ? b.size[0] : b.size[1];
    let y = null;
    for (const T of tops(ref))
      if (!T.cloth && !T.ground) {
        const [u, v] = uv(T, p[0], p[2]);
        if (abs(u) < T.a && abs(v) < T.b && T.p[1] < p[1] + 0.02) y = Math.max(y ?? -9, T.p[1]);
      }
    if (l.at && !l.fall && l.at[1] > 0.16) y = Math.max(y ?? -9, l.at[1] - 0.02);
    y ??= this.restY(p, b);
    for (const o of this.things(ref))
      if (o.p[1] < p[1] - 0.012 && abs(o.p[0] - p[0]) < half(o.p, o.b, 1, 0) * 0.9 && abs(o.p[2] - p[2]) < half(o.p, o.b, 0, 1) * 0.9)
        y = Math.max(y, b.nest && o.x === x ? o.p[1] - h + b.nest : o.p[1] + tall(o.p, o.b));
    return y + h;
  },
  // 밑의 것이 빠졌다: 바로 내려앉으면 내려앉고, 옆의 것에 걸리면 물리에 맡긴다
  sag(ref, w) {
    for (const o of this.things(ref).sort((a, b) => a.p[1] - b.p[1])) {
      if (o.p.length !== 5 || !o.l.P || (o.l.at && !o.l.fall)) continue;
      const y = this.under(ref, o.p, o.x, o.l),
        d = o.p[1] - y;
      if (d < 0.006) continue;
      const h = tall(o.p, o.b),
        hu = half(o.p, o.b, 1, 0),
        hv = half(o.p, o.b, 0, 1),
        jam = this.things(ref).some(
          (q) =>
            !(q.l === o.l && q.i === o.i) &&
            abs(q.p[0] - o.p[0]) < half(q.p, q.b, 1, 0) + hu - 0.02 &&
            abs(q.p[2] - o.p[2]) < half(q.p, q.b, 0, 1) + hv - 0.02 &&
            q.p[1] + tall(q.p, q.b) > y - h + 0.02 &&
            q.p[1] < o.p[1],
        );
      if (jam && !(o.b.nest && d < 0.08)) {
        if (this.rimmed(ref, o)) continue;
        this.tumble(ref, [{ ...o }], { how: '빠짐', w: w ?? 0 });
        return;
      }
      o.l.P[o.i] = [o.p[0], r3(y), o.p[2], o.p[3], o.p[4]];
    }
  },
  // 바람이 불어오는 쪽에 집이나 둘러막은 것이 있으면 바람이 닿지 않는다
  windshade(p) {
    const w = this.windway(),
      n = sqrt(sq(w[0]) + sq(w[1])) || 1;
    return this.split(p[0], p[2], p[0] - (w[0] / n) * 4.5, p[2] - (w[1] / n) * 4.5, Math.max(0.3, p[1])) > 0;
  },
  // 바깥에 놓인 가벼운 것은 센 바람에 밀린다. 문지르는 힘보다 바람이 셀 때만
  blow() {
    const v = this.windv() * 1.15;
    for (const ref in this.store) {
      if (CLOTH[ref]) continue;
      for (const o of this.things(ref)) {
        if (!o.l.P?.includes(o.p) || !o.b.air || this.windshade(o.p) || (o.l.at && !o.l.fall) || 0.66 * o.b.air * v * v * 0.35 < o.b.mu * o.b.w * 9.8)
          continue;
        if (this.things(ref).some((q) => q.p[1] > o.p[1] + 0.02 && sq(q.p[0] - o.p[0]) + sq(q.p[2] - o.p[2]) < 0.03)) continue;
        this.tumble(ref, [{ ...o, me: 1 }], { how: '바람', w: 0, wind: { v: v / 1.15, d: this.windway(), seed: this.t % 997 } });
      }
    }
  },
};
// 물리를 세운다. 화면도 이것으로 똑같이 다시 흘린다
export function launch(m) {
  const LO = m.low?.length ? new Map(m.low.map((o) => [o[0], o[1]])) : null,
    f = new Phys({
      ground: m.floor === null || m.floor === undefined ? (LO ? (x, z) => LO.get(cellAt(x, z)) ?? high(x, z) : high) : () => m.floor,
      boxes: m.boxes,
      wind: m.wind,
    });
  for (const [id, x, p, q, v] of m.B) f.add(makeBody(id, bodyOf(x), p, q, v));
  return f;
}
