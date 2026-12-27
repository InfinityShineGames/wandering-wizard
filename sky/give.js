// 넘어가는 것들: 힘, 열, 물기, 바람, 소리, 빛. 무엇에 닿든 넘어가고, 받은 것은 제 성질대로 달라진다
// 법칙은 상대가 물건인지 집인지 나무인지 사람인지 묻지 않는다. 묻는 것은 어디에 있나, 얼마나 크고 무거운가, 무엇으로 됐나, 얼마나 젖었나뿐이다
import { STUFF as X, JOIN, HOMES } from './land.js';
import { MAT, soft, heavy, KIND, isSheet } from './stuff.js';
import { POS, free } from './nav.js';
import { sq, padOf } from './solid.js';
import { bodyOf } from './tops.js';
import { cellAt, midAt, GRID } from './wet.js';
import { inBed } from './stream.js';
import { axis3 } from './body3.js';
import { darkAt } from './light.js';
import { tall } from './hurt.js';
import * as M from './mind.js';
const sqrt = Math.sqrt,
  abs = Math.abs,
  G = 9.8,
  U = 100000,
  r3 = (v) => Math.round(v * 1000) / 1000,
  cl = (v, a, b) => (v < a ? a : v > b ? b : v),
  root3 = (v) => {
    let x = v > 1 ? v / 3 + 1 : 1;
    for (let i = 0; i < 30; i++) x = (2 * x + v / (x * x)) / 3;
    return x;
  };
// 살: 물을 조금 머금고, 타기 전에 덴다. 털이든 옷이든 겉이 젖는다
const FLESH = { start: 0, sip: 0.12, dry: 0.05, heat: 0, flesh: 1 },
  BEAST = 2.4; /* 작은 짐승의 무게(kg). 잠정 */
// 조각에서 그 불이 가장 세게 닿는 데. 불길은 위로 서므로 바로 위가 옆보다 가깝다
const closest = (q, t) => {
  const d = [q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]],
    k0 = 0.12,
    l2 = d[0] * d[0] + k0 * d[1] * d[1] + d[2] * d[2] || 1,
    s = cl(((t[0] - q.a[0]) * d[0] + k0 * (t[1] - q.a[1]) * d[1] + (t[2] - q.a[2]) * d[2]) / l2, 0, 1),
    p = [q.a[0] + d[0] * s, q.a[1] + d[1] * s, q.a[2] + d[2] * s];
  if (!q.wide) return p;
  const h = sqrt(d[0] * d[0] + d[2] * d[2]) || 1,
    u = [-d[2] / h, d[0] / h],
    k = cl((t[0] - p[0]) * u[0] + (t[2] - p[2]) * u[1], -q.wide, q.wide);
  return [p[0] + u[0] * k, p[1], p[2] + u[1] * k];
};
export const Give = {
  // ---- 세계에 있는 몸을 하나씩 같은 꼴로 건넨다
  // { k 이름표, x 무엇, m 성질, kg, r 반지름, area 겉, sp 안인가, spot(가까이서 볼 점), wet, soak(값), air 바람 받는 넓이, hot 받은 열 }
  each(fn) {
    const W = (this.warm ??= {}),
      hot = (k) => (W[k] ??= {});
    for (const ref in this.store) {
      if (ref[0] === 'r' || ref[0] === 'l') continue;
      for (const x of Object.keys(this.store[ref])) {
        const m = MAT(x),
          b = bodyOf(x);
        for (const l of this.store[ref][x].slice()) {
          if (this.living(ref, x, l)) continue;
          if (!l.k) this.mark(l, ref, x);
          const k = 'l' + l.k;
          fn({
            k,
            x,
            m,
            l,
            ref,
            kg: l.n * X[x].w,
            r: Math.max(b.size[0], b.size[2]) * 0.8,
            area: 0.3,
            spot: (t) => {
              let p = null,
                d0 = 1e9;
              for (const q of l.P ?? [])
                if (q) {
                  const d = t ? sq(t[0] - q[0]) + sq(t[2] - q[2]) + (q[1] < t[1] ? 4 : 0.2) * sq(q[1] - t[1]) : 0;
                  if (d < d0) {
                    d0 = d;
                    p = q;
                  }
                }
              return p ? [p[0], p[1], p[2]] : this.spotAt(ref, l);
            },
            low: b.size[1],
            wet: l.wet ?? m.start,
            soak: (v) => {
              l.wet = r3(v);
            },
            soft: soft(x),
            get hot() {
              return hot(k);
            },
          });
        }
      }
    }
    for (const q of this.p)
      if (q && !q.away)
        for (const x of Object.keys(q.hand)) {
          const m = MAT(x),
            b = bodyOf(x);
          for (const l of q.hand[x].slice()) {
            if (!l.k) this.mark(l, 'p' + q.id, x);
            const k = 'l' + l.k;
            fn({
              k,
              x,
              m,
              l,
              ref: 'p' + q.id,
              held: q,
              kg: l.n * X[x].w,
              r: 0.25,
              area: 0.3,
              spot: () => [q.x, this.footY(q) + 0.9, q.z],
              low: 0,
              wet: l.wet ?? m.start,
              soak: (v) => {
                l.wet = r3(v);
              },
              soft: soft(x),
              air: (b.air ?? 0) * Math.min(4, l.n / (b.per ?? 1)),
              get hot() {
                return hot(k);
              },
            });
          }
        }
    for (const f of this.joined())
      f.parts.forEach((q, i) => {
        if (!q.up) return;
        const m = q.mat ?? MAT(q.x),
          sheet = !!q.wide || isSheet(q.x);
        fn({
          k: 'f' + f.k + '#' + i,
          x: q.x,
          m,
          f,
          q,
          i,
          kg: q.kg ?? X[q.x].w,
          r: sheet ? 0.4 : 0.05,
          area: q.wide ? 2 : 0.8,
          shell: f.own,
          alive: f.alive,
          spot: (t) => (t ? closest(q, t) : (q.p ?? [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2, (q.a[2] + q.b[2]) / 2])),
          low: abs(q.b[1] - q.a[1]) / 2 /* 아래 끝까지 */,
          wet: q.wet ?? (f.alive ? 1 : 0),
          soak: (v) => {
            q.wet = r3(v);
          },
          soft: sheet,
          get hot() {
            return (q.hot ??= {});
          },
        });
      });
    for (const b of this.beasts ?? [])
      if (!b.in)
        fn({
          k: 'b' + b.id,
          x: null,
          m: FLESH,
          flesh: b,
          kg: BEAST,
          r: 0.12,
          area: 0.1,
          spot: () => [b.x, this.soilY(b.x, b.z) + 0.15, b.z],
          low: 0.15,
          wet: b.wet ?? 0,
          soak: (v) => {
            b.wet = r3(v);
          },
          soft: 1,
          air: 0.045,
          hot: {},
        });
    for (const q of this.p)
      if (q && !q.away)
        fn({
          k: 'p' + q.id,
          x: null,
          m: FLESH,
          flesh: q,
          kg: this.heft(q),
          r: 0.2,
          area: 1.2,
          spot: () => [q.x, this.footY(q) + (q.sleep || q.down ? 0.2 : 0.8), q.z],
          low: 0.4,
          wet: q.wet / 100,
          soak: null /* 사람의 옷은 걸음마다 따로 젖고 마른다 */,
          soft: 1,
          air: q.sleep || q.down ? 0.12 : 0.62,
          hot: {},
        });
  },
  // ---- 물기. 비와 고인 물이 적시고, 볕과 바람이 말린다. 다 젖으면 젖은 것이 되고 다 마르면 마른 것이 된다
  dampen() {
    const rain = this.sky === '비' ? (this.pour ?? 6) / 6 : 0,
      day = 1 - darkAt(this.h) * 0.75,
      air = this.airing();
    this.each((o) => {
      if (!o.m.sip || !o.soak) return;
      const p = o.spot();
      if (!p) return;
      const open = o.q?.sheet ? 1 : o.q?.wall ? 0.25 /* 처마 밑의 벽에는 들이치는 만큼만 */ : o.q?.clad ? 0 : this.bare(null, p),
        c = this.sea ? cellAt(p[0], p[2]) : -1,
        y0 = c < 0 ? 0 : this.soilY(p[0], p[2]),
        deep = Math.max(c < 0 ? 0 : this.sea.depth(c), this.deepAt?.(p[0], p[2]) ?? 0),
        foot = p[1] - o.low - y0;
      let w = o.wet;
      if (o.alive) {
        /* 산 나무의 껍질은 비를 흘려보내고 뿌리로 마신다. 불에 마른 만큼만 도로 찬다 */ if (w < 1) o.soak(Math.min(1, w + 0.02));
        return;
      }
      if (deep > Math.max(0.004, foot + 0.004)) w += 0.5;
      else if (rain && open) w += rain * open * (o.soft ? 0.05 : 0.025);
      else w -= (o.m.dry / 6) * (open ? air * day * (foot > 0.25 ? 4 : 1) /* 시렁에 널면 사방으로 바람이 든다 */ : 0.25);
      w = cl(w, 0, 1);
      if (abs(w - o.wet) < 1e-6) return;
      o.soak(w);
      if (o.l && !o.held) this.turned2(o, w);
    });
  },
  // ---- 바람. 받는 넓이만큼 밀리고, 버티는 것은 땅에 문지르는 힘이거나 이음매거나 쥔 손이다. 이어진 것의 이음매는 strains 가 잰다
  gale() {
    const v = this.windv() * JOIN_GUST(),
      d = this.windway(),
      n = sqrt(d[0] * d[0] + d[1] * d[1]) || 1;
    this.blow();
    this.shakes(v);
    for (const q of this.p) if (q) delete q.gale;
    this.each((o) => {
      if (!o.air || (o.l && !o.held)) return;
      const p = o.spot();
      if (this.windshade(p)) return;
      const F = 0.66 * o.air * v * v;
      if (o.held) {
        const q = o.held,
          grip = (45 * M.strong(q)) / 10 + 25;
        if (F > grip) this.torn(q, o, v, d);
        return;
      }
      const b = o.flesh,
        hold = 0.5 * o.kg * G;
      b.gale = r3(F / hold);
      if (F <= hold || b.sleep || b.down || b.dead) return;
      /* 발이 버티지 못한다 */ const L = Math.min(3, (F / hold - 1) * 3 + 0.4),
        to = [b.x + (d[0] / n) * L, b.z + (d[1] / n) * L];
      if (free(...to)) {
        b.x = r3(to[0]);
        b.z = r3(to[1]);
      }
      this.bruise(b, 30 * (F / hold), '바람', null);
    });
    for (const ref in this.clothes()) if (this.light(ref)) this.stir(ref, '바람');
  },
  // 쥐고 있던 넓은 것이 바람에 채여 날아간다
  torn(q, o, v, d) {
    const l = this.take('p' + q.id, o.x, o.l.n)[0];
    if (!l) return;
    this.dropAt(o.x, l, [q.x + d[0] * 0.5, this.footY(q) + 1, q.z + d[1] * 0.5], '날림', q.id, { v: v / 1.15, d, seed: this.t % 997 });
    this.stop(q);
  },
  // 손에서 놓친 것이 그 자리에서 떨어진다
  dropAt(x, l, p, how, w = 0, wind) {
    const ref = this.nearRef(p[0], p[2]),
      b = bodyOf(x);
    l.at = undefined;
    l.day = this.t;
    l.P = Array.from({ length: Math.min(6, Math.ceil(l.n / (b.per ?? 1))) }, (_, i) => [
      r3(p[0] + (i % 3) * 0.12),
      r3(p[1] + Math.floor(i / 3) * 2.2 * b.size[1]),
      r3(p[2] + (i % 2) * 0.1),
      1,
      0,
    ]);
    this.put(ref, x, [l], { how, w });
    this.quiet = 1;
    this.tumble(
      ref,
      l.P.map((q, i) => ({ x, l, i, p: q, b, v: [0, 0, 0] })),
      { how, w, ...(wind ? { wind } : {}) },
    );
    this.quiet = 0;
  },
  lets(q, how = '놓침') {
    if (0) return;
    for (const x of Object.keys(q.hand)) for (const l of this.take('p' + q.id, x, 99)) this.dropAt(x, l, [q.x, this.footY(q) + 0.7, q.z], how, q.id);
  },
  // ---- 힘. 떨어지고 날아온 것이 닿은 데마다 세기(J)를 넘긴다
  strikes(H, U, ref, how) {
    const J = {};
    let loud = 0,
      at = null;
    for (const h of H) {
      const e = h.e * (X[U[h.i].x].firm ? 1 : 0.3);
      if (e > loud) {
        loud = e;
        at = h.p ?? U[h.i].p;
      }
      if (h.k) (J[h.k] ??= []).push({ ...h, e });
      else if (h.g && h.p) {
        const u = U[h.i],
          c = u.p,
          a = axis3(c),
          k = u.b.form === 'log' ? u.b.size[0] : 0;
        this.lands(h.p, e, u);
        if (this.sea && cellAt(c[0], c[2]) !== cellAt(h.p[0], h.p[2]) && this.wetAt(c[0], c[2]) > 0.03) this.lands([c[0], 0, c[2]], e, u);
        if (e > 40) this.tramples(c, a, k, e);
      }
    }
    for (const k in J) this.knocked(J[k]);
    if (loud > 3 && at) this.noise(at, loud);
    void how;
    void ref;
  },
  // 땅에 닿았다. 물이 있으면 물이 튀고, 흙이면 패인다. 버티는 힘보다 센 만큼만 달라진다
  lands(p, e, u) {
    if (!this.sea) return;
    const c = cellAt(p[0], p[2]);
    if (c < 0) return;
    const run = this.deepAt?.(p[0], p[2]) ?? 0,
      d = Math.max(run, this.sea.depth(c));
    if (d > 0.03) {
      this.splash(
        p,
        Math.min(
          e,
          u.b.w * G * Math.max(0.2, u.p[1] - this.brim(p[0], p[2])) + 0.5 * u.b.w * (u.v ? u.v[0] * u.v[0] + u.v[1] * u.v[1] + u.v[2] * u.v[2] : 0),
        ),
        d,
        run,
      );
      return;
    }
    const L = e / 250000; /* 흙이 버티는 세기 250kPa(다진 흙). 잠정 */
    if (L < 0.0012 || padOf(p[0], p[2], 0.5)) return;
    const n = Math.round((L / (GRID.C * GRID.C)) * U);
    this.sea.dig(c, -n);
    (this.dents ??= []).push([this.t, r3(p[0]), r3(p[2]), r3(L * 1000)]);
    if (this.dents.length > 40) this.dents.shift();
  },
  // 물이 튄다. 세기의 다섯에 하나가 물을 들어 올리고, 들린 물은 둘레에 떨어진다
  splash(p, e, d, run) {
    const L = Math.min(d * 0.8, (e * 0.2) / (1000 * G * 0.7)) * 1000; /* 리터 */
    if (L < 0.05) return;
    const R = Math.min(3.2, 0.5 + 0.55 * root3(L * 4)),
      y = this.brim(p[0], p[2]),
      C = [];
    for (let i = -6; i <= 6; i++)
      for (let j = -6; j <= 6; j++) {
        const x = p[0] + i * GRID.C,
          z = p[2] + j * GRID.C,
          c = cellAt(x, z),
          r = sqrt(sq(i) + sq(j)) * GRID.C;
        if (c >= 0 && r > 0.3 && r < R && !(run && inBed(x, z))) C.push(c);
      }
    if (!run) this.sea.draw(cellAt(p[0], p[2]), L);
    if (C.length) for (const c of C) this.sea.add(c, (run ? L * 0.5 : L) / C.length);
    (this.splashes ??= []).push([this.t, r3(p[0]), r3(y), r3(p[2]), Math.round(L * 10) / 10, r3(R)]);
    if (this.splashes.length > 20) this.splashes.shift();
    this.each((o) => {
      const q = o.spot(p);
      if (!q || sq(q[0] - p[0]) + sq(q[2] - p[2]) > R * R) return;
      const k = (L / (R * R * 3.14)) * (o.flesh ? 0.12 : 0.08);
      if (o.flesh && !o.soak) {
        o.flesh.wet = Math.min(100, o.flesh.wet + 100 * Math.min(0.6, k));
        if (o.flesh.sleep) this.wake(o.flesh);
      } else if (o.soak && o.m.sip && !o.alive) o.soak(Math.min(1, o.wet + k));
    });
    for (const b of [...(this.blaze ?? []), ...this.heaps.filter((h) => h.fire > 0)])
      if (sq(b.at[0] - p[0]) + sq(b.at[2] - p[2]) < R * R) b.damp = (b.damp ?? 0) + (((L * 2.3e6) / (R * R * 3.14)) * 0.3) / 60;
  },
  // 살아 있는 몸이 맞는다. 사람이든 짐승이든, 견디는 세기는 몸집에서 나온다
  bruise(b, e, how, x) {
    if (b.id !== undefined && this.p[b.id] === b) {
      const k = ['왼팔', '오른팔', '왼다리', '오른다리'][this.dice3(b, 7) % 4];
      return this.harm(b, { [k]: e }, how, x);
    }
    const s = root3(BEAST / 60),
      T = 90 * s * s,
      v = 1 - T / (T + e);
    if (v < 0.12 || b.dead) return;
    b.hurt = r3(1 - (1 - (b.hurt ?? 0)) * (1 - v));
    b.path = null;
    b.to = null;
    b.rest = Math.round(20 + 200 * b.hurt);
    if (b.hurt > 0.75) b.dead = this.t;
  },
  // ---- 소리. 부딪힌 세기만큼 크고, 거리와 벽만큼 준다. 자던 사람은 깨고 깬 사람은 돌아본다
  noise(p, e) {
    const loud = Math.min(1.6, 0.1 + 0.03 * sqrt(e));
    for (const q of this.p) {
      if (!q || q.away || q.dead || q.pin) continue;
      const v = this.hears(q, p[0], p[2], q.sleep ? loud * 0.3 /* 잠결에는 멀게 들린다. 잠정 */ : loud);
      if (v <= 0.02) continue;
      if (q.sleep) {
        if (this.dice3(q, 11) % 100 < v * 120 * (0.6 + 0.8 * q.t.겁)) this.wake(q);
        continue;
      }
      (q.mem.heard ??= {}).t = this.t;
      q.mem.heard.p = [r3(p[0]), r3(p[2])];
      q.mem.heard.v = r3(v);
      if (!q.path && !q.doing && !q.down) {
        q.fx = p[0] - q.x;
        q.fz = p[2] - q.z;
      }
    }
    for (const b of this.beasts ?? [])
      if (!b.in && !b.dead) {
        const d = sqrt(sq(b.x - p[0]) + sq(b.z - p[2])) || 0.1;
        if (loud * 6 > d) {
          const to = [b.x + ((b.x - p[0]) / d) * 2.5, b.z + ((b.z - p[2]) / d) * 2.5];
          if (free(...to)) {
            b.path = [to];
            b.rest = 0;
          }
        }
      }
  },
  // ---- 빛. 하늘이 어두우면 불과 등이 닿는 데까지만 보인다. 0 밝다, 1 캄캄하다
  gloom(x, z) {
    const d = darkAt(this.h);
    if (d <= 0) return 0;
    let L = 0;
    for (const f of this.lit ?? []) {
      const r2 = sq(f.at[0] - x) + sq(f.at[2] - z);
      if (r2 < 400 && !this.split(f.at[0], f.at[2], x, z)) L += (Math.min(6, f.P / 3500) * 12) / (r2 + 2);
    }
    this.lamps.forEach((on, i) => {
      if (!on) return;
      const p = LAMP(i),
        r2 = sq(p[0] - x) + sq(p[1] - z);
      if (r2 < 90 && !this.split(p[0], p[1], x, z)) L += 12 / (r2 + 2);
    });
    return d * (1 - Math.min(1, L));
  },
  // ---- 열이 물과 흙을 말린다. 물 1리터를 날리는 데 2.3MJ 이 든다
  parches(T) {
    if (!this.sea) return;
    for (const f of this.lit ?? []) {
      if (f.P < 2500) continue;
      for (let i = -2; i <= 2; i++)
        for (let j = -2; j <= 2; j++) {
          const x = f.at[0] + i * GRID.C,
            z = f.at[2] + j * GRID.C,
            c = cellAt(x, z);
          if (c < 0) continue;
          const m = midAt(c),
            q = (0.25 * f.P) / (12.57 * Math.max(0.15, sq(m[0] - f.at[0]) + sq(m[1] - f.at[2]) + 0.1)),
            L = (q * GRID.C * GRID.C * 60 * T) / 2.3e6;
          if (L < 0.0005) continue;
          if (this.sea.W[c] > 0) this.sea.draw(c, L);
          else this.sea.bake(c, L);
        }
    }
  },
};
// 바람이 몰아칠 때의 몫, 등이 선 자리
const JOIN_GUST = () => JOIN?.gust ?? 1.25;
import { LAMPS } from './land.js';
const LAMP = (i) => LAMPS[i];
void POS;
void heavy;
void KIND;
void tall;
