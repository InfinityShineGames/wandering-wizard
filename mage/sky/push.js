// 지은 것을 누르고 미는 것들. 무엇이든 힘으로만 바꾼다: 조각의 무게, 흐르는 공기와 물, 밟고 선 사람, 놓인 물건, 와서 부딪힌 것
// 집인지 다리인지는 묻지 않는다. 물에 잠긴 데는 물이, 나온 데는 바람이 민다
import { JOIN, STUFF as X, HOMES } from './land.js';
import { piece, strain, drag, blow } from './strain.js';
import { STREAM as D, inBed } from './stream.js';
import { cellAt } from './wet.js';
import { sq } from './solid.js';
import { makeBody, rot } from './phys.js';
import { bodyOf } from './tops.js';
import { tall } from './hurt.js';
import * as M from './mind.js';
import { KIND, isSheet, heavy } from './stuff.js';
const abs = Math.abs,
  sqrt = Math.sqrt,
  G = 9.8,
  cl = (v, a, b) => (v < a ? a : v > b ? b : v),
  mid = (q) => q.p ?? [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2, (q.a[2] + q.b[2]) / 2],
  AIR = 1.2,
  WATER = 1000,
  face = (q) => {
    if (q.wall) return q.wall;
    if (q.side) return q.side === 1 ? [0, 0, 1] : [1, 0, 0];
    const d = [q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]],
      l = sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) || 1,
      x = d.map((v) => v / l),
      h = sqrt(x[0] * x[0] + x[2] * x[2]) || 1,
      z = [-x[2] / h, 0, x[0] / h];
    return [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  };
const sheet = (q) => !!q.wide || isSheet(q.x);
export const NAME = { root: '뽑힘', tie: '풀림', lash: '묶은 데', break: '부러짐' };
const TEAR = 1800; /* 엮은 풀이 한 점에서 버티는 힘(N). 잠정 */
export const Push = {
  // 발에 실리는 무게: 제 몸과 손에 든 것과 업은 사람과 함께 쥔 것의 제 몫. 몸무게는 키의 제곱에 22를 곱한다(보통 몸의 체질량 지수)
  heft(q) {
    const o = q.bear ? this.p[typeof q.bear === 'object' ? q.bear.id : q.bear] : null,
      T = q.grip?.up ? q.grip : null;
    return 22 * tall(q) * tall(q) + M.kg(q.hand, 1) + (o ? 22 * tall(o) * tall(o) : 0) + (T ? X[T.x].w / Object.keys(T.by).length : 0);
  },
  // 지금 부는 바람. 한 시간에 한 번 세게 몰아친다
  gustNow() {
    return this.sky === '바람' && this.t % 60 === 45 ? this.windv() * JOIN.gust : 0;
  },
  // 지금 부는 바람(m/s). 바람이 일 때마다 세기가 다르다: 대개 보통이고, 드물게 거세고, 아주 드물게 지붕을 뜯을 만하다(잠정)
  windv() {
    return [7, 9, 9, 11][(((Math.floor((this.t + this.turned) / 60) % 4) + 4) % 4)] * (this.blowy ?? 1);
  },
  floorAt(x, z) {
    return D && inBed(x, z) ? this.bedAt(x, z) : (this.raised?.(x, z) ?? 0);
  },
  // 여기 물의 낯. 흐르는 개울이든 고인 물이든 물이다
  brim(x, z) {
    if (D && this.deepAt(x, z) > 0.02) return this.levelAt(z);
    const c = this.sea ? cellAt(x, z) : -1,
      d = c < 0 ? 0 : this.sea.depth(c);
    return d > 0.02 ? this.floorAt(x, z) + d : -99;
  },
  pieces(f, skip) {
    return f.parts.map((q, i) => {
      const K = KIND(q.x),
        o = piece({
          a: q.a,
          b: q.b,
          r: q.r ?? K.r,
          rests: q.rests,
          ties: q.ties ?? 0,
          q: q.q ?? 1,
          post: q.post,
          deep: q.deep,
          base: q.base,
          lash: q.lash,
          lap: q.lap,
          hold: (q.hold ?? K.hold ?? 0) * (0.7 + 0.3 * (q.q ?? 1)),
          stiff: K.stiff ?? 0,
          w: (q.kg ? q.kg / X[q.x].w : 1) * heavy(q.x, { wet: f.alive ? 0 : Math.max(q.wet ?? 0, f.wet ?? 0) }),
          ...(sheet(q)
            ? {
                flat: {
                  w: q.wide ?? K.a,
                  th: q.th ?? K.th,
                  n: face(q),
                  tear: (q.tear ?? TEAR) * (q.wall ? 1 - 0.55 * (q.wet ?? 0) * (q.mat?.sip ? 1 : 0) : 1) /* 젖은 흙벽은 무르다 */,
                  stiff: q.stiff,
                },
                clings: q.wall && !q.post ? 1 : 0,
              }
            : {}),
        });
      /* 붙들고 있는 것은 그 사람의 손이 받친다 */ if (skip?.has(i) || (q.held && !f.parts.some((r) => r.rests.includes(i)))) o.gone = 1;
      o.flank = o.flat && abs(o.u[1]) > 0.7;
      return o;
    });
  },
  // 바람이 오는 쪽에 집이나 세워 두른 것이 있으면 그 뒤는 잔잔하다
  lee(p, d, own, i) {
    for (const o of this.between(p[0], p[2], p[0] - d[0] * 4.5, p[2] - d[1] * 4.5, p[1])) if (o.g.f !== own || o.p.i !== i) return true;
    return false;
  },
  // 힘을 모은다. v 바람, who 지금 발을 디디는 사람 { id, x, W }, hits 부딪힌 것
  pushes(f, P, v, who, hits) {
    const d = this.windway(),
      dn = sqrt(d[0] * d[0] + d[1] * d[1]),
      w = [d[0] / dn, d[1] / dn],
      put = (o, p, F, by) => o.load.push({ p, s: cl((p[0] - o.a[0]) * o.u[0] + (p[1] - o.a[1]) * o.u[1] + (p[2] - o.a[2]) * o.u[2], 0, o.L), F, by });
    P.forEach((o, i) => {
      if (o.gone) return;
      const n = o.flat ? 2 : 3,
        l = o.L / n;
      for (let j = 0; j < n; j++) {
        const s = (j + 0.5) * l,
          p = [o.a[0] + o.u[0] * s, o.a[1] + o.u[1] * s, o.a[2] + o.u[2] * s];
        put(o, p, [0, (-o.w * G) / n, 0], 'self');
        const y0 = this.floorAt(p[0], p[2]);
        if (p[1] < y0) continue;
        const lv = this.brim(p[0], p[2]);
        if (p[1] < lv) {
          const m = D ? D.mid(p[2] + 0.5) - D.mid(p[2] - 0.5) : 0,
            k = sqrt(1 + m * m),
            u = D ? this.fastAt(p[0], p[2]) : 0;
          put(o, p, drag(o, l, { rho: WATER, v: [(u * m) / k, u / k] }), 'water');
        } else if (!v) put(o, p, drag(o, l, { rho: AIR, v: [0, 0] }), 'air');
        else {
          const g = v * cl(0.25 + p[1] * 0.85, 0.25, 1);
          let open = 1;
          if (o.flat) {
            const c = w[0] * o.flat.n[0] + w[1] * o.flat.n[2],
              e = c > 0 ? 0.15 : -0.15,
              side = (k) => (this.lee([p[0] + o.flat.n[0] * e * k, p[1] + o.flat.n[1] * e * k, p[2] + o.flat.n[2] * e * k], w, f, i) ? 0 : 0.5);
            open = side(-1) + side(1);
          } else if (this.lee(p, w, f, i) || (this.over(p[0], p[2]) > 0.5 && this.lee(p, [-w[0], -w[1]], f, i))) open = 0.15;
          /* 위가 덮이고 나갈 데가 막힌 안에는 들어온 바람이 지나가지 못한다 */ if (open)
            put(
              o,
              p,
              drag(o, l, { rho: AIR, v: [w[0] * g, w[1] * g], face: open }).map((F) => (o.flat ? F : F * open)),
              'air',
            );
        }
      }
    });
    /* 잎이 받는 바람. 센 바람에는 가지가 휘어 넓이가 준다(Mayhead 1973 의 0.2~0.3) */ if (f.crown && v && P[0] && !P[0].gone) {
      const o = P[0],
        y = o.b[1] - 0.6,
        F = 0.5 * AIR * v * v * f.crown * 0.25;
      put(o, [o.b[0], y, o.b[2]], [w[0] * F, 0, w[1] * F], 'air');
    }
    // 밟고 선 사람과 위에 놓인 것
    const top = (x, y, z) => {
      let b = [],
        h = -9;
      P.forEach((o, i) => {
        if (o.gone || o.post || (o.flat && abs(o.u[1]) > 0.7)) return;
        const s = (x - o.a[0]) * o.u[0] + (z - o.a[2]) * o.u[2],
          k = o.u[0] * o.u[0] + o.u[2] * o.u[2] || 1,
          t = s / k;
        if (t < -0.02 || t > o.L + 0.02) return;
        const dx = o.a[0] + o.u[0] * t - x,
          dz = o.a[2] + o.u[2] * t - z,
          m = o.flat ? o.flat.w : o.r + 0.3;
        if (dx * dx + dz * dz > m * m) return;
        const e = o.a[1] + o.u[1] * t + (o.flat ? o.flat.th : o.r);
        if (y !== null && abs(e - y) > 0.25) return;
        if (e > h + 0.05) {
          h = e;
          b = [i];
        } else if (e > h - 0.05) b.push(i);
      });
      return { L: b.slice(0, 2), y: h };
    };
    const stand = (x, z, W, by) => {
      const k = top(x, null, z);
      for (const i of k.L) put(P[i], [x, k.y, z], [0, -W / k.L.length, 0], by);
    };
    if (f.z !== undefined) {
      for (const q of this.p)
        if (q && !q.dead && !q.swim && q.id !== who?.id && inBed(q.x, q.z) && abs(q.z - f.z) < 0.8 && this.deckAt(q.x, q.z) !== null)
          stand(q.x, q.z, this.heft(q) * G, q.id);
      if (who) stand(who.x, f.z, who.W, who.id);
    } else {
      for (const q of this.p)
        if (q && !q.dead && q.y > 0.08 && q.id !== who?.id && sq(q.x - f.g.cx) + sq(q.z - f.g.cz) < 20) {
          const k = top(q.x, q.y, q.z);
          for (const i of k.L) put(P[i], [q.x, k.y, q.z], [0, (-this.heft(q) * G) / k.L.length, 0], q.id);
        }
      if (who?.z !== undefined) stand(who.x, who.z, who.W, who.id);
    }
    if (!HOMES[f.ref])
      for (const o of this.highs()) {
        const c0 = f.z !== undefined ? [D.mid(f.z), f.z] : [f.g.cx, f.g.cz];
        if (sq(o.p[0] - c0[0]) + sq(o.p[2] - c0[1]) > 30) continue;
        const k = top(o.p[0], o.p[1] - (o.b.size[1] ?? 0.05), o.p[2]);
        for (const i of k.L) put(P[i], [o.p[0], k.y, o.p[2]], [0, (-o.b.w * G) / k.L.length, 0], 'thing');
      }
    for (const h of hits ?? [])
      if (P[h.i] && !P[h.i].gone) {
        const o = P[h.i],
          F = blow(o, 1, sqrt(2 * h.e));
        put(o, h.p, [-h.n[0] * F, -h.n[1] * F, -h.n[2] * F], 'hit');
      }
  },
  // 땅에서 떠 있는 데에 놓인 것들. 어느 자리의 것으로 적었는지는 묻지 않는다
  highs() {
    if (this.hiT === this.t && this.hiN === this.uid) return this.hiL;
    const L = [];
    for (const ref in this.store)
      if (!HOMES[ref] && ref[0] !== 'r' && ref[0] !== 'l')
        for (const o of this.things(ref)) if (o.p[1] - (o.b.size[1] ?? 0.05) > this.floorAt(o.p[0], o.p[2]) + 0.12) L.push(o);
    this.hiT = this.t;
    this.hiN = this.uid;
    return (this.hiL = L);
  },
  // 이음매마다 얼마나 버거운가
  bears(f, v, who, hits, skip) {
    if (f.edge) return [];
    const P = this.pieces(f, skip);
    this.pushes(f, P, v, who, hits);
    return strain(P, {
      tie: JOIN.cord.tie,
      floor: (x, z) => this.floorAt(x, z),
      soil: (x, z) =>
        JOIN.soil *
        (1 -
          0.35 *
            cl(
              ((inBed(x, z) ? 1 : (this.sea?.damp(cellAt(x, z)) ?? 0.4)) - 0.4) / 0.6,
              0,
              1,
            )) /* 버티는 힘은 보통 젖은 흙에서 잰 값이고, 더 젖으면 물러진다 */,
    }).map((o) => ({ ...o, q: f.parts[o.i], how: NAME[o.how], k: o.how, r: o.cap > 0 ? o.F / o.cap : o.F > 1 ? 99 : 0 }));
  },
  worst(L) {
    let b = null;
    for (const o of L) if (!b || o.r > b.r) b = o;
    return b;
  },
  // 걸린 힘을 다시 잰다. 버티지 못하면 거기부터 내려앉는다
  bearFree(f, v, who, hits) {
    if (f.edge || !f.parts.length) return false;
    const b = this.worst(this.bears(f, v, who, hits));
    if (!b) return false;
    const o = { r: Math.round(b.r * 100) / 100, how: b.how, by: b.by, x: b.q.x, t: this.t };
    f.now = o;
    if (b.r <= 1) {
      if (!f.peak || o.r > f.peak.r) f.peak = o;
      return false;
    }
    if (f.solid >= 0 && b.by === 'water' && !(f.parts[0].deep > 0.05) && (this.fastAt?.(f.g.cx, f.g.cz) ?? 0) < 0.5) return false;
    /* 놓여 있던 가벼운 것은 고인 물에 떴다가 물이 빠지면 도로 앉는다 */ delete f.peak;
    if (who) b.by = who.id;
    else if (hits) b.by = 'hit';
    /* 그때까지 버티던 것을 넘긴 것 */ if (b.by === 'water' && b.k === 'tie') b.how = '떠내려감';
    this.gives(f, b, f.z === undefined ? [] : this.p.filter((q) => q && (q.id === who?.id || (q.via === f.k && inBed(q.x, q.z)))), v, hits, who);
    return true;
  },
  // 틈틈이 다시 잰다. 센 바람을 견디면 겪은 것이 된다
  strains() {
    if (this.t % 5) return;
    const v = this.gustNow(),
      calm = this.t % 60 === 15;
    for (const f of this.joined()) {
      if (f.edge || !f.parts.length || !(v || calm || (D && f.z !== undefined) || (this.wetAt?.(f.g?.cx ?? 0, f.g?.cz ?? 0) ?? 0) > 0.15)) continue;
      if (this.bearFree(f, v) || !f.done || v <= 11 || !this.frames?.includes(f)) continue;
      const P = (f.proof ??= {}),
        T = f.parts.filter((q) => q.post),
        B = f.parts.filter((q) => q.bar || q.slope);
      P.wind = this.t;
      if (T.length) P.deep = Math.min(...T.map((q) => q.deep));
      if (B.length) P.turns = Math.min(...B.map((q) => q.ties));
    }
  },
  // 한 데가 무너지면 거기 얹힌 것이 함께 내려앉고, 남은 것이 힘을 다시 나눠 받는다. 버티지 못하면 또 무너진다
  downs(f, bad, v, hits, who) {
    const P = f.parts,
      D2 = new Set();
    let b = bad;
    for (let n = 0; n < 20 && b; n++) {
      D2.add(b.i);
      if (b.k === 'lash' && P[b.i].lash !== undefined) D2.add(P[b.i].lash);
      for (let m = -1; m !== D2.size;) {
        m = D2.size;
        P.forEach((q, i) => {
          if (q.rests.some((j) => D2.has(j))) D2.add(i);
        });
      }
      if (D2.size === P.length) break;
      b = this.worst(this.bears(f, v, who, hits, D2));
      if (!b || b.r <= 1) break;
    }
    return D2;
  },
  // 날아오거나 떨어진 것이 닿을 수 있는 조각들
  walls3(ref, c, B) {
    const L = [],
      S = B.flatMap(([, x, p, q]) =>
        makeBody('', bodyOf(x), p, q).S.map((s) => {
          const r = rot(q, s);
          return [p[0] + r[0], p[1] + r[1], p[2] + r[2], s[3]];
        }),
      ),
      touch = (o) =>
        S.some(([x, y, z, r]) => {
          const X1 = x - o.p[0],
            Z = z - o.p[2];
          return abs(X1 * o.c - Z * o.s) < o.h[0] + r - 0.004 && abs(X1 * o.s + Z * o.c) < o.h[2] + r - 0.004 && abs(y - o.p[1]) < o.h[1] + r - 0.004;
        });
    /* 처음부터 맞닿아 있던 것끼리는 밀어내지 않는다 */ for (const f of this.joined()) {
      if (f.edge || (f.solid !== undefined && f.tree === undefined) || (f.g && sq(f.g.cx - c[0]) + sq(f.g.cz - c[2]) > 40)) continue;
      const g = f.parts.reduce(
        (m, q) => {
          const p = mid(q);
          return [m[0] + p[0] / f.parts.length, m[1] + p[2] / f.parts.length];
        },
        [0, 0],
      );
      if (!f.parts.length || sq(g[0] - c[0]) + sq(g[1] - c[2]) > 20) continue;
      f.parts.forEach((q, i) => {
        const d = [q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]],
          n = sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]),
          l = sqrt(d[0] * d[0] + d[2] * d[2]),
          up = l < 0.3 * n || !!q.wall,
          K = KIND(q.x),
          t = sheet(q) ? (q.th ?? K.th) : (q.r ?? K.r),
          w = sheet(q) ? (q.wide ?? K.a) : (q.r ?? K.r),
          m = up ? 1 : abs(d[1]) > 0.12 * n ? 4 : 1;
        for (let j = 0; j < m; j++) {
          const s = (j + 0.5) / m,
            p = [q.a[0] + d[0] * s, q.a[1] + d[1] * s, q.a[2] + d[2] * s];
          L.push({
            p,
            h: up ? (sheet(q) ? [w, n / 2, t] : [w, n / 2, w]) : [n / 2 / m, t, w],
            c: up ? (q.wall ? q.wall[2] : q.side === 2 ? 0 : 1) : d[0] / l,
            s: up ? (q.wall ? q.wall[0] : q.side === 2 ? 1 : 0) : -d[2] / l,
            mu: 0.7,
            who: 'f',
            k: f.k,
            part: i + ',' + j,
          });
        }
      });
    }
    return L.filter((o) => !touch(o));
  },
  // 떨어지거나 굴러온 것이 지은 것을 때린 세기를 그 조각의 힘으로 바꾼다
  // 한 번의 부딪힘이 서 있는 무거운 것을 넘기려면 그 무게중심을 들어 넘길 만한 세기가 있어야 한다. 모자라면 흔들리고 만다
  topples(f, L) {
    const q = f.parts[0];
    if (!q) return false;
    const kg = q.kg,
      h = (q.b[1] - q.a[1] - (q.deep ?? 0)) / 2,
      b = q.base ?? q.r,
      dp = q.deep ?? 0,
      need = kg * G * (sqrt(b * b + h * h) - h) + JOIN.soil * dp * dp * dp * 0.25,
      e = L.reduce((n, o) => n + o.e * (o.n[0] * o.n[0] + o.n[2] * o.n[2]), 0),
      down = L.reduce((n, o) => n + o.e * o.n[1] * o.n[1], 0),
      r1 = e / need,
      r2 = q.tough ? down / q.tough : 0;
    f.now = { r: Math.round(Math.max(r1, r2) * 1000) / 1000, how: r2 > r1 ? '부러짐' : '뽑힘', by: 'hit', x: q.x, t: this.t };
    if (r2 > 1) q.crushed = 1;
    return r1 > 1 || r2 > 1;
  },
  knocked(H) {
    for (const k of new Set(H.map((h) => h.k))) {
      const f = this.frame(k),
        L = H.filter((h) => h.k === k);
      if (f?.solid !== undefined && !this.topples(f, L)) continue;
      if (f?.parts[0]?.crushed) {
        this.gives(f, { i: 0, q: f.parts[0], how: '부러짐', by: 'hit', k: 'root', F: 0 }, [], 0, null, null);
        continue;
      }
      if (f)
        this.bearFree(
          f,
          0,
          null,
          H.filter((h) => h.k === k && h.e > 0.5).map((h) => ({ i: +h.part.split(',')[0], e: h.e, n: h.n, p: h.p })),
        );
    }
  },
};
